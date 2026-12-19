import { createFileRoute } from "@tanstack/react-router";
import { blogHead, loadManagedBlog, ManagedBlog } from "@/components/site/ManagedBlog";

const slug = "difference-between-fellowship-pg-diploma-for-doctors-india";
const canonical = `https://www.dmhca.in/blog/${slug}`;
const faq = [
  {
    question: "Is a fellowship the same as an MD",
    answer:
      "No. An MD is a postgraduate degree. A fellowship is a focused programme that adds depth in one area. It does not replace the degree, especially for teaching and many government posts.",
  },
  {
    question: "Can I do a PG diploma and a fellowship",
    answer:
      "Yes. Many doctors take a diploma for the foundation and a fellowship later for depth. Choose courses whose content does not repeat.",
  },
  {
    question: "Which is better for a working doctor",
    answer:
      "Both can be studied online at DMHCA. The better choice depends on your goal. Check the clinical training period of the course and decide accordingly.",
  },
  {
    question: "How long does each take",
    answer:
      "At DMHCA, most fellowships and PG diplomas run for 12 months, and some fellowships run for 6 months. Confirm the duration on the course page.",
  },
  {
    question: "What are the eligibility rules",
    answer:
      "They differ from course to course. Some programmes accept MBBS, BDS, BAMS and other graduates, while others expect a postgraduate degree in the subject. The course page lists the current requirements.",
  },
];

export const Route = createFileRoute(
  "/blog/difference-between-fellowship-pg-diploma-for-doctors-india",
)({
  loader: () => loadManagedBlog(slug),
  head: ({ loaderData }) => {
    const head = blogHead(loaderData);
    const faqUnchanged =
      loaderData &&
      faq.every(
        ({ question, answer }) =>
          loaderData.content.includes(`${question}?`) && loaderData.content.includes(answer),
      );
    return {
      ...head,
      meta: [
        ...head.meta.filter((item) => item.property !== "og:url"),
        { property: "og:url", content: canonical },
        { name: "robots", content: "index, follow" },
      ],
      links: [{ rel: "canonical", href: canonical }],
      ...(faqUnchanged
        ? {
            scripts: [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: faq.map(({ question, answer }) => ({
                    "@type": "Question",
                    name: question,
                    acceptedAnswer: { "@type": "Answer", text: answer },
                  })),
                }),
              },
            ],
          }
        : {}),
    };
  },
  component: ManagedBlog,
});
