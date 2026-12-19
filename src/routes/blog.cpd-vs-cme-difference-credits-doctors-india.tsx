import { createFileRoute } from "@tanstack/react-router";
import { blogHead, loadManagedBlog, ManagedBlog } from "@/components/site/ManagedBlog";

const slug = "cpd-vs-cme-difference-credits-doctors-india";

export const Route = createFileRoute("/blog/cpd-vs-cme-difference-credits-doctors-india")({
  loader: () => loadManagedBlog(slug),
  head: ({ loaderData }) => ({
    ...blogHead(loaderData),
    links: [{ rel: "canonical", href: `https://www.dmhca.in/blog/${slug}` }],
  }),
  component: ManagedBlog,
});
