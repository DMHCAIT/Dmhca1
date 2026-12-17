import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { ResourceHero } from "@/components/site/ResourceHero";
import { getBlogs } from "@/lib/blogs.function";
import { useBlogRefresh } from "@/hooks/useBlogRefresh";
import listingHeroStyles from "../listing-hero.css?url";

export const Route = createFileRoute("/blog/")({
  loader: () => getBlogs(),
  head: () => ({
    links: [{ rel: "stylesheet", href: listingHeroStyles }],
    meta: [
      { title: "Medical Blogs — DMHCA" },
      {
        name: "description",
        content:
          "Explore comprehensive medical blogs covering career guidance, specializations, courses, and educational resources.",
      },
    ],
  }),
  component: BlogsListing,
});

function BlogsListing() {
  useBlogRefresh();
  const { blogs: blogsList, unavailable } = Route.useLoaderData();
  return (
    <div className="home-page resource-page resource-blogs-page min-h-screen">
      <div className="flow-root bg-white pb-6">
        <ResourceHero
          eyebrow="Insights for your medical career"
          title="Medical Blogs"
          description="Explore comprehensive articles on medical specializations, career guidance, and educational resources."
        />
      </div>

      <section className="resource-list-section" aria-labelledby="blogs-heading">
        <div className="container-home">
          <div className="resource-list-heading">
            <div>
              <p>Explore and learn</p>
              <h2 id="blogs-heading">Latest articles</h2>
            </div>
          </div>
          {unavailable && (
            <p role="alert" className="mb-6 text-red-700">
              Some articles may be unavailable. Please try again later.
            </p>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {blogsList.map((blog) => (
              <Link
                key={blog.slug}
                to="/blog/$slug"
                params={{ slug: blog.slug }}
                className="resource-card group flex flex-col overflow-hidden rounded-2xl border border-border bg-white transition hover:-translate-y-1"
              >
                <div className="aspect-[2/1] overflow-hidden bg-[#f8f9fc]">
                  {blog.image_url && (
                    <img
                      src={blog.image_url}
                      alt={blog.image_alt || blog.title}
                      width={1024}
                      height={512}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="resource-card-category mb-3 text-sm font-medium">
                    {blog.slug.startsWith("scope-of-") ? "Medical specialties" : "Career guidance"}
                  </span>
                  <h2
                    title={blog.title}
                    className="mb-5 font-display text-xl font-semibold text-navy-deep group-hover:text-[#800020]"
                  >
                    {blog.title}
                  </h2>
                  <div className="resource-card-action mt-auto flex items-center justify-between border-t pt-3 text-sm font-semibold">
                    Read article
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
