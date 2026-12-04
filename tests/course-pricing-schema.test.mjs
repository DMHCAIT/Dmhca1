import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CheckoutItemsSchema,
  CheckoutQuoteSchema,
  CoursePageSchema,
  CourseQuoteSchema,
} from "../src/lib/course-pricing.schema.ts";

test("course and checkout inputs are trimmed and validated", () => {
  assert.deepEqual(CoursePageSchema.parse({ slug: "  example  " }), { slug: "example" });
  assert.deepEqual(CourseQuoteSchema.parse({ course: "  example  " }), { course: "example" });
  assert.deepEqual(CheckoutQuoteSchema.parse({ items: [{ course: "  example ", qty: 1 }] }), {
    items: [{ course: "example", qty: 1 }],
  });
  for (const input of [{ slug: "" }, { slug: " ".repeat(2) }, { slug: "a".repeat(501) }, null]) {
    assert.equal(CoursePageSchema.safeParse(input).success, false);
  }
});

test("checkout validation still rejects invalid quantities and basket sizes", () => {
  for (const items of [
    [],
    [{ course: "", qty: 1 }],
    [{ course: "example", qty: 0 }],
    [{ course: "example", qty: 2 }],
    [{ course: "example", qty: 1.5 }],
    Array.from({ length: 76 }, () => ({ course: "example", qty: 1 })),
  ]) {
    assert.equal(CheckoutItemsSchema.safeParse(items).success, false);
    assert.equal(CheckoutQuoteSchema.safeParse({ items }).success, false);
  }
  assert.equal(CheckoutQuoteSchema.safeParse(null).success, false);
});
