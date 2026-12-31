import { createClient } from "@supabase/supabase-js";
import { load } from "cheerio";
import { setResponseHeader } from "@tanstack/react-start/server";
import legacyBlogs from "../data/legacy-blogs.json";
import { clinicalCardiologyBlog } from "../data/clinical-cardiology-blog";
import { cpdVsCmeBlog } from "../data/cpd-vs-cme-blog";
import { criticalCareFellowshipBlog } from "../data/critical-care-fellowship-blog";
import { coursesAfterMbbsBlog } from "../data/courses-after-mbbs-blog";
import { fellowshipVsPgDiplomaBlog } from "../data/fellowship-vs-pg-diploma-blog";
import { sanitizeBlogContent } from "./blog-sanitize";
import { replaceLegacyBlogImage } from "./blog-image.server";
import { blogArticleImage, isValidBlogImageUrl, sortBlogsForListing } from "./blogs";
import type { Blog, BlogSummary } from "./blogs";

const legacy: Blog[] = legacyBlogs.map((blog) => ({ ...blog, layout: "legacy" }));
const legacySlugs = new Set(legacy.map((blog) => blog.slug));
const bundledBlogs: Blog[] = [
  criticalCareFellowshipBlog,
  cpdVsCmeBlog,
  clinicalCardiologyBlog,
  fellowshipVsPgDiplomaBlog,
  coursesAfterMbbsBlog,
  ...legacy.filter((blog) => blog.slug !== coursesAfterMbbsBlog.slug),
];

function client() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Blog database is not configured.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function addCriticalCareProgrammeLinks(content: string): string {
  const document = load(content, null, false);
  const paragraph = document("p")
    .toArray()
    .find((element) =>
      document(element).text().trim().startsWith("DMHCA offers a 12-month Fellowship"),
    );
  if (paragraph && !document(paragraph).find('a[href="https://www.dmhca.in/"]').length) {
    const html = document(paragraph).html() ?? "";
    document(paragraph).html(
      html.replace(/^DMHCA(?=\s)/, '<a href="https://www.dmhca.in/">DMHCA</a>'),
    );
  }

  const programmes = [
    {
      title: "Fellowship in Critical Care",
      href: "https://www.dmhca.in/courses/fellowship-in-critical-care",
    },
    {
      title: "PG Diploma in Critical Care",
      href: "https://www.dmhca.in/courses/pg-diploma-in-critical-care",
    },
  ];

  for (const programme of programmes) {
    const heading = document("strong")
      .toArray()
      .find((element) => document(element).text().trim() === `${programme.title}:`);
    if (!heading || document(heading).find("a").length) continue;
    document(heading).html(
      `<a href="${programme.href}">${programme.title}</a>:`,
    );
  }

  return document.html();
}

export async function listBlogs(): Promise<{ blogs: BlogSummary[]; unavailable: boolean }> {
  setResponseHeader("Cache-Control", "no-store");
  const { data, error } = await client()
    .from("blog_posts")
    .select("slug,title,seo_title,description,image_url,image_alt,publish_at")
    .order("publish_at", { ascending: false });
  const summaries = new Map<string, BlogSummary>(
    bundledBlogs.map(
      ({
        content: _content,
        display_content: _display_content,
        article_image_url: _article_image_url,
        layout: _layout,
        unavailable: _unavailable,
        original: _original,
        ...summary
      }) => [summary.slug, summary],
    ),
  );
  if (error) {
    console.error("Could not load published blogs:", error);
    return {
      blogs: sortBlogsForListing(Array.from(summaries.values()), legacySlugs),
      unavailable: true,
    };
  }
  for (const blog of data) {
    if (!isValidBlogImageUrl(blog.image_url)) throw new Error("A blog has an invalid image URL.");
    summaries.set(blog.slug, blog);
  }
  return {
    blogs: sortBlogsForListing(Array.from(summaries.values()), legacySlugs),
    unavailable: false,
  };
}

export async function loadBlog(slug: string): Promise<Blog | null> {
  setResponseHeader("Cache-Control", "no-store");
  const { data, error } = await client()
    .from("blog_posts")
    .select(
      "slug,title,seo_title,description,meta_description,image_url,image_alt,article_image_url,content,layout,publish_at",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("Could not load blog:", error);
    const original = bundledBlogs.find((entry) => entry.slug === slug);
    if (!original) throw new Error("Unable to load this blog. Please try again later.");
    return {
      ...original,
      content: sanitizeBlogContent(original.content),
      unavailable: true,
      original: true,
    };
  }
  const blog: Blog | undefined = data ?? bundledBlogs.find((entry) => entry.slug === slug);
  if (!blog) return null;
  if (!isValidBlogImageUrl(blog.image_url)) throw new Error("This blog has an invalid image URL.");
  if (!isValidBlogImageUrl(blog.article_image_url ?? "")) {
    throw new Error("This blog has an invalid article image URL.");
  }
  const sanitizedContent = sanitizeBlogContent(blog.content);
  const content =
    slug === criticalCareFellowshipBlog.slug
      ? addCriticalCareProgrammeLinks(sanitizedContent)
      : sanitizedContent;
  const override =
    blog.layout === "legacy" && blog.article_image_url != null
      ? blogArticleImage(blog.image_url, blog.article_image_url)
      : "";
  if (blog.layout === "legacy" && blog.article_image_url === "" && !override) {
    throw new Error("This blog needs a listing image to use as its article image.");
  }
  return {
    ...blog,
    content,
    ...(override ? { display_content: replaceLegacyBlogImage(content, override) } : {}),
    original: !data,
  };
}
