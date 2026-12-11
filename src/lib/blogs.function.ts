import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getBlogs = createServerFn({ method: "GET" }).handler(async () => {
  const { listBlogs } = await import("./blogs.server");
  return listBlogs();
});

export const getBlog = createServerFn({ method: "GET" })
  .validator(
    z.object({
      slug: z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .max(120),
    }),
  )
  .handler(async ({ data }) => {
    const { loadBlog } = await import("./blogs.server");
    return loadBlog(data.slug);
  });
