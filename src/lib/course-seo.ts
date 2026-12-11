import type { Course } from "../data/courses";

export function courseSearchMetadata(
  course: Pick<Partial<Course>, "title" | "overview" | "seoTitle" | "seoDescription">,
) {
  const title = course.seoTitle?.trim() ? course.seoTitle : undefined;
  const description = course.seoDescription?.trim() ? course.seoDescription : undefined;
  return {
    title: title ?? `${course.title} — DMHCA`,
    description: description ?? course.overview?.slice(0, 160) ?? "",
    socialTitle: title ?? course.title,
    socialDescription: description ?? course.overview?.slice(0, 200) ?? "",
    twitterDescription: description ?? course.overview?.slice(0, 160) ?? "",
  };
}
