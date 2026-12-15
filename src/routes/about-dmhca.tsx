import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/about-dmhca")({
  head: () => ({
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
    <div className="home-page about-page">
      <section className="home-hero about-hero relative w-full overflow-hidden">
        <div className="home-hero-copy relative z-10">
          <p className="home-hero-eyebrow mb-3 text-xs font-bold uppercase tracking-[0.16em]">
            Excellence in Medical Education
          </p>
          <h1 className="mb-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#29334a] sm:text-4xl">
            <span className="home-hero-title-accent">Transforming Healthcare</span> Education
          </h1>
          <p className="home-hero-description mx-auto mb-5 max-w-lg text-sm leading-relaxed sm:text-base">
            DMHCA empowers medical professionals with practical expertise and world-class education.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/top-medical-courses"
              className="hero-primary-action inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f7cbd7]"
            >
              Explore Courses <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-12 md:py-16" aria-labelledby="about-intro-heading">
        <div className="container-home">
          <div className="home-popular-heading">
            <h2 id="about-intro-heading">About DMHCA</h2>
          </div>
          <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-[#eadde3] bg-[#ffffff] p-6 sm:p-8">
              <h3 className="text-xl font-bold text-[#29334a]">Who we are</h3>
              <p className="mt-3 leading-relaxed text-[#6b5b68]">
                DMHCA is a prestigious institute that specializes in medical training courses. Our
                institute is dedicated to equipping students with the knowledge and skills necessary
                to provide compassionate, understanding, and effective healthcare to those in need.
              </p>
            </div>
            <div className="rounded-2xl border border-[#eadde3] bg-[#ffffff] p-6 sm:p-8">
              <h3 className="text-xl font-bold text-[#29334a]">Our mission</h3>
              <p className="mt-3 leading-relaxed text-[#6b5b68]">
                Our mission at DMHCA is to provide a transformative healthcare education experience.
                We believe that education is the key to the future and that healthcare is an
                essential field for the sustenance, maintenance, and existence of human beings. That
                is why we are committed to providing our trainees with the competence and skills
                necessary to ensure the well-being of the world's population with knowledge,
                conviction, and confidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white pb-12 md:pb-16" aria-labelledby="about-steps-heading">
        <div className="container-home">
          <div className="rounded-2xl bg-[#fdf2f5] p-5 sm:p-8">
            <div className="home-popular-heading">
              <h2 id="about-steps-heading">How it works</h2>
            </div>
            <ol className="grid gap-4 md:grid-cols-3">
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
                <li key={step.num} className="rounded-2xl border border-[#eadde3] bg-[#ffffff] p-5">
                  <span
                    className="grid h-11 w-11 place-items-center rounded-xl bg-[#fdf2f5] text-lg font-bold text-[#800020]"
                    aria-hidden="true"
                  >
                    {step.num}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#29334a]">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-[#6b5b68]">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-white pb-12 md:pb-16" aria-labelledby="about-clinical-heading">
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
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#fdf2f5] text-[#800020]">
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
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#800020] px-5 py-2.5 font-semibold text-white transition hover:bg-[#630019] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#800020]"
                >
                  Explore Programs <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/contact-us" className="home-section-link text-sm">
                  Contact Admissions
                </Link>
              </div>
            </div>
            <div className="mx-auto w-full max-w-[446px] overflow-hidden rounded-2xl border border-[#eadde3] bg-[#ffffff]">
              <img
                src="/dmhca_about.webp"
                alt="Healthcare professional - DMHCA"
                width={446}
                height={288}
                className="h-auto w-full"
              />
              <div className="bg-[#fdf2f5] p-5 sm:p-6">
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm text-[#6b5b68]">Courses available</dt>
                    <dd className="mt-1 text-2xl font-bold text-[#800020]">103+</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6b5b68]">Learners</dt>
                    <dd className="mt-1 text-2xl font-bold text-[#800020]">15,000+</dd>
                  </div>
                </dl>
                <p className="mt-4 text-sm text-[#6b5b68]">
                  programs designed for healthcare professionals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white pb-12 md:pb-16" aria-labelledby="about-faculty-heading">
        <div className="container-home">
          <div className="rounded-2xl bg-[#fdf2f5] p-5 sm:p-8">
            <div className="home-popular-heading">
              <h2 id="about-faculty-heading">Academic Leadership Members</h2>
            </div>
            <div className="mb-4 flex justify-end">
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
                          <div className="px-3 py-4 text-sm font-semibold text-[#29334a]">
                            {name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white pb-12 md:pb-16" aria-labelledby="about-admissions-heading">
        <div className="container-home">
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#fdf2f5] p-6 sm:p-8">
            <div>
              <h2
                id="about-admissions-heading"
                className="text-xl font-bold text-[#29334a] sm:text-2xl"
              >
                Ready to Transform Your Career?
              </h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-[#6b5b68]">
                Join thousands of healthcare professionals who advanced their careers with DMHCA
              </p>
            </div>
            <Link
              to="/top-medical-courses"
              className="inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full bg-[#800020] px-5 py-2.5 text-center font-semibold text-white transition hover:bg-[#630019] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#800020]"
            >
              Browse Courses <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
