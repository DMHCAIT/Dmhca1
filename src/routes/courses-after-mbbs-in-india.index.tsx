import { createFileRoute, Link } from "@tanstack/react-router";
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

export const Route = createFileRoute("/courses-after-mbbs-in-india/")({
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
        property: "og:image",
        content: "https://www.dmhca.in/blog-images/best-courses-after-mbbs-india.jpg",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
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

function BlogContent() {
  return (
    <div className="home-page resource-page resource-article min-h-screen">
      <section className="resource-hero relative overflow-hidden">
        <div className="relative container-x py-4 sm:py-6 md:py-8">
          <Link
            to="/blog"
            className="mb-2 inline-flex items-center gap-2 text-xs text-white/80 transition hover:text-white sm:text-sm"
          >
            Back to Blogs
          </Link>
          <div className="max-w-3xl">
            <h1 className="mb-2 font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl md:text-4xl lg:text-5xl">
              Best Courses After MBBS in India: Career and Higher Study Options
            </h1>
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-4 sm:px-0 sm:py-6 md:py-8">
        <div className="container-x flex justify-center">
          <div className="relative w-full max-w-[992px] overflow-hidden rounded-lg shadow-lg sm:rounded-xl md:rounded-2xl md:shadow-2xl">
            <img
              src="/blog-images/best-courses-after-mbbs-india.jpg"
              width={1200}
              height={630}
              alt="Courses After MBBS in India"
              className="aspect-[1200/630] h-auto w-full object-cover"
              style={{ aspectRatio: "1200 / 630" }}
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <section className="bg-white/50 px-4 py-8 backdrop-blur-sm sm:px-0 sm:py-12 md:py-16">
        <div className="container-x max-w-4xl">
          <article dangerouslySetInnerHTML={{ __html: articleHtml }} />
        </div>
      </section>
    </div>
  );
}
