import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { MouseEvent } from "react";
import articleHtml from "@/content/best-courses-after-mbbs-india.html?raw";

const faqItems = [
  {
    question: "What are the best courses after MBBS in India?",
    answer:
      "Popular options include MD, MS, DNB, NBEMS Diploma, eligible fellowship programmes, certificate courses, MPH and MBA in Healthcare Management. The best choice depends on your career goals and the programme's eligibility and recognition.",
  },
  {
    question: "What can I study after MBBS apart from MD and MS?",
    answer:
      "You can consider DNB, NBEMS Diploma, eligible fellowships, professional diploma and certificate courses, public health, clinical research or healthcare management.",
  },
  {
    question: "Can I pursue fellowship courses after MBBS?",
    answer:
      "Yes. Some fellowships accept MBBS graduates, while others require an MD, MS or DNB. Check the programme's eligibility, curriculum and recognition before enrolling.",
  },
  {
    question: "What are the best non-clinical career options after MBBS?",
    answer:
      "Options include public health, epidemiology, hospital administration, healthcare management, clinical research, medical writing, medical education and digital health.",
  },
  {
    question: "Can I pursue online medical courses after MBBS?",
    answer:
      "Yes. MBBS graduates can take eligible online certificate, fellowship and professional diploma courses. Check the course's credibility and remember that online programmes do not replace recognised postgraduate training.",
  },
];

export const Route = createFileRoute("/blog/courses-after-mbbs-in-india")({
  head: () => ({
    meta: [
      { title: "Courses After MBBS in India: Best Options for Doctors" },
      {
        name: "description",
        content:
          "Explore the best courses after MBBS in India, including MD, MS, DNB, fellowships, diplomas and non-clinical career options for doctors.",
      },
      { name: "robots", content: "index, follow" },
      {
        property: "og:title",
        content: "Courses After MBBS in India: Best Options for Doctors",
      },
      {
        property: "og:description",
        content:
          "Explore the best courses after MBBS in India, including MD, MS, DNB, fellowships, diplomas and non-clinical career options for doctors.",
      },
      { property: "og:type", content: "article" },
      {
        property: "og:url",
        content: "https://www.dmhca.in/blog/courses-after-mbbs-in-india",
      },
      {
        property: "og:image",
        content: "https://www.dmhca.in/blog-images/best-courses-after-mbbs-india.webp",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": "https://www.dmhca.in/blog/courses-after-mbbs-in-india#faq",
          url: "https://www.dmhca.in/blog/courses-after-mbbs-in-india",
          mainEntity: faqItems.map(({ question, answer }) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: {
              "@type": "Answer",
              text: answer,
            },
          })),
        }),
      },
    ],
  }),
  component: BlogContent,
});

function handleSectionNavigation(event: MouseEvent<HTMLDivElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return;
  }

  const link = event.target.closest('a[href^="#"]');
  const href = link?.getAttribute("href");
  if (!href || href === "#") return;

  const heading = document.getElementById(href.slice(1));
  if (!heading) return;

  event.preventDefault();
  heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
}

function BlogContent() {
  return (
    <div
      className="home-page resource-page resource-article mbbs-guide min-h-screen"
      onClick={handleSectionNavigation}
    >
      <section className="resource-hero relative overflow-hidden">
        <div className="relative container-x">
          <Link to="/blog" className="mbbs-guide-back">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Blogs
          </Link>
          <div className="mbbs-guide-hero-content">
            <h1>Best Courses After MBBS in India: Career and Higher Study Options</h1>
          </div>
        </div>
      </section>

      <section className="mbbs-guide-image">
        <div className="container-x">
          <div>
            <picture>
              <source
                media="(max-width: 639px)"
                srcSet="/blog-images/best-courses-after-mbbs-india-mobile.webp"
                width={414}
                height={207}
              />
              <img
                src="/blog-images/best-courses-after-mbbs-india.webp"
                width={1024}
                height={342}
                alt="Courses After MBBS in India"
                fetchPriority="high"
              />
            </picture>
          </div>
        </div>
      </section>

      <section className="mbbs-guide-article">
        <div className="container-x">
          <article dangerouslySetInnerHTML={{ __html: articleHtml }} />
        </div>
      </section>
    </div>
  );
}
