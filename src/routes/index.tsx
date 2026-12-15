import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  GraduationCap,
  Network,
  Stethoscope,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { categories } from "@/data/course-categories";

const popularCourses = [
  {
    title: "Fellowship in Radiology",
    slug: "fellowship-in-radiology",
    image: "/courses/fellowship_radiology_course.webp",
    program: "Fellowship",
    lessons: 75,
  },
  {
    title: "Fellowship in Clinical Cardiology",
    slug: "fellowship-in-clinical-cardiology",
    image: "/courses/21003304_cardio_onc_og-410x290.webp",
    program: "Fellowship",
    lessons: 70,
  },
  {
    title: "PG Diploma in Dermatology",
    slug: "pg-diploma-in-dermatology",
    image: "/courses/pg_diploma_dermatology.webp",
    program: "PG Diploma",
    lessons: 38,
  },
];

const specialtyLearningAreas = [
  { title: "Radiology", description: "Diagnostic imaging, ultrasound, CT and MRI", icon: "radiology" },
  {
    title: "Cardiology",
    description: "Clinical cardiology, echocardiography, hypertension and cardiovascular risk",
    icon: "cardiology",
  },
  {
    title: "Dermatology",
    description: "Skin disorders, hair/scalp conditions and cosmetology",
    icon: "dermatology",
  },
  {
    title: "Obstetrics & Gynaecology",
    description: "Antenatal care, fetal medicine, high-risk pregnancy and infertility",
    icon: "gynaecology",
  },
  {
    title: "Emergency Medicine",
    description: "Emergency assessment, trauma, critical care and acute conditions",
    icon: "emergency",
  },
  {
    title: "Endocrinology",
    description: "Diabetes, thyroid, obesity and hormonal disorders",
    icon: "endocrinology",
  },
];

// Illustrative stock photos, not portraits of the reviewers:
// https://www.pexels.com/photo/doctor-19438557/
// https://www.pexels.com/photo/portrait-of-female-doctor-with-stethoscope-37476742/
// https://www.pexels.com/photo/portrait-of-a-doctor-in-a-medical-apron-14438788/
const reviewIllustrations = [
  "/reviews/illustrative-doctor-1.jpg",
  "/reviews/illustrative-doctor-2.jpg",
  "/reviews/illustrative-doctor-3.jpg",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Online Medical Courses, Fellowships & Diplomas | DMHCA" },
      {
        name: "description",
        content:
          "Explore online medical courses at DMHCA, including fellowships, PG diplomas and certificate programs designed to help doctors build practical clinical skills.",
      },
      {
        name: "keywords",
        content:
          "dmhca, dmhca.in, top medical courses, top medical courses online, medical courses, online fellowship, medical education, cardiology, radiology, gynecology, dermatology, PG diploma, certificate courses",
      },
      { name: "viewport", content: "width=device-width, initial-scale=1.0, maximum-scale=5.0" },
      { name: "author", content: "DMHCA" },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      {
        property: "og:title",
        content: "DMHCA - Top Institute For Medical Courses | Accredited Online Fellowships",
      },
      {
        property: "og:description",
        content:
          "Advance your medical career with accredited online fellowships and certificate programs across radiology, cardiology, gynaecology, dermatology, oncology and more.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://www.dmhca.in/logo.webp" },
      { property: "og:url", content: "https://www.dmhca.in/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "DMHCA - Top Institute For Medical Courses" },
      {
        name: "twitter:description",
        content:
          "Advance your medical career with accredited online fellowships and certificate programs",
      },
      { name: "twitter:image", content: "https://www.dmhca.in/logo.webp" },
      { name: "theme-color", content: "#1a2a4a" },
    ],
    links: [{ rel: "dns-prefetch", href: "https://cdn.jsdelivr.net" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "EducationalOrganization",
              "@id": "https://www.dmhca.in/#organization",
              name: "DMHCA",
              alternateName: ["DMHCA", "dmhca.in"],
              url: "https://www.dmhca.in/",
              logo: "https://www.dmhca.in/logo.webp",
              description:
                "DMHCA offers top medical courses online: fellowships, PG diplomas and certificate programs for doctors.",
            },
            {
              "@type": "WebSite",
              "@id": "https://www.dmhca.in/#website",
              url: "https://www.dmhca.in/",
              name: "DMHCA",
              alternateName: ["dmhca.in", "DMHCA Medical Courses"],
              publisher: { "@id": "https://www.dmhca.in/#organization" },
            },
          ],
        }),
      },
    ],
  }),
  component: Home,
});

function Home() {
  const [reviewPage, setReviewPage] = useState(0);
  const [popularCourseImages, setPopularCourseImages] = useState<Record<string, string>>({});
  // Match the server render before reading the viewport after hydration.
  const [screenSize, setScreenSize] = useState(1024);
  useEffect(() => {
    const handleResize = () => setScreenSize(window.innerWidth);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const reviewsPerPage = screenSize < 640 ? 1 : screenSize < 1024 ? 2 : 3;

  useEffect(() => {
    let active = true;

    async function loadPopularCourseImages() {
      try {
        const [{ supabaseClient }, { mergeCourseListData }] = await Promise.all([
          import("@/lib/supabase"),
          import("@/lib/course-list-data"),
        ]);
        const { data, error } = await supabaseClient
          .from("courses")
          .select("id,slug,title,image_url,testimonials")
          .in("slug", popularCourses.map((course) => course.slug));
        if (error) throw error;

        const images: Record<string, string> = {};
        for (const row of data ?? []) {
          const course = mergeCourseListData(row, []);
          if (course.image) images[course.slug] = course.image;
        }
        if (active) setPopularCourseImages(images);
      } catch (error) {
        console.error("Unable to load popular course images:", error);
      }
    }

    void loadPopularCourseImages();
    return () => {
      active = false;
    };
  }, []);

  // Memoize reviews array to prevent recreation on every render
  const reviews = useMemo(
    () => [
      {
        name: "Ahsan Habib",
        role: "Bangladesh",
        text: "Hi I am Dr.Jakaria from Bangladesh. I have completed the fellowship on endocrinology course from here. Their educational system is very good.. thanks to DMHCA.",
        image: "/courses/Ahsan-Habib-150x150.jpg",
        rating: 5,
      },
      {
        name: "Pragya Rajbhandari",
        role: "Jaipur",
        text: "My journey through the Pediatric Neurology Fellowship Program at your institute has been an incredibly rewarding experience. I've gained valuable clinical knowledge, hands-on training, and deepened my understanding of neurological conditions in children. Thank you for everything!",
        image: "/courses/Pragya-150x150.jpg",
        rating: 4.5,
      },
      {
        name: "Shahjad Khan",
        role: "Lucknow",
        text: "I recently completed the Fellowship in Diabetology at DMHCA, and it has been a transformative journey in my medical career. The program is well-structured, combining updated theoretical modules with excellent hands-on clinical training.",
        image: "/courses/sahjad-khan-150x150.jpg",
        rating: 5,
      },
    ],
    [],
  );
  const reviewPageCount = Math.ceil(reviews.length / reviewsPerPage);
  const currentReviewPage = reviewPage % reviewPageCount;
  const displayedReviews = reviews.slice(
    currentReviewPage * reviewsPerPage,
    (currentReviewPage + 1) * reviewsPerPage,
  );
  const nextReviews = () => setReviewPage((page) => (page + 1) % reviewPageCount);
  const prevReviews = () =>
    setReviewPage((page) => (page % reviewPageCount - 1 + reviewPageCount) % reviewPageCount);

  // Memoize Organization Schema for Homepage
  const organizationSchema = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "DMHCA",
      url: "https://www.dmhca.in",
      logo: "https://www.dmhca.in/logo.webp",
      description:
        "Top institute for accredited medical courses, fellowships and certificate programs",
      sameAs: [
        "https://www.facebook.com/dmhca",
        "https://twitter.com/dmhca",
        "https://www.linkedin.com/company/dmhca",
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "Customer Support",
        email: "info@dmhca.in",
      },
    }),
    [],
  );

  return (
    <div className="home-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />

      <section className="home-hero home-banner relative w-full overflow-hidden">
        <div className="home-hero-copy relative z-10 max-w-2xl px-6 py-8 sm:px-10 lg:px-12">
          <p className="home-hero-eyebrow mb-3 text-[0.7rem] font-bold uppercase tracking-[0.16em] sm:text-xs">
            Your specialty. Our expertise.
          </p>
          <h1 className="mb-3 max-w-xl font-display text-[1.75rem] font-bold leading-[1.12] tracking-tight text-[#29334a] lg:text-[2.25rem]">
            <span className="home-hero-title-accent">Advance Your Medical Career </span>
            <br className="hidden sm:block" />
            with Specialized Online Courses
          </h1>
          <p className="home-hero-description mb-5 max-w-lg text-sm leading-relaxed text-[#6b5b68] sm:text-base">
            Explore fellowships, PG Diplomas and certificate programs for doctors and healthcare
            professionals.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/top-medical-courses"
              className="hero-primary-action group inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#800020]"
            >
              Explore Medical Programs
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              to="/contact-us"
              className="home-hero-secondary inline-flex min-h-11 items-center rounded-full border px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#800020]"
            >
              Speak to an Academic Counsellor
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section
        aria-label="DMHCA at a glance"
        className="home-impact mx-6 mt-5 sm:mx-16 sm:mt-7 lg:mx-32 lg:mt-8 rounded-[1.75rem]"
      >
        <dl className="container-home grid grid-cols-2 md:grid-cols-4 text-center">
          {[
            { k: "103+", v: "Specialised programs" },
            { k: "60+", v: "Faculty worldwide" },
            { k: categories.length.toString(), v: "Clinical specialties" },
            { k: "50+", v: "Countries reached" },
          ].map((s) => (
            <div key={s.v} className="home-impact-item">
              <dt className="home-impact-label">{s.v}</dt>
              <dd className="home-impact-value font-display">{s.k}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Popular courses */}
      <section className="home-surface home-specialties py-12 md:py-16">
        <div className="container-home">
          <div className="home-popular-heading">
            <h2>Explore Our Most Popular Courses</h2>
          </div>
          <div className="home-popular-grid grid gap-6 sm:grid-cols-3">
            {popularCourses.map((course) => (
              <article key={course.slug}>
                <Link
                  to="/courses/$slug"
                  params={{ slug: course.slug }}
                  className="home-popular-card"
                >
                  <div className="home-popular-image">
                    <img
                      src={popularCourseImages[course.slug] || course.image}
                      alt=""
                      width={380}
                      height={230}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                    <span className="home-popular-arrow" aria-hidden="true">
                      <ChevronRight size={18} />
                    </span>
                  </div>
                  <div className="home-popular-content">
                    <h3>{course.title}</h3>
                    <ul className="home-popular-details">
                      <li>
                        <GraduationCap aria-hidden="true" size={17} /> Program Type: {course.program}
                      </li>
                      <li>
                        <Clock3 aria-hidden="true" size={17} /> Duration: 12 Months
                      </li>
                      <li>
                        <BookOpen aria-hidden="true" size={17} /> Lessons: {course.lessons}
                      </li>
                    </ul>
                    <span className="home-popular-cta">
                      View Curriculum <ArrowRight aria-hidden="true" size={16} />
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-benefits-section" aria-labelledby="home-benefits-heading">
        <div className="container-home">
          <div className="home-benefits-panel">
            <div className="home-benefits-intro">
              <h2 id="home-benefits-heading">Why Choose DMHCA for Medical Education?</h2>
              <p>
                Build specialized skills with expert-led online medical courses designed for your
                professional growth.
              </p>
            </div>
            <ul className="home-benefits-grid">
              {[
                { lines: ["Experienced", "Medical Educators"], icon: GraduationCap },
                { lines: ["Specialty-Focused", "Curriculum"], icon: BookOpen },
                { lines: ["Flexible Learning", "Options"], icon: CalendarDays },
                { lines: ["Multiple Learning", "Pathways"], icon: Network },
              ].map(({ lines, icon: Icon }) => (
                <li key={lines.join(" ")}>
                  <Icon aria-hidden="true" size={28} />
                  <span className="home-benefits-label">
                    {lines[0]} <br />{lines[1]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="home-learning-areas" aria-labelledby="home-learning-areas-heading">
        <div className="container-home">
          <div className="home-popular-heading">
            <h2 id="home-learning-areas-heading">Explore Medical Specialties and Their Learning Areas</h2>
          </div>
          <ul className="home-learning-grid">
            {specialtyLearningAreas.map(({ title, description, icon }) => (
              <li key={title}>
                <span aria-hidden="true" className={`home-learning-icon home-learning-icon-${icon}`} />
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="home-learning-action">
            <Link to="/top-medical-courses" className="home-learning-cta">
              Explore All Medical Specialties <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* University Partners / Academic Alliances */}
      <section className="home-academic" aria-labelledby="home-academic-heading">
        <div className="container-home">
          <div className="academic-panel">
            <p className="academic-eyebrow">Academic alliances</p>
            <div className="home-popular-heading">
              <h2 id="home-academic-heading">Academic partners</h2>
            </div>

            <div className="academic-logo-grid">
              {[
                {
                  file: "AAA-logo.png",
                  src: "/academic-aaa-320.webp",
                  name: "American Accreditation Association",
                  width: 349,
                  height: 141,
                },
                {
                  file: "btu_hero_logo.webp",
                  name: "Bir Tikendrajit University",
                  width: 150,
                  height: 150,
                },
                {
                  file: "duke logo.webp",
                  src: "/academic-duke-320.webp",
                  name: "Duke International University",
                  width: 480,
                  height: 187,
                },
                {
                  file: "ibmp-logo.webp",
                  name: "International Board of Medical Practitioners",
                  width: 96,
                  height: 96,
                },
                {
                  file: "logo-srdu.webp",
                  src: "/academic-srdu-320.webp",
                  name: "Shri Rukmani Dwarkadhish University",
                  width: 480,
                  height: 196,
                },
                {
                  file: "ACTD-logo.png",
                  src: "/academic-actd-176.webp",
                  name: "American Council of Training and Development",
                  width: 240,
                  height: 240,
                },
              ].map(
                ({
                  file,
                  src,
                  name,
                  width,
                  height,
                }: {
                  file: string;
                  src?: string;
                  name: string;
                  width: number;
                  height: number;
                }) => (
                  <figure key={file} className="academic-logo-item">
                    <div className="academic-logo-image">
                      <img
                        src={src ?? `/ACADEMIC PARTNERS/${file}`}
                        alt={name}
                        width={width}
                        height={height}
                        style={{
                          maxWidth: `min(100%, ${file === "AAA-logo.png" ? 210 : file === "ibmp-logo.webp" || file === "btu_hero_logo.webp" ? 88 : 240}px)`,
                          maxHeight: 72,
                        }}
                        loading="lazy"
                        className="object-contain"
                      />
                    </div>
                    <figcaption aria-hidden="true">{name}</figcaption>
                  </figure>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Google Reviews / Alumni Voices */}
      <section className="home-alumni" aria-labelledby="home-alumni-heading">
        <div className="container-home">
          <div className="home-popular-heading">
            <h2 id="home-alumni-heading">Meet Our Successful Doctors</h2>
          </div>
          <div
            className={`home-review-carousel${reviewPageCount === 1 ? " home-review-carousel-static" : ""}`}
          >
            {reviewPageCount > 1 && (
              <button
                type="button"
                onClick={prevReviews}
                className="home-review-nav home-review-prev"
                aria-label="Previous reviews"
              >
                <ChevronLeft aria-hidden="true" size={20} />
              </button>
            )}
            <div className="home-review-grid" aria-live="polite" aria-atomic="true">
              {displayedReviews.map((r, offset) => {
                const index = currentReviewPage * reviewsPerPage + offset;
                const isLong = r.text.length > 100;
                const excerpt = isLong ? `${r.text.slice(0, 100).replace(/\s+\S*$/, "")}…` : r.text;

                return (
                  <article key={index} className="home-review-card">
                    <div className="home-review-portrait">
                      <img src={reviewIllustrations[index % reviewIllustrations.length]} alt="" loading="lazy" />
                    </div>
                    <div className="home-review-content">
                      <h3>{r.name}</h3>
                      <p className="home-review-role">{r.role}</p>
                      <p className="home-review-text">{excerpt}</p>
                      {isLong && (
                        <Dialog>
                          <DialogTrigger asChild>
                            <button
                              type="button"
                              className="home-review-expand"
                              aria-label={`Read full review by ${r.name}`}
                            >
                              Read more
                            </button>
                          </DialogTrigger>
                          <DialogContent className="home-review-dialog" overlayClassName="home-review-overlay">
                            <div className="home-review-dialog-header">
                              <div className="home-review-portrait">
                                <img src={reviewIllustrations[index % reviewIllustrations.length]} alt="" />
                              </div>
                              <div>
                                <DialogTitle>{r.name}</DialogTitle>
                                <DialogDescription className="home-review-role">{r.role}</DialogDescription>
                              </div>
                            </div>
                            <p className="home-review-dialog-text">{r.text}</p>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            {reviewPageCount > 1 && (
              <button
                type="button"
                onClick={nextReviews}
                className="home-review-nav home-review-next"
                aria-label="Next reviews"
              >
                <ChevronRight aria-hidden="true" size={20} />
              </button>
            )}
            {reviewPageCount > 1 && (
              <div className="home-review-pagination" aria-label="Review pages">
                {Array.from({ length: reviewPageCount }, (_, page) => (
                  <button
                    key={page}
                    type="button"
                    className="home-review-dot"
                    aria-label={`Show review page ${page + 1} of ${reviewPageCount}`}
                    aria-current={page === currentReviewPage ? "true" : undefined}
                    onClick={() => setReviewPage(page)}
                  >
                    <span aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Training partners - moving marquee */}
      <section className="home-training" aria-labelledby="home-training-heading">
        <div className="container-home">
          <div className="academic-panel">
            <p className="academic-eyebrow">Training network</p>
            <div className="home-popular-heading">
              <h2 id="home-training-heading">Our training partners</h2>
            </div>

            <div className="home-logo-marquee overflow-hidden">
              <div className="training-logo-track">
                {(() => {
                  const logos = [
                    {
                      file: "images (1).webp",
                      name: "Vydehi Advanced Simulation Academy (VASA)",
                      width: 288,
                      height: 175,
                    },
                    {
                      file: "images.webp",
                      name: "Ferty9 Fertility Center",
                      width: 331,
                      height: 152,
                    },
                    {
                      file: "KIMS_Main_Logo_Col-01.webp",
                      src: "/training-kims-480.webp",
                      name: "KIMS Hospitals",
                      width: 901,
                      height: 402,
                    },
                    { file: "Logo-medicover.webp", name: "Medicover Hospitals", width: 250, height: 250 },
                    { file: "logo.webp", name: "Ford Hospital", width: 109, height: 56 },
                    {
                      file: "Noora-Logo-01.webp",
                      src: "/training-noora-480.webp",
                      name: "Noora Hospital",
                      width: 2250,
                      height: 869,
                    },
                    {
                      file: "Untitled-design.webp",
                      name: "Dharma Diabetes & Metabolic Clinics",
                      width: 500,
                      height: 500,
                    },
                    {
                      file: "VPH_New-Logo-1024x462.webp",
                      src: "/training-vph-480.webp",
                      name: "Virinchi Hospitals",
                      width: 1024,
                      height: 462,
                    },
                  ];
                  return [0, 1].map((copy) => (
                    <div
                      className="training-logo-group"
                      key={copy}
                      aria-hidden={copy === 1 ? true : undefined}
                    >
                      {logos.map(({ file, src, name, width, height }) => (
                        <figure key={file} className="training-logo-item">
                          <div className="training-logo-image">
                            <img
                              src={src ?? `/Training partners/${file}`}
                              alt={name}
                              width={width}
                              height={height}
                              loading="lazy"
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                          <figcaption aria-hidden="true">{name}</figcaption>
                        </figure>
                      ))}
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-counsellor" aria-labelledby="home-counsellor-heading">
        <div className="container-home home-counsellor-inner">
          <Stethoscope className="home-counsellor-icon" aria-hidden="true" />
          <div className="home-counsellor-copy">
            <h2 id="home-counsellor-heading">Find the Right Medical Program for Your Career</h2>
            <p>Speak with our academic counsellors and explore available programs.</p>
          </div>
          <Link to="/contact-us" className="home-counsellor-action">
            Talk to an Academic Counsellor <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
