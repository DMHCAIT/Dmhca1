import { load } from "cheerio";

export function replaceLegacyBlogImage(content: string, imageUrl: string): string {
  const $ = load(content, null, false);
  const image = $("img").first();
  if (!image.length) throw new Error("The blog article has no image to replace.");
  image.attr("src", imageUrl);
  image.closest("picture").find("source").attr("srcset", imageUrl);
  return $.html();
}
