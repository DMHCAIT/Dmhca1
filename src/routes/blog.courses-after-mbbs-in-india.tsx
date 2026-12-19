import { blogHead, loadManagedBlog, ManagedBlog } from "@/components/site/ManagedBlog";
import { createFileRoute } from "@tanstack/react-router";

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
    links: [
      {
        rel: "canonical",
        href: "https://www.dmhca.in/blog/courses-after-mbbs-in-india",
      },
    ],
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
