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
    ["/courses-after-mbbs-in-india", "/blog/courses-after-mbbs-in-india"],
    ["/courses-after-mbbs-in-india/", "/blog/courses-after-mbbs-in-india"],
    ["/landing/pg-diploma-cosmetology-aesthetic-medicine-thank-you", "/landing/thank-you"],
    ["/landing/pg-diploma-cosmetology-aesthetic-medicine-thank-you/", "/landing/thank-you"],
    ["/admission-form", "/application-form"],
    ["/events/using-laptop-and-pc-working-at-home", "/events/cardiology-conclave"],
    [
      "/events/business-people-working-together-conference",
      "/events/management-of-high-risk-pregnancies",
    ],
    [
      "/events/young-tutor-home-teaching-online-courses",
      "/events/trauma-fracture-management",
    ],
    [
      "/events/startup-business-team-meeting-modern",
      "/events/musculoskeletal-ultrasound-applications-techniques",
    ],
  ];

  for (const [source, destination] of redirects) {
    const response = await server.fetch(new Request(`${origin}${source}`), {}, context);
    assert.equal(response.status, 301, source);
    assert.equal(response.headers.get("location"), `${origin}${destination}`, source);
  }
});

test("the shorter landing thank-you URL serves the confirmation page", async () => {
  const response = await server.fetch(new Request(`${origin}/landing/thank-you`), {}, context);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Thank You for Your Enquiry!/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.match(html, /href="https:\/\/www\.dmhca\.in\/landing\/thank-you"/);
});

test("the retained MBBS blog serves the updated content and matching FAQ schema", async () => {
  const { load } = await import("cheerio");
  const path = "/blog/courses-after-mbbs-in-india";
  const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
  assert.equal(response.status, 200);
  const $ = load(await response.text());
  assert.equal($('link[rel="canonical"]').length, 1);
  assert.equal($('link[rel="canonical"]').attr("href"), `${origin}${path}`);
  assert.equal($('meta[property="og:url"]').attr("content"), `${origin}${path}`);
  assert.match($("h1").text(), /Best Courses After MBBS in India: Career and Higher Study Options/);
  assert.equal($("#dnb-courses-after-mbbs").length, 1);
  const picture = $(".mbbs-guide-image picture");
  assert.equal(picture.find("source").attr("media"), "(max-width: 639px)");
  assert.equal(
    picture.find("source").attr("srcset"),
    "/blog-images/best-courses-after-mbbs-india-mobile.webp",
  );
  assert.equal(
    picture.find("img").attr("src"),
    "/blog-images/best-courses-after-mbbs-india.webp",
  );

  const schemas = $('script[type="application/ld+json"]')
    .map((_, element) => JSON.parse($(element).html()))
    .get();
  const faq = schemas.find((schema) => schema["@type"] === "FAQPage");
  assert.ok(faq);
  assert.equal(faq.url, `${origin}${path}`);
  assert.equal(faq["@id"], `${origin}${path}#faq`);
  const headings = $("#frequently-asked-questions").siblings("h3");
  assert.equal(faq.mainEntity.length, headings.length);
  faq.mainEntity.forEach((question, index) => {
    const heading = headings.eq(index);
    assert.equal(heading.text().replace(/^\d+\.\s*/, ""), question.name);
    assert.equal(heading.next("p").text(), question.acceptedAnswer.text);
  });
});

test("sitemaps and blog listing link to the retained MBBS blog only", async () => {
  const { load } = await import("cheerio");
  const oldPath = "/courses-after-mbbs-in-india";
  const retainedPath = `/blog${oldPath}`;
  const xml = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.equal(locations.filter((url) => url === `${origin}${retainedPath}`).length, 1);
  assert.ok(!locations.some((url) => url.replace(/\/$/, "") === `${origin}${oldPath}`));

  for (const page of ["/blog", "/sitemap"]) {
    const response = await server.fetch(new Request(`${origin}${page}`), {}, context);
    assert.equal(response.status, 200, page);
    const html = await response.text();
    assert.ok(html.includes(`href="${retainedPath}"`), page);
    assert.doesNotMatch(html, /href="\/courses-after-mbbs-in-india\/?"/);
    if (page === "/blog") {
      const $ = load(html);
      assert.equal(
        $(`a[href="${retainedPath}"] img`).attr("src"),
        "/blog-images/best-courses-after-mbbs-india-mobile.webp",
      );
    }
  }
});

test("redirect destinations serve their own canonical and relevant content", async () => {
  const destinations = [
    ["/top-medical-courses/pediatrics", /Pediatrics programs/i],
    ["/top-medical-courses/radiology", /Radiology programs/i],
    ["/top-medical-courses/fellowships", /Fellowship Programmes/i],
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

test("filter query URLs redirect to clean path-based routes", async () => {
  for (const [path, target] of [
    ["/?cat=", "/"],
    ["/top-medical-courses?cat=cardiology", "/top-medical-courses/cardiology"],
    ["/top-medical-courses?fmt=Fellowship&q=heart", "/top-medical-courses/fellowships"],
    [
      "/top-medical-courses/fellowships?cat=cardiology",
      "/top-medical-courses/fellowships/cardiology",
    ],
    ["/blog?cat=cardiology", "/blog"],
  ]) {
    const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
    assert.equal(response.status, 301, path);
    assert.equal(response.headers.get("location"), `${origin}${target}`, path);
  }

  for (const path of [
    "/top-medical-courses",
    "/top-medical-courses?utm_source=newsletter",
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

test("past events remain accessible without registration controls", async () => {
  const path = "/events/cardiology-conclave";
  const response = await server.fetch(new Request(`${origin}${path}`), {}, context);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Past Event/);
  assert.match(html, /This event has concluded/);
  assert.doesNotMatch(html, /Register and Pay Online/);
  assert.doesNotMatch(html, /Reserve your seat/);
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
