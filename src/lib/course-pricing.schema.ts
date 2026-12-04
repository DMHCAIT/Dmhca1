import { z } from "zod";

export const CheckoutItemsSchema = z
  .array(
    z.object({
      course: z.string().trim().min(1).max(500),
      qty: z.number().int().min(1).max(1),
    }),
  )
  .min(1)
  .max(75);

export type CheckoutItems = z.input<typeof CheckoutItemsSchema>;

export const CourseQuoteSchema = z.object({ course: z.string().trim().min(1).max(500) });
export const CoursePageSchema = z.object({ slug: z.string().trim().min(1).max(500) });
export const CheckoutQuoteSchema = z.object({ items: CheckoutItemsSchema });
