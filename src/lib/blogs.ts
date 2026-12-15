export type Blog = {
  slug: string;
  title: string;
  seo_title: string;
  description: string;
  meta_description?: string | null;
  image_url: string;
  image_alt?: string | null;
  publish_at?: string;
  article_image_url?: string | null;
  content: string;
  display_content?: string;
  layout: "standard" | "legacy" | "guide";
  unavailable?: boolean;
  original?: boolean;
};

export type BlogSummary = Omit<
  Blog,
  "content" | "display_content" | "article_image_url" | "layout" | "unavailable" | "original"
>;

export const blogSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function sortBlogsByPublication<T extends Pick<BlogSummary, "publish_at">>(blogs: T[]): T[] {
  const timestamp = (blog: T) => {
    const date = blog.publish_at ? Date.parse(blog.publish_at) : NaN;
    return Number.isNaN(date) ? Number.NEGATIVE_INFINITY : date;
  };
  return [...blogs].sort((a, b) => {
    const first = timestamp(a);
    const second = timestamp(b);
    return first === second ? 0 : first > second ? -1 : 1;
  });
}

export function sortBlogsForListing<T extends Pick<BlogSummary, "slug" | "publish_at">>(
  blogs: T[],
  legacySlugs: ReadonlySet<string>,
): T[] {
  const featured = [
    "difference-between-fellowship-pg-diploma-for-doctors-india",
    "courses-after-mbbs-in-india",
    "ayush-hybrid-programs",
  ];
  // New CMS posts precede the featured articles; legacy posts follow them.
  const rank = (slug: string) => {
    const index = featured.indexOf(slug);
    if (index !== -1) return index + 1;
    return legacySlugs.has(slug) ? featured.length + 1 : 0;
  };
  return sortBlogsByPublication(blogs).sort((a, b) => rank(a.slug) - rank(b.slug));
}

export function blogMetaDescription(blog: Pick<Blog, "description" | "meta_description">): string {
  return blog.meta_description?.trim() ? blog.meta_description : blog.description;
}

export function blogArticleImage(imageUrl: string, articleImageUrl?: string | null): string {
  return articleImageUrl || imageUrl;
}

export function isValidBlogImageUrl(value: string): boolean {
  if (!value) return true;
  if (
    Array.from(value).some(
      (character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    )
  )
    return false;
  if (/^\/(?![/\\])/.test(value) && !value.includes("\\")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
