import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const server = (await import("../.vercel/output/functions/__server.func/index.mjs")).default;
const origin = "https://www.dmhca.in";
const context = { waitUntil() {} };

test("legacy URLs permanently redirect to the requested destinations", async () => {
  const redirects = [
    ["/paediatrics-courses", "/top-medical-courses/pediatrics"],
    ["/paediatrics-courses/delhi", "/top-medical-courses/pediatrics"],
    ["/paediatrics-courses/mumbai/", "/top-medical-courses/pediatrics"],
    ["/top-medical-courses/paediatrics", "/top-medical-courses/pediatrics"],
    ["/radiology-courses-after-12th-in-india", "/top-medical-courses/radiology"],
    ["/scope-of-radiology", "/blog"],
    ["/fellowship", "/top-medical-courses/fellowships"],
  ];

  for (const [source, destination] of redirects) {
    const response = await server.fetch(new Request(`${origin}${source}`), {}, context);
    assert.equal(response.status, 301, source);
    assert.equal(response.headers.get("location"), `${origin}${destination}`, source);
  }
});

test("redirect destinations serve their own canonical and relevant content", async () => {
  const destinations = [
    ["/top-medical-courses/pediatrics", /Pediatrics programs/i],
    ["/top-medical-courses/radiology", /Radiology programs/i],
    ["/top-medical-courses/fellowships", /Fellowship programs/i],
    ["/blog", /Medical Blogs/i],
  ];

  for (const [path, content] of destinations) {
    const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, content, path);
    const canonicalTags = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi) ?? [];
    assert.equal(canonicalTags.length, 1, path);
    assert.ok(canonicalTags[0].includes(`href="${origin}${path}"`), path);
  }
});

test("public pages have one canonical for their preferred path", async () => {
  for (const [path, canonicalPath] of [
    ["/", "/"],
    ["/about-dmhca", "/about-dmhca"],
    ["/top-medical-courses", "/top-medical-courses"],
    ["/top-medical-courses?post_type=lp_course", "/top-medical-courses"],
    ["/top-medical-courses?cat=cardiology", "/top-medical-courses"],
    ["/top-medical-courses/certificates", "/top-medical-courses/certificates"],
    ["/top-medical-courses/fellowships/pediatrics", "/top-medical-courses/fellowships/pediatrics"],
    ["/courses/fellowship-in-cosmetology-and-aesthetic-medicine", "/courses/fellowship-in-cosmetology-and-aesthetic-medicine"],
    ["/blog", "/blog"],
    ["/blog/scope-of-cardiology", "/blog/scope-of-cardiology"],
    ["/sitemap", "/sitemap"],
  ]) {
    const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const tags = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi) ?? [];
    assert.equal(tags.length, 1, path);
    assert.ok(tags[0].includes(`href="${origin}${canonicalPath}"`), path);
  }
});

test("filtered course listings are noindex without blocking normal listings", async () => {
  for (const path of [
    "/top-medical-courses?cat=cardiology",
    "/top-medical-courses?fmt=Fellowship&q=heart",
    "/top-medical-courses/fellowships?cat=cardiology",
  ]) {
    const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, follow", path);
  }

  for (const path of [
    "/top-medical-courses",
    "/top-medical-courses?utm_source=newsletter",
    "/blog?cat=cardiology",
  ]) {
    const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("x-robots-tag"), null, path);
  }
});

test("legacy unfiltered search URLs still permanently redirect", async () => {
  const response = await server.fetch(
    new Request(`${origin}/top-medical-courses?q=heart`),
    {},
    context,
  );
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), `${origin}/top-medical-courses`);
});

test("robots.txt disallows parameterized course catalogue URLs", () => {
  const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
  assert.match(robots, /^Disallow:\s*\/top-medical-courses\?\s*$/im);
});

test("HTML sitemap omits city-wise course links but retains courses and blogs", async () => {
  const { createJiti } = await import("jiti");
  const { resolve } = await import("node:path");
  const jiti = createJiti(import.meta.url, { alias: { "@": resolve("src") } });
  const { cityWiseCourses } = await jiti.import("../src/data/cityWiseCourses.ts");
  const response = await server.fetch(new Request(`${origin}/sitemap`), {}, context);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.doesNotMatch(html, /List of Medical Courses City Wise/i);
  for (const course of cityWiseCourses) {
    assert.ok(!html.includes(`href="/${course.slug}/"`), course.slug);
    assert.ok(!html.includes(`href="/${course.slug}"`), course.slug);
  }
  assert.match(html, /List Of Medical Courses/);
  assert.match(html, /href="\/courses\//);
  assert.match(html, /href="\/blog\//);
  assert.doesNotMatch(html, /href="\/city-wise-medical-courses\/?"/);
  for (const path of [
    "/",
    "/about-dmhca",
    "/top-medical-courses",
    "/top-medical-courses/fellowships",
    "/top-medical-courses/pg-diplomas",
    "/top-medical-courses/certificates",
    "/events",
    "/contact-us",
    "/privacy-policy",
    "/term-conditions",
    "/disclaimer",
    "/refund-returns-policy",
  ]) {
    assert.ok(html.includes(`href="${path}"`), path);
  }
});
