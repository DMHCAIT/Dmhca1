import { test } from "node:test";
import assert from "node:assert/strict";
import { courseSearchMetadata } from "../src/lib/course-seo.ts";

test("course metadata uses custom values without truncation", () => {
  const description = "A".repeat(220);
  assert.deepEqual(
    courseSearchMetadata({
      title: "Course",
      overview: "Visible overview",
      seoTitle: "Custom title",
      seoDescription: description,
    }),
    {
      title: "Custom title",
      description,
      socialTitle: "Custom title",
      socialDescription: description,
      twitterDescription: description,
    },
  );
});

test("missing and cleared course metadata retain the previous defaults", () => {
  const overview = "B".repeat(230);
  assert.deepEqual(
    courseSearchMetadata({ title: "Course", overview, seoTitle: " ", seoDescription: "" }),
    {
      title: "Course — DMHCA",
      description: overview.slice(0, 160),
      socialTitle: "Course",
      socialDescription: overview.slice(0, 200),
      twitterDescription: overview.slice(0, 160),
    },
  );
});
