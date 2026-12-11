import { createFileRoute } from "@tanstack/react-router";
import { blogHead, loadManagedBlog, ManagedBlog } from "@/components/site/ManagedBlog";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => loadManagedBlog(params.slug),
  head: ({ loaderData }) => blogHead(loaderData),
  component: ManagedBlog,
});
