import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock3,
  GraduationCap,
  Headphones,
  Languages,
  Layers,
  ListChecks,
  MessageSquare,
  Microscope,
  MonitorPlay,
  Sparkles,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { getCourse, type Course } from "@/data/courses";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { submitContactForm } from "@/lib/api/contact-form.function";
import { formatCourseMoney } from "@/lib/course-pricing";
import { getCoursePage } from "@/lib/course-pricing.function";
import { landingPhoneCountries, parseLandingPhone } from "@/lib/landing-phone";
import "@/landing-cosmetology.css";

const slug = "pg-diploma-in-cosmetology-and-aesthetic-medicine";
const landingSections = ["overview", "curriculum", "eligibility", "faqs", "contact", "enquire"];

function clearLandingHash() {
  const section = window.location.hash.slice(1);
  if (!landingSections.includes(section)) return;
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${window.location.search}`,
  );
}

function scrollToSection(id: string) {
  clearLandingHash();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export const Route = createFileRoute("/landing/pg-diploma-cosmetology-aesthetic-medicine")({
  loader: async () => {
    try {
      const page = await getCoursePage({ data: { slug } });
      return {
        course: page.course || getCourse(slug)!,
        quote: page.quote,
        pricingError: page.pricingError,
      };
    } catch (error) {
      console.error("Unable to load course page from database:", error);
      return {
        course: getCourse(slug)!,
        quote: null,
        pricingError: "Unable to load course pricing. Please contact us.",
      };
    }
  },
  head: () => ({
    meta: [
      { title: "PG Diploma in Cosmetology and Aesthetic Medicine | DMHCA" },
      {
        name: "description",
        content:
          "Explore the PG Diploma in Cosmetology and Aesthetic Medicine at DMHCA. View the curriculum, eligibility and admission details.",
      },
    ],
  }),
  component: LandingPage,
});

function EnquiryForm({ courseTitle }: { courseTitle: string }) {
  const navigate = useNavigate();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [country, setCountry] = useState(() => {
    const india = landingPhoneCountries.find((item) => item.code === "IN");
    if (!india) throw new Error("India is missing from the country list");
    return india;
  });
  const [countryOpen, setCountryOpen] = useState(false);
  const eventId = useRef<string | null>(null);

  useEffect(() => {
    void router
      .preloadRoute({ to: "/landing/pg-diploma-cosmetology-aesthetic-medicine-thank-you" })
      .catch((error: unknown) => console.error("Unable to preload the thank-you page:", error));
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = parseLandingPhone(String(form.get("phone") || ""), country);
    if (!phone) {
      setError("Enter a possible mobile number for the selected country.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      eventId.current ??= crypto.randomUUID();
      const result = await submitContactForm({
        data: {
          event_id: eventId.current,
          name: String(form.get("name") || "").trim(),
          email: String(form.get("email") || "").trim(),
          phone,
          course: courseTitle,
          message: `Programme enquiry. Qualification: ${form.get("qualification")}. City: ${form.get("city")}. Preferred contact time: ${form.get("time")}.`,
          landing: {
            country: country.name,
            callingCode: country.dial,
            nationalPhone: String(form.get("phone") || "").trim(),
            qualification: String(form.get("qualification") || ""),
            city: String(form.get("city") || "").trim(),
            contactTime: String(form.get("time") || ""),
          },
        },
      });
      if (!result.success) throw new Error("Unable to submit your enquiry. Please try again.");
      await navigate({ to: "/landing/pg-diploma-cosmetology-aesthetic-medicine-thank-you" });
    } catch (err) {
      console.error("Unable to submit programme enquiry:", err);
      setError(
        err instanceof Error && !(err instanceof TypeError)
          ? err.message
          : "Unable to submit your enquiry. Please check your connection and try again.",
      );
      setLoading(false);
    }
  }

  return (
    <form id="enquire" className="lp-form" onSubmit={submit}>
      <h2>Get Course Details &amp; Admission Guidance</h2>
      <p>Submit your details and our academic counsellor will contact you.</p>
      {error && (
        <p className="lp-error" role="alert">
          {error}
        </p>
      )}
      <div className="lp-form-row">
        <label>
          Full Name
          <input
            name="name"
            autoComplete="name"
            placeholder="Dr. Full Name"
            minLength={2}
            maxLength={200}
            required
          />
        </label>
        <label>
          Email Address
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={320}
            required
          />
        </label>
      </div>
      <div className="lp-phone-field">
        <label htmlFor="enquiry-phone">Mobile Number</label>
        <div className="lp-phone-row">
          <Popover open={countryOpen} onOpenChange={setCountryOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="lp-phone-country"
                aria-label={`Country code: ${country.name} (${country.dial})`}
              >
                <span>
                  {country.name} ({country.dial})
                </span>
                <ChevronDown aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="lp-country-popover" align="start">
              <Command>
                <CommandInput placeholder="Search..." aria-label="Search countries" />
                <CommandList>
                  <CommandEmpty>No country found.</CommandEmpty>
                  <CommandGroup>
                    {landingPhoneCountries.map((item) => (
                      <CommandItem
                        key={item.code}
                        value={`${item.name} (${item.dial})`}
                        onSelect={() => {
                          setCountry(item);
                          setCountryOpen(false);
                        }}
                      >
                        {item.name} ({item.dial})
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <input
            id="enquiry-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder={
              country.code === "IN"
                ? "10-digit number"
                : country.areaCodeRequired
                  ? "Area code + number"
                  : "Mobile number"
            }
            required
          />
        </div>
      </div>
      <div className="lp-form-row lp-form-details-row">
        <label>
          Highest Medical Qualification
          <select name="qualification" required defaultValue="">
            <option value="" disabled>
              Select qualification
            </option>
            {["MBBS", "DGO", "MD/MS/DNB", "Others"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="lp-city-label">City</span>
          <input
            name="city"
            autoComplete="address-level2"
            placeholder="Your city"
            maxLength={200}
            required
          />
        </label>
      </div>
      <label className="lp-contact-time">
        <span className="lp-contact-time-label">
          Preferred Time to Contact <span>(optional)</span>
        </span>
        <select name="time" defaultValue="Any time">
          <option>Any time</option>
          <option>Morning</option>
          <option>Afternoon</option>
          <option>Evening</option>
        </select>
      </label>
      <label className="lp-consent">
        <input type="checkbox" required />{" "}
        <span>
          I agree to be contacted by DMHCA regarding programme details and admission enquiries. I
          have read the <Link to="/privacy-policy">Privacy Policy</Link>.
        </span>
      </label>
      <button className="lp-button lp-button-primary" type="submit" disabled={loading}>
        {loading ? "Submitting..." : "Submit enquiry"}
      </button>
      <small>Your information will be used to respond to your enquiry.</small>
    </form>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="lp-heading">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function LandingPage() {
  const { course, quote, pricingError } = Route.useLoaderData();
  const [activeSection, setActiveSection] = useState("overview");
  useEffect(() => {
    clearLandingHash();
    window.addEventListener("hashchange", clearLandingHash);
    return () => window.removeEventListener("hashchange", clearLandingHash);
  }, []);
  const c: Partial<Course> = course;
  const level = c.level ? c.level.charAt(0).toUpperCase() + c.level.slice(1) : undefined;
  const modules = c.modules || [];
  const trainers = c.trainers || [];
  const outcomes = c.learn || [];
  const faqs = c.faqs || [];
  const benefits = [
    {
      icon: ListChecks,
      title: "Structured Academic Learning",
      text: "A carefully organised curriculum covering essential and advanced cosmetology topics.",
    },
    {
      icon: BookOpen,
      title: "Comprehensive Course Coverage",
      text: "Explore skin science, cosmetic dermatology, laser technologies and aesthetic treatments.",
    },
    {
      icon: MonitorPlay,
      title: "Flexible Learning",
      text: "Access online lectures, digital study resources and expert-guided learning.",
    },
    {
      icon: MessageSquare,
      title: "Case-Based Understanding",
      text: "Strengthen your understanding through clinical case discussions.",
    },
    {
      icon: TrendingUp,
      title: "Professional Development",
      text: "Expand knowledge relevant to cosmetology and aesthetic medicine.",
    },
    {
      icon: Headphones,
      title: "Dedicated Admission Guidance",
      text: "Get assistance with eligibility, programme structure and enrolment.",
    },
  ];
  const outcomeIcons = [Microscope, Layers, Sparkles, Stethoscope, Award, TrendingUp];
  return (
    <div className="lp lp-landing">
      <header className="lp-header">
        <div className="lp-container lp-header-inner">
          <Link to="/" aria-label="DMHCA home">
            <img src="/dmhca-brand-logo-320.webp" alt="DMHCA" />
          </Link>
          <nav aria-label="Landing page navigation">
            {[
              { id: "overview", label: "Course Overview" },
              { id: "curriculum", label: "Curriculum" },
              { id: "eligibility", label: "Eligibility" },
              { id: "faqs", label: "FAQs" },
              { id: "contact", label: "Contact" },
            ].map(({ id, label }) => (
              <button
                type="button"
                key={id}
                className={activeSection === id ? "lp-nav-active" : undefined}
                onClick={() => {
                  setActiveSection(id);
                  scrollToSection(id);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="lp-button lp-button-primary"
            onClick={() => scrollToSection("enquire")}
          >
            Enquire now
          </button>
        </div>
      </header>
      <section className="lp-hero">
        <div className="lp-container lp-hero-grid">
          <div className="lp-hero-copy">
            <span className="lp-hero-eyebrow">DMHCA | Advanced Medical Education</span>
            <h1>Advance Your Expertise in Cosmetology &amp; Aesthetic Medicine</h1>
            <h2>{c.title}</h2>
            <p>{c.heroDescription || c.overview}</p>
            <div className="lp-hero-highlights">
              <span>
                <CheckCircle2 />
                {c.months}-Month Academic Programme
              </span>
              <span>
                <CheckCircle2 />
                {c.lessons} Comprehensive Lessons
              </span>
              <span>
                <CheckCircle2 />
                Advanced Cosmetology Curriculum
              </span>
            </div>
            <button
              type="button"
              className="lp-button lp-button-light"
              onClick={() => scrollToSection("enquire")}
            >
              Enquire About Admission
            </button>
            <p className="lp-hero-note">
              Designed for eligible medical professionals seeking advanced knowledge in cosmetology
              and aesthetic medicine.
            </p>
          </div>
          <EnquiryForm
            courseTitle={c.title || "PG Diploma in Cosmetology and Aesthetic Medicine"}
          />
        </div>
      </section>
      <div className="lp-stat-band">
        <div className="lp-container lp-stats">
          {[
            { icon: Clock3, value: `${c.months} Months`, label: "Programme Duration" },
            { icon: BookOpen, value: `${c.lessons} Lessons`, label: "Comprehensive Curriculum" },
            {
              icon: GraduationCap,
              value: `${level || "Expert"} Level`,
              label: "Advanced Learning",
            },
            { icon: Languages, value: "English", label: "Programme Language" },
          ].map(({ icon: Icon, value, label }) => (
            <div className="lp-stat" key={label}>
              <span className="lp-icon">
                <Icon />
              </span>
              <div>
                <strong>{value}</strong>
                <small>{label}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
      <section className="lp-section" id="overview">
        <div className="lp-container lp-split">
          <img
            className="lp-feature-image"
            src="/courses/home-dermatology-800.webp"
            alt="Dermatology care"
            loading="lazy"
          />
          <div>
            <div className="lp-heading lp-heading-left">
              <span>About the programme</span>
              <h2>Explore the World of Cosmetology and Aesthetic Medicine</h2>
            </div>
            <p>{c.overview}</p>
            <button
              type="button"
              className="lp-button lp-button-primary"
              onClick={() => scrollToSection("enquire")}
            >
              Get programme details
            </button>
          </div>
        </div>
      </section>
      <section className="lp-section lp-blush">
        <div className="lp-container">
          <SectionHeading
            eyebrow="What you will learn"
            title="Build Knowledge Across Key Areas of Aesthetic Medicine"
          />
          <div className="lp-card-grid">
            {outcomes.map((item, index) => {
              const Icon = outcomeIcons[index % outcomeIcons.length];
              return (
                <article className="lp-card" key={item}>
                  <span className="lp-icon">
                    <Icon />
                  </span>
                  <h3>{item}</h3>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section className="lp-section" id="curriculum">
        <div className="lp-container">
          <SectionHeading
            eyebrow="Course curriculum"
            title="Explore the Complete Course Curriculum"
            description={`A structured ${c.months}-month programme covering essential and advanced topics in cosmetology and aesthetic medicine.`}
          />
          <div className="lp-modules">
            {modules.map((title, index) => {
              const details = c.moduleDetails?.[index];
              return (
                <details className="lp-module" key={title}>
                  <summary>
                    <span className="lp-module-number">{String(index + 1).padStart(2, "0")}</span>
                    <span>
                      <small>Module {String(index + 1).padStart(2, "0")}</small>
                      <strong>{title}</strong>
                    </span>
                    <ChevronDown />
                  </summary>
                  {details && (
                    <div className="lp-module-content">
                      {Array.isArray(details) ? (
                        <ul>
                          {details.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>{details}</p>
                      )}
                    </div>
                  )}
                </details>
              );
            })}
          </div>
        </div>
      </section>
      <section className="lp-section lp-blush" id="eligibility">
        <div className="lp-container lp-split">
          <div>
            <div className="lp-heading lp-heading-left">
              <span>Who can apply?</span>
              <h2>Who is Eligible for This Programme?</h2>
            </div>
            <p>
              This programme is designed for qualified medical professionals seeking to develop
              their knowledge of cosmetology and aesthetic medicine.
            </p>
            <div className="lp-qualifications">
              {(c.requirements || []).map((item) => (
                <div key={item}>
                  <Stethoscope />
                  {item}
                </div>
              ))}
            </div>
            <p className="lp-notice">
              Applicants should meet the programme's eligibility requirements. Contact our academic
              counsellor to confirm your eligibility.
            </p>
            <button
              type="button"
              className="lp-button lp-button-primary"
              onClick={() => scrollToSection("enquire")}
            >
              Check your eligibility
            </button>
          </div>
          <img
            className="lp-feature-image lp-feature-image-wide"
            src="/courses/dermatopathology-410x290.webp"
            alt="Cosmetology and dermatology"
            loading="lazy"
          />
        </div>
      </section>
      <section className="lp-section">
        <div className="lp-container">
          <SectionHeading
            eyebrow="Why choose DMHCA?"
            title="Why Choose DMHCA for Advanced Medical Education?"
          />
          <div className="lp-card-grid">
            {benefits.map(({ icon: Icon, title, text }) => (
              <article className="lp-card" key={title}>
                <span className="lp-icon">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      {trainers.length > 0 && (
        <section className="lp-section lp-blush">
          <div className="lp-container">
            <SectionHeading eyebrow="Faculty" title="Learn with Experienced Medical Educators" />
            <div className="lp-faculty-list">
              {trainers.map((trainer) => (
                <article className="lp-faculty" key={trainer.name}>
                  {trainer.image && <img src={trainer.image} alt={trainer.name} loading="lazy" />}
                  <div>
                    <span>Programme faculty</span>
                    <h3>{trainer.name}</h3>
                    <p>{trainer.title || trainer.specialization}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="lp-section">
        <div className="lp-container">
          <SectionHeading
            eyebrow="Course details"
            title="Take the Next Step Towards Advanced Aesthetic Medicine Education"
          />
          <div className="lp-details">
            <dl>
              {[
                ["Programme", c.title],
                ["Duration", `${c.months} Months`],
                ["Lessons", c.lessons],
                ["Level", level],
                ["Language", "English"],
                ["Certificate", c.meta?.certificate],
                ["Eligibility", c.requirements?.join(", ")],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="lp-price">
              <Award />
              <span>Course fee</span>
              {quote ? (
                <>
                  <strong>{formatCourseMoney(quote.subtotal, quote.currency)}</strong>
                  {quote.gst > 0 && <p>+ applicable GST</p>}
                  <p>
                    Total including GST:{" "}
                    <b>{formatCourseMoney(quote.subtotal + quote.gst, quote.currency)}</b>
                  </p>
                </>
              ) : (
                <p>{pricingError || "Contact us for course pricing."}</p>
              )}
              <button
                type="button"
                className="lp-button lp-button-light"
                onClick={() => scrollToSection("enquire")}
              >
                Enquire about admission
              </button>
              <p>
                Connect with our academic team to understand the programme, eligibility and
                admission process.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="lp-section lp-blush" id="faqs">
        <div className="lp-container">
          <SectionHeading eyebrow="FAQs" title="Frequently Asked Questions" />
          <div className="lp-faqs">
            {faqs.map((faq) => (
              <details key={faq.q}>
                <summary>
                  {faq.q}
                  <ChevronDown />
                </summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className="lp-section">
        <div className="lp-container">
          <div className="lp-final-cta">
            <h2>Ready to Advance Your Knowledge in Aesthetic Medicine?</h2>
            <p>
              Take the next step towards expanding your understanding of cosmetology and modern
              aesthetic treatments with DMHCA.
            </p>
            <button
              type="button"
              className="lp-button lp-button-light"
              onClick={() => scrollToSection("enquire")}
            >
              Request a counsellor call <ArrowRight />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
