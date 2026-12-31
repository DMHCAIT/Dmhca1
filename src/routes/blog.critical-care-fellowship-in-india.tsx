import { createFileRoute } from "@tanstack/react-router";
import { blogHead, loadManagedBlog, ManagedBlog } from "@/components/site/ManagedBlog";

const slug = "critical-care-fellowship-in-india";

export const Route = createFileRoute("/blog/critical-care-fellowship-in-india")({
  loader: () => loadManagedBlog(slug),
  head: ({ loaderData }) => ({
    ...blogHead(loaderData),
    links: [{ rel: "canonical", href: `https://www.dmhca.in/blog/${slug}` }],
  }),
  component: ManagedBlog,
});
