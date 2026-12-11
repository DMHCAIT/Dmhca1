import {
  blogHead,
  handleSectionNavigation,
  loadManagedBlog,
  ManagedBlog,
} from "@/components/site/ManagedBlog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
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
  loader: () => loadManagedBlog("courses-after-mbbs-in-india"),
  head: ({ loaderData }) => ({
    ...blogHead(loaderData),
    ...(loaderData?.original
      ? {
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
                  acceptedAnswer: { "@type": "Answer", text: answer },
                })),
              }),
            },
          ],
        }
      : {}),
  }),
  component: ManagedBlog,
});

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
