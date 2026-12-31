import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { load } from "cheerio";
import { sanitizeBlogContent } from "../src/lib/blog-sanitize.ts";
import {
  blogArticleImage,
  blogMetaDescription,
  isValidBlogImageUrl,
  sortBlogsByPublication,
  sortBlogsForListing,
} from "../src/lib/blogs.ts";
import { isValidBlogLink } from "../src/lib/blog-editor.ts";
import { replaceLegacyBlogImage } from "../src/lib/blog-image.server.ts";
import { blogsList } from "../src/data/blogs.ts";

test("blog meta description is separate from the summary and falls back when cleared", () => {
  const blog = { description: "Visible summary", meta_description: "Custom search description" };
  assert.equal(blogMetaDescription(blog), "Custom search description");
  assert.equal(blog.description, "Visible summary");
  assert.equal(blogMetaDescription({ ...blog, meta_description: "" }), "Visible summary");
  assert.equal(blogMetaDescription({ description: "Original summary" }), "Original summary");
});

test("blog listing sorts by publication date and keeps undated legacy posts last", () => {
  const blogs = [
    { slug: "old-legacy" },
    { slug: "old", publish_at: "2024-01-01T00:00:00Z" },
    { slug: "new", publish_at: "2026-03-01T00:00:00Z" },
    { slug: "invalid", publish_at: "invalid" },
    { slug: "middle", publish_at: "2025-01-01T00:00:00Z" },
  ];
  assert.deepEqual(
    sortBlogsByPublication(blogs).map((blog) => blog.slug),
    ["new", "middle", "old", "old-legacy", "invalid"],
  );
  assert.equal(blogs[0].slug, "old-legacy");
});

test("new blogs appear first while the three selected blogs retain their order", () => {
  const blogs = [
    { slug: "new", publish_at: "2020-01-01T00:00:00Z" },
    { slug: "newer", publish_at: "2031-01-01T00:00:00Z" },
    { slug: "ayush-hybrid-programs", publish_at: "2026-01-01T00:00:00Z" },
    { slug: "courses-after-mbbs-in-india" },
    { slug: "old", publish_at: "2024-01-01T00:00:00Z" },
    { slug: "difference-between-fellowship-pg-diploma-for-doctors-india" },
  ];
  const legacySlugs = new Set(["old", "ayush-hybrid-programs", "courses-after-mbbs-in-india"]);
  assert.deepEqual(
    sortBlogsForListing(blogs, legacySlugs).map((blog) => blog.slug),
    [
      "newer",
      "new",
      "difference-between-fellowship-pg-diploma-for-doctors-india",
      "courses-after-mbbs-in-india",
      "ayush-hybrid-programs",
      "old",
    ],
  );
  assert.deepEqual(
    sortBlogsForListing([blogs[0], blogs[2]], legacySlugs).map((blog) => blog.slug),
    ["new", "ayush-hybrid-programs"],
  );
});

test("blog HTML removes executable markup and unsafe URLs while keeping formatting", () => {
  const result = sanitizeBlogContent(
    '<h2 id="intro">Hello</h2><script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">bad</a><a href="https://example.com" target="_blank">good</a><svg onload="alert(1)"></svg>',
  );
  assert.match(result, /<h2 id="intro">Hello<\/h2>/);
  assert.match(result, /href="https:\/\/example.com"/);
  assert.match(result, /rel="noopener noreferrer"/);
  assert.doesNotMatch(result, /script|onerror|onload|javascript:|<svg/i);
});

test("blog cover image URLs allow only local paths and HTTPS", () => {
  for (const value of ["", "/blog-images/test.webp", "https://example.com/a.webp"]) {
    assert.equal(isValidBlogImageUrl(value), true, value);
  }
  for (const value of [
    "//evil.test/x",
    "/\\evil.test",
    "/\n/evil.test",
    "javascript:alert(1)",
    "http://example.com/a",
  ]) {
    assert.equal(isValidBlogImageUrl(value), false, value);
  }
});

test("article image falls back to the listing image unless a separate image is supplied", () => {
  assert.equal(blogArticleImage("/listing.webp"), "/listing.webp");
  assert.equal(blogArticleImage("/listing.webp", null), "/listing.webp");
  assert.equal(blogArticleImage("/listing.webp", ""), "/listing.webp");
  assert.equal(blogArticleImage("/listing.webp", "/article.webp"), "/article.webp");
});

test("replacing a legacy image updates desktop and mobile without changing other images", () => {
  const content =
    '<section class="layout"><picture><source media="(max-width: 639px)" srcset="/mobile.webp"><img src="/desktop.webp" alt="Cover"></picture><img src="/other.webp" alt="Other"></section>';
  const result = load(replaceLegacyBlogImage(content, "/new.webp"));
  assert.equal(result("section").attr("class"), "layout");
  assert.equal(result("picture source").attr("srcset"), "/new.webp");
  assert.equal(result("picture img").attr("src"), "/new.webp");
  assert.equal(result("picture img").attr("alt"), "Cover");
  assert.equal(result("section > img").attr("src"), "/other.webp");
  assert.throws(() => replaceLegacyBlogImage("<p>Text only</p>", "/new.webp"), /no image/);
});

test("edited blog links accept safe destinations and reject unsafe URLs", () => {
  for (const value of [
    "/blog",
    "#faq",
    "https://example.com",
    "mailto:info@example.com",
    "tel:+123",
  ]) {
    assert.equal(isValidBlogLink(value), true, value);
  }
  for (const value of ["", "//evil.test", "/\\evil.test", "/\n/evil.test", "javascript:alert(1)"]) {
    assert.equal(isValidBlogLink(value), false, value);
  }
});

test("all existing blogs have migrated content and retain their readable text", async () => {
  const blogs = JSON.parse(
    await readFile(new URL("../src/data/legacy-blogs.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(
    blogs.map((blog) => blog.slug),
    blogsList.map((blog) => blog.slug),
  );
  for (const blog of blogs) {
    const text = (html) => load(html).root().text().replace(/\s+/g, " ").trim();
    assert.equal(text(sanitizeBlogContent(blog.content)), text(blog.content), blog.slug);
  }
});

test("the new guide template retains the reference article structure without its content", async () => {
  const template = await readFile(
    new URL("../src/content/blog-guide-template.html", import.meta.url),
    "utf8",
  );
  const document = load(sanitizeBlogContent(template));
  assert.equal(document(".blog-copy > .guide-intro > p").length, 1);
  assert.equal(document(".blog-copy > .guide-section > h2[id]").length, 1);
  assert.equal(document(".blog-copy > .guide-section > p").length, 1);
  assert.doesNotMatch(document.root().text(), /MBBS|medical graduates/i);
});

test("cardiology guide retains its comparison table, contents links and course links", async () => {
  const content = await readFile(
    new URL("../src/content/clinical-cardiology-fellowship-vs-dm-cardiology.html", import.meta.url),
    "utf8",
  );
  const document = load(sanitizeBlogContent(content));
  const links = document('nav[aria-label="Table of contents"] a');
  assert.equal(links.length, 11);
  links.each((_, link) => {
    const id = document(link).attr("href").slice(1);
    assert.equal(document(`[id="${id}"]`).length, 1, id);
  });
  assert.equal(document("table tbody tr").length, 11);
  assert.equal(
    document('a[href="https://www.dmhca.in/top-medical-courses/fellowships/cardiology"]').text(),
    "clinical cardiology fellowship",
  );
  assert.equal(
    document('a[href="https://www.dmhca.in/courses/fellowship-in-clinical-cardiology"]').text(),
    "Fellowship in Clinical Cardiology at DMHCA",
  );
  assert.match(document.root().text(), /₹10 lakh and ₹25\+ lakh per year/);
});

test("CPD vs CME guide retains the PDF structure and publishing metadata", async () => {
  const content = await readFile(
    new URL("../src/content/cpd-vs-cme-difference-credits-doctors-india.html", import.meta.url),
    "utf8",
  );
  const document = load(sanitizeBlogContent(content));
  const links = document('nav[aria-label="Table of contents"] a');
  assert.equal(links.length, 10);
  links.each((_, link) => {
    const id = document(link).attr("href").slice(1);
    assert.equal(document(`[id="${id}"]`).length, 1, id);
  });
  assert.equal(document("#introduction").parent().hasClass("guide-intro"), true);
  assert.equal(document("#introduction").text(), "Introduction");
  assert.equal(document("table tbody tr").length, 5);
  assert.equal(document("#continue-professional-development")[0].tagName, "h3");
  assert.equal(document("#explore-medical-learning-with-dmhca")[0].tagName, "h3");
  assert.equal(document("#conclusion")[0].tagName, "h3");
  assert.match(document.root().text(), /at least 30 hours of CME participation every five years/);
});

test("critical care fellowship guide retains the PDF content and structure", async () => {
  const content = await readFile(
    new URL("../src/content/critical-care-fellowship-in-india.html", import.meta.url),
    "utf8",
  );
  const document = load(sanitizeBlogContent(content));
  const links = document('nav[aria-label="Table of contents"] a');
  assert.equal(links.length, 9);
  links.each((_, link) => {
    const id = document(link).attr("href").slice(1);
    assert.equal(document(`[id="${id}"]`).length, 1, id);
  });
  assert.equal(document("table tbody tr").length, 3);
  assert.equal(document(".guide-section h4").length, 5);
  assert.equal(document("#conclusion")[0].tagName, "h3");
  assert.equal(document("#frequently-asked-questions").next("h3").length, 1);
  assert.equal(
    document('a[href="https://www.dmhca.in/courses/fellowship-in-critical-care"]').text(),
    "Fellowship in Critical Care",
  );
  assert.equal(
    document('a[href="https://www.dmhca.in/courses/pg-diploma-in-critical-care"]').text(),
    "PG Diploma in Critical Care",
  );
  assert.equal(document('a[href="https://www.dmhca.in/"]').text(), "DMHCA");
  assert.match(document.root().text(), /11 months of online learning followed by one month/);
  assert.match(document.root().text(), /does not necessarily confer specialist status/);
});

test("fellowship article preserves its heading hierarchy, TOC and external link attributes", async () => {
  const content = await readFile(
    new URL("../src/content/fellowship-vs-pg-diploma-india.html", import.meta.url),
    "utf8",
  );
  const document = load(sanitizeBlogContent(content));
  const headings = document(".guide-intro > h2, .guide-section > h2, .guide-section > h3")
    .toArray()
    .map((heading) => [heading.tagName, document(heading).text()]);
  assert.deepEqual(
    headings.map(([tag]) => tag),
    ["h2", "h2", "h2", "h2", "h2", "h3", "h2", "h3", "h3", "h3", "h3", "h3", "h3"],
  );
  const toc = document('nav[aria-label="Table of contents"] a');
  assert.deepEqual(
    toc.toArray().map((link) => document(link).text()),
    [
      "Fellowship vs PG diploma",
      "Which Is Better ?",
      "Is a Fellowship or PG Diploma Equal to MD, MS or DNB?",
      "How to check a course before you enrol",
      "Next step",
      "Frequently asked questions",
    ],
  );
  for (const link of toc.toArray()) {
    const id = document(link).attr("href")?.slice(1);
    assert.ok(id && document(`#${id}`).length === 1);
  }
  for (const link of document('.blog-copy a[href^="https://"]').toArray()) {
    const href = document(link).attr("href");
    if (!new URL(href).hostname.endsWith("dmhca.in")) {
      assert.ok(document(link).attr("rel")?.split(/\s+/).includes("nofollow"), href);
    }
  }
  assert.equal(document("#how-to-check-a-course-before-you-enrol + ol > li").length, 6);
});
