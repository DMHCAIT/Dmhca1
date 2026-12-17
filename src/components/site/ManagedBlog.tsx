import { notFound, useLoaderData } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { getBlog } from "@/lib/blogs.function";
import { blogArticleImage, blogMetaDescription, blogSlugPattern } from "@/lib/blogs";
import type { Blog } from "@/lib/blogs";
import { useBlogRefresh } from "@/hooks/useBlogRefresh";
import { ArrowLeft } from "lucide-react";

export function handleSectionNavigation(event: MouseEvent<HTMLElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  )
    return;

  const link = event.target.closest('nav[aria-label="Table of contents"] a[href^="#"]');
  const href = link?.getAttribute("href");
  if (!href || href === "#") return;
  const heading = document.getElementById(href.slice(1));
  if (!heading || !event.currentTarget.contains(heading)) return;

  event.preventDefault();
  heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
}

export async function loadManagedBlog(slug: string): Promise<Blog> {
  if (!blogSlugPattern.test(slug) || slug.length > 120) throw notFound();
  const blog = await getBlog({ data: { slug } });
  if (!blog) throw notFound();
  return blog;
}

export function blogHead(blog: Blog | undefined) {
  const image = blog ? blogArticleImage(blog.image_url, blog.article_image_url) : "";
  const description = blog ? blogMetaDescription(blog) : "";
  return {
    meta: [
      { title: blog?.seo_title ?? "Blog — DMHCA" },
      { name: "description", content: description },
      { property: "og:title", content: blog?.seo_title ?? "Blog — DMHCA" },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      ...(blog ? [{ property: "og:url", content: `https://www.dmhca.in/blog/${blog.slug}` }] : []),
      ...(image
        ? [{ property: "og:image", content: new URL(image, "https://www.dmhca.in").href }]
        : []),
    ],
  };
}

export function GuideBlog({ blog }: { blog: Blog }) {
  const image = blogArticleImage(blog.image_url, blog.article_image_url);
  const titleBreak =
    blog.slug === "clinical-cardiology-fellowship-vs-dm-cardiology" ? blog.title.indexOf(": ") : -1;
  return (
    <div
      className={`home-page resource-page resource-article mbbs-guide min-h-screen${blog.slug === "difference-between-fellowship-pg-diploma-for-doctors-india" ? " fellowship-comparison" : ""}`}
    >
      <section className="resource-hero relative overflow-hidden">
        <div className="relative container-x">
          <a className="mbbs-guide-back" href="/blog">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Blogs
          </a>
          <div className="mbbs-guide-hero-content">
            <h1 className={titleBreak >= 0 ? "cardiology-comparison-title" : undefined}>
              {titleBreak >= 0 ? (
                <>
                  {blog.title.slice(0, titleBreak + 2)}
                  <br />
                  {blog.title.slice(titleBreak + 2)}
                </>
              ) : (
                blog.title
              )}
            </h1>
          </div>
        </div>
      </section>
      {image && (
        <section className="mbbs-guide-image">
          <div className="container-x">
            <img src={image} alt={blog.image_alt || blog.title} width={1024} height={342} />
          </div>
        </section>
      )}
      <section className="mbbs-guide-article">
        <div className="container-x">
          <article
            onClick={handleSectionNavigation}
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />
        </div>
      </section>
    </div>
  );
}

export function ManagedBlog() {
  useBlogRefresh();
  const blog = useLoaderData({ strict: false }) as Blog;
  if (blog.layout === "guide") return <GuideBlog blog={blog} />;
  if (blog.layout === "standard") {
    const image = blogArticleImage(blog.image_url, blog.article_image_url);
    return (
      <div className="home-page resource-page resource-article resource-standard-article min-h-screen">
        <section className="resource-hero">
          <div className="container-x py-10">
            <a href="/blog" className="mbbs-guide-back">
              <ArrowLeft size={16} aria-hidden="true" /> Back to Blogs
            </a>
            <h1 className="mt-4 font-display text-3xl font-bold text-white">{blog.title}</h1>
            {blog.description && <p className="mt-3 text-white">{blog.description}</p>}
          </div>
        </section>
        {image && (
          <div className="resource-standard-image container-x py-8">
            <img
              src={image}
              alt={blog.image_alt || blog.title}
              className="mx-auto w-full max-w-4xl rounded-xl"
            />
          </div>
        )}
        <article
          className="container-x max-w-4xl py-10 prose prose-lg prose-slate"
          onClick={handleSectionNavigation}
          dangerouslySetInnerHTML={{ __html: blog.display_content ?? blog.content }}
        />
      </div>
    );
  }
  return (
    <>
      {blog.unavailable && (
        <p role="alert" className="p-3 text-center text-red-700">
          The latest version of this article is temporarily unavailable.
        </p>
      )}
      <div
        className={`home-page resource-page resource-article min-h-screen ${blog.slug === "courses-after-mbbs-in-india" ? "mbbs-guide" : ""}`}
        onClick={handleSectionNavigation}
        dangerouslySetInnerHTML={{ __html: blog.display_content ?? blog.content }}
      />
    </>
  );
}
