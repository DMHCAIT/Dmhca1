import { createFileRoute } from "@tanstack/react-router";
import { blogHead, loadManagedBlog, ManagedBlog } from "@/components/site/ManagedBlog";

const slug = "clinical-cardiology-fellowship-vs-dm-cardiology";

export const Route = createFileRoute("/blog/clinical-cardiology-fellowship-vs-dm-cardiology")({
  loader: () => loadManagedBlog(slug),
  head: ({ loaderData }) => ({
    ...blogHead(loaderData),
    links: [{ rel: "canonical", href: `https://www.dmhca.in/blog/${slug}` }],
  }),
  component: ManagedBlog,
});
