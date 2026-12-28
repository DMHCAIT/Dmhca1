import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { HeroArtwork } from "@/components/site/HeroArtwork";
import aboutStyles from "../about.css?url";

export const Route = createFileRoute("/about-dmhca")({
  head: () => ({
    links: [{ rel: "stylesheet", href: aboutStyles }],
    meta: [
      { title: "About DMHCA | Medical Education & Training in India" },
      {
        name: "description",
        content:
          "Learn about DMHCA, offering medical training and specialised courses/programs for doctors and healthcare professionals in India.",
      },
    ],
  }),
  component: About,
});

function About() {
  const [facultyPaused, setFacultyPaused] = useState(false);
  const faculty = [
    "Dr Bhuvaneshwari.webp",
    "Dr Nirvana Ibrahim.webp",
    "Dr Pranesh Jain.webp",
    "Dr Rajeev Gupta.webp",
    "Dr. kartikeya.webp",
    "Dr. Mysara.webp",
    "Dr. Prabhdeep Kaur.webp",
  ];

  return (
    <div className="home-page about-page about-reference-page">
      <section className="home-hero about-hero relative overflow-hidden mx-3 my-4 rounded-[1.5rem] sm:mx-8 sm:my-5 sm:rounded-[2rem] md:mx-12 lg:mx-20 xl:mx-32">
        <HeroArtwork />
        <div className="about-hero-inner container-home relative z-10">
          <div className="mx-auto max-w-6xl text-center">
            <div className="mb-4 inline-flex max-w-full items-center justify-center gap-2 rounded-full bg-white/10 px-3 py-2 sm:mb-5 sm:px-4">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold sm:h-4 sm:w-4" aria-hidden="true" />
              <p className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-gold sm:text-xs sm:tracking-[0.15em]">
                Excellence in Medical Education
              </p>
            </div>
            <h1 className="about-hero-title mb-4 whitespace-normal font-display leading-[1.08] tracking-[-0.04em] text-white sm:mb-5">
              Transforming Healthcare <span className="text-gold">Education</span>
            </h1>
            <p className="about-hero-description mx-auto mb-6 max-w-2xl leading-relaxed text-foreground/80 sm:mb-7">
              DMHCA empowers medical professionals with practical expertise and world-class
              education.
            </p>
            <div className="flex justify-center">
              <Link
                to="/top-medical-courses"
                className="hero-primary-action inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f7cbd7] sm:w-auto sm:px-6"
              >
                Explore Courses <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="about-introduction" aria-labelledby="about-intro-heading">
        <div className="container-home py-12 lg:py-16">
          <div className="about-introduction-grid">
            <div className="about-introduction-copy">
              <p className="about-introduction-eyebrow">About DMHCA</p>
              <h2 id="about-intro-heading">Education that advances clinical excellence</h2>
              <h3 className="sr-only">Who we are</h3>
              <p className="about-introduction-lead">
                DMHCA (Delhi Medical Health Care Academy) is a medical education and professional
                development institute based in New Delhi, India, dedicated to supporting the
                continuous learning and skill development of doctors and healthcare professionals.
                We aim to make specialised medical education more accessible through structured
                learning opportunities that help medical professionals expand their knowledge,
                strengthen their understanding of clinical subjects and stay informed about
                developments in modern healthcare.
              </p>
              <p>
                At DMHCA, we understand that medical education extends beyond formal academic
                qualifications. As healthcare practices, technologies and treatment approaches
                continue to evolve, healthcare professionals need opportunities to update their
                knowledge and develop expertise in their respective fields. Our educational
                programmes are designed to support this ongoing learning journey through specialised
                fellowships, postgraduate diploma programmes and certificate courses across various
                medical disciplines.
              </p>
            </div>
            <aside className="about-mission-card" aria-labelledby="about-mission-heading">
              <span className="about-mission-icon" aria-hidden="true">
                <Sparkles className="h-5 w-5" />
              </span>
              <p className="about-mission-label">Purpose & commitment</p>
              <h3 id="about-mission-heading">Our Mission</h3>
              <p>
                Our mission at DMHCA is to contribute to the advancement of healthcare education by
                providing accessible, structured and relevant learning opportunities for doctors and
                healthcare professionals. We believe that continuous education plays an important
                role in professional growth and helps medical practitioners remain informed about
                evolving clinical practices, medical advancements and emerging healthcare approaches.
              </p>
              <div className="about-mission-tags" aria-label="DMHCA learning pillars">
                <span>Accessible</span>
                <span>Structured</span>
                <span>Relevant</span>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section
        className="about-learning home-light-panel py-8 lg:py-10"
        aria-labelledby="about-steps-heading"
      >
        <div className="container-home">
          <div className="academic-intro mb-8">
            <h2
              id="about-steps-heading"
              className="font-display text-3xl text-foreground lg:text-4xl"
            >
              How it works?
            </h2>
          </div>
          <ol className="about-steps">
            {[
              {
                num: "01",
                title: "Browse courses",
                desc: "Discover curated courses from expert contributors.",
              },
              {
                num: "02",
                title: "Enroll securely",
                desc: "Fast, secure checkout with multiple payment options.",
              },
              {
                num: "03",
                title: "Start learning",
                desc: "Access materials instantly and follow guided practical modules.",
              },
            ].map((step) => (
              <li key={step.num} className="about-step">
                <span className="about-step-number font-display font-bold" aria-hidden="true">
                  {step.num}
                </span>
                <div className="about-step-content">
                  <h3 className="font-display text-xl text-[#29334a]">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-[#6b5b68]">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="about-clinical py-8 lg:py-10" aria-labelledby="about-clinical-heading">
        <div className="container-home">
          <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#800020]">
                Learning with DMHCA
              </p>
              <h2
                id="about-clinical-heading"
                className="font-display text-2xl font-bold leading-tight text-[#29334a] md:text-3xl"
              >
                Advance Your Clinical Learning with DMHCA
              </h2>
              <p className="mt-4 leading-relaxed text-[#6b5b68]">
                Explore specialised healthcare programs designed for working professionals. Learn
                through structured modules, live sessions, and guidance from experienced faculty,
                with study options that fit around clinical practice.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  ["Comprehensive Curriculum", "Practical, evidence-based modules."],
                  ["Flexible Learning", "Self-paced and live options."],
                  ["Learning Across Borders", "Connect with global faculty & peers."],
                  ["Mentorship", "Dedicated tutor support."],
                ].map(([title, description]) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="about-feature-icon grid h-9 w-9 shrink-0 place-items-center rounded-full">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-semibold text-[#29334a]">{title}</h3>
                      <p className="mt-1 text-sm text-[#6b5b68]">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/top-medical-courses"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 py-3 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#800020]"
                >
                  Explore Programs <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/contact-us" className="home-section-link text-sm">
                  Contact Admissions
                </Link>
              </div>
            </div>
            <div className="mx-auto w-full max-w-[446px] overflow-hidden rounded-2xl bg-[#ffffff]">
              <img
                src="/dmhca_about.webp"
                alt="Healthcare professional - DMHCA"
                width={446}
                height={288}
                className="h-auto w-full"
              />
              <div className="about-image-stats p-5 sm:p-6">
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm text-foreground/75">Courses available</dt>
                    <dd className="mt-1 text-3xl font-bold text-gold">103+</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-foreground/75">Learners</dt>
                    <dd className="mt-1 text-3xl font-bold text-gold">15,000+</dd>
                  </div>
                </dl>
                <p className="mt-4 text-sm text-foreground/75">
                  programs designed for healthcare professionals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="about-faculty py-12 lg:py-16" aria-labelledby="about-faculty-heading">
        <div className="container-home">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
            <div className="academic-intro">
              <h2
                id="about-faculty-heading"
                className="font-display text-3xl text-foreground lg:text-4xl"
              >
                Academic Leadership Members
              </h2>
            </div>
            <button
              type="button"
              className="about-faculty-pause home-section-link text-sm"
              aria-pressed={facultyPaused}
              onClick={() => setFacultyPaused((paused) => !paused)}
            >
              {facultyPaused ? "Resume movement" : "Pause movement"}
            </button>
          </div>
          <div className="about-faculty-strip">
            <div className="about-faculty-track" data-paused={facultyPaused}>
              {[false, true].map((duplicate) => (
                <div
                  className="about-faculty-group"
                  key={String(duplicate)}
                  aria-hidden={duplicate || undefined}
                >
                  {faculty.map((file) => {
                    const name = file.replace(/\.[^/.]+$/, "").replace(/^Dr\s+/, "Dr. ");
                    return (
                      <div key={file} className="about-faculty-card rounded-2xl">
                        <img
                          src={`/Faculty_images/${file}`}
                          alt={name}
                          width={250}
                          height={250}
                          className="about-faculty-portrait"
                          loading="lazy"
                        />
                        <div className="px-3 py-4 text-sm font-semibold text-[#29334a]">{name}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        className="about-admissions home-admissions home-section-panel"
        aria-labelledby="about-admissions-heading"
      >
        <HeroArtwork />
        <div className="container-home relative z-10 py-9 lg:py-12">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
            <div>
              <h2
                id="about-admissions-heading"
                className="mb-3 font-display text-3xl tracking-tight text-white lg:text-4xl"
              >
                Ready to Transform Your Career?
              </h2>
              <p className="mx-auto max-w-xl text-foreground/80">
                Join thousands of healthcare professionals who advanced their careers with DMHCA
              </p>
            </div>
            <Link
              to="/top-medical-courses"
              className="inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 text-center font-semibold transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
            >
              Browse Courses <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
