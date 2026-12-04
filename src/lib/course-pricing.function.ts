import { createServerFn } from "@tanstack/react-start";
import type { CheckoutItems } from "./course-pricing.schema";

export const getPricingRegion = createServerFn({ method: "GET" }).handler(async () => {
  const { getVisitorPricing } = await import("./course-pricing.server");
  return getVisitorPricing();
});

export const getCourseQuote = createServerFn({ method: "POST" })
  .validator(async (input: { course: string }) => {
    const { CourseQuoteSchema } = await import("./course-pricing.schema");
    return CourseQuoteSchema.parse(input);
  })
  .handler(async ({ data }) => {
    const { loadCourseQuote } = await import("./course-pricing.server");
    return loadCourseQuote(data.course);
  });

export const getCoursePage = createServerFn({ method: "GET" })
  .validator(async (input: { slug: string }) => {
    const { CoursePageSchema } = await import("./course-pricing.schema");
    return CoursePageSchema.parse(input);
  })
  .handler(async ({ data }) => {
    const { loadCoursePage } = await import("./course-pricing.server");
    return loadCoursePage(data.slug);
  });

export const getCheckoutQuote = createServerFn({ method: "POST" })
  .validator(async (input: { items: CheckoutItems }) => {
    const { CheckoutQuoteSchema } = await import("./course-pricing.schema");
    return CheckoutQuoteSchema.parse(input);
  })
  .handler(async ({ data }) => {
    const { loadCheckoutQuote } = await import("./course-pricing.server");
    return loadCheckoutQuote(data.items);
  });
