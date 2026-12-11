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
