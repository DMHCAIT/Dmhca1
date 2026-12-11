import { after, beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";

let country = "IN";
let databaseError = false;
let databaseReads = 0;
const headers = new Map();
const records = [
  {
    slug: "course-a",
    title: "Course A",
    price: 10000,
    testimonials: '{"title":"Course A","overview":"Course overview","priceUSD":199.99}',
    image_url: "/a.webp",
  },
  {
    slug: "course-b",
    title: "Course B",
    price: 5000,
    testimonials: { priceUSD: 100, image: "/b.webp" },
  },
  { slug: "course-without-usd", title: "No USD", price: 20000, testimonials: "{}" },
];
const originalOverride = process.env.PRICING_TEST_COUNTRY;
const originalMode = process.env.NODE_ENV;
delete process.env.PRICING_TEST_COUNTRY;
after(() => {
  if (originalOverride === undefined) delete process.env.PRICING_TEST_COUNTRY;
  else process.env.PRICING_TEST_COUNTRY = originalOverride;
  if (originalMode === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalMode;
});

mock.module("@tanstack/react-start/server", {
  namedExports: {
    getRequestHeader: (name) => {
      assert.equal(name, "x-vercel-ip-country");
      return country;
    },
    setResponseHeader: (name, value) => headers.set(name, value),
  },
});
mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      from: (table) => {
        assert.equal(table, "courses");
        return {
          select: () => ({
            ilike: (field, identifier) => ({
              maybeSingle: async () => {
                databaseReads++;
                return {
                  data:
                    records.find(
                      (record) => record[field]?.toLowerCase() === identifier.toLowerCase(),
                    ) || null,
                  error: databaseError ? { message: "database unavailable" } : null,
                };
              },
            }),
            eq: (field, identifier) => ({
              maybeSingle: async () => ({
                data: records.find((record) => record[field] === identifier) || null,
                error: databaseError ? { message: "database unavailable" } : null,
              }),
            }),
          }),
        };
      },
    }),
  },
});

const { getVisitorPricing, loadCourseQuote, loadCheckoutQuote, loadCoursePage } =
  await import("../src/lib/course-pricing.server.ts");

beforeEach(() => {
  if (originalMode === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalMode;
  delete process.env.PRICING_TEST_COUNTRY;
  country = "IN";
  databaseError = false;
  databaseReads = 0;
  headers.clear();
});

test("course content and INR/USD prices are ready together after one database read", async () => {
  for (const [location, currency, subtotal] of [
    ["IN", "INR", 10000],
    ["US", "USD", 199.99],
    ["PH", "USD", 199.99],
  ]) {
    country = location;
    databaseReads = 0;
    const page = await loadCoursePage("COURSE-A");
    assert.equal(databaseReads, 1);
    assert.equal(page.course.title, "Course A");
    assert.equal(page.course.slug, "course-a");
    assert.equal(page.course.overview, "Course overview");
    assert.equal(page.quote.currency, currency);
    assert.equal(page.quote.subtotal, subtotal);
    assert.equal(page.pricingError, null);
    assert.equal(headers.get("Cache-Control"), "private, no-store");
  }
});

test("missing USD fee renders course content without a loading or INR fallback", async () => {
  country = "US";
  records.push({
    slug: "page-no-usd",
    title: "No international price",
    price: 5000,
    testimonials: { title: "No international price" },
  });
  try {
    const page = await loadCoursePage("page-no-usd");
    assert.equal(page.course.title, "No international price");
    assert.equal(page.quote, null);
    assert.match(page.pricingError, /Contact us for international pricing/);
    assert.equal(databaseReads, 1);
  } finally {
    records.pop();
  }
});

test("course page exposes the saved sample certificate and reflects replacement and removal", async () => {
  const record = {
    slug: "with-certificate",
    title: "Course with certificate",
    price: 5000,
    testimonials: {
      title: "Course with certificate",
      sampleCertificateUrl: "https://example.com/stale-certificate.png",
    },
    sample_certificate_url: "https://example.com/certificate.png",
  };
  records.push(record);
  try {
    assert.equal(
      (await loadCoursePage(record.slug)).course.sampleCertificateUrl,
      record.sample_certificate_url,
    );
    record.sample_certificate_url = "https://example.com/replacement.webp";
    assert.equal(
      (await loadCoursePage(record.slug)).course.sampleCertificateUrl,
      record.sample_certificate_url,
    );
    record.sample_certificate_url = null;
    assert.equal((await loadCoursePage(record.slug)).course.sampleCertificateUrl, null);
  } finally {
    records.pop();
  }
});

test("courses without sample certificates expose no resource URL", async () => {
  assert.equal((await loadCoursePage("course-a")).course.sampleCertificateUrl, null);
});

test("saved course search metadata is available to the course page loader", async () => {
  records.push({
    slug: "with-seo",
    title: "Course with SEO",
    price: 5000,
    testimonials: { title: "Course with SEO" },
    meta_title: "Exact search title",
    meta_description: "Exact search description",
  });
  try {
    const { course } = await loadCoursePage("with-seo");
    assert.equal(course.seoTitle, "Exact search title");
    assert.equal(course.seoDescription, "Exact search description");
  } finally {
    records.pop();
  }
});

test("course metadata remains available when content falls back to local data", async () => {
  records.push({
    slug: "with-local-content",
    title: "Course with local content",
    price: 5000,
    testimonials: null,
    meta_title: "Saved title",
    meta_description: "Saved description",
  });
  try {
    const page = await loadCoursePage("with-local-content");
    assert.equal(page.course, null);
    assert.deepEqual(page.searchMetadata, {
      seoTitle: "Saved title",
      seoDescription: "Saved description",
    });
  } finally {
    records.pop();
  }
});

test("sample certificate remains available when course pricing cannot be determined", async () => {
  process.env.NODE_ENV = "production";
  country = undefined;
  records.push({
    slug: "certificate-without-pricing",
    title: "Certificate without pricing",
    price: 5000,
    testimonials: { title: "Certificate without pricing" },
    sample_certificate_url: "https://example.com/certificate.svg",
  });
  try {
    const page = await loadCoursePage("certificate-without-pricing");
    assert.equal(page.course.sampleCertificateUrl, "https://example.com/certificate.svg");
    assert.equal(page.quote, null);
    assert.match(page.pricingError, /Unable to determine pricing country/);
  } finally {
    records.pop();
  }
});

test("unknown production country returns course content with explicit pricing error", async () => {
  process.env.NODE_ENV = "production";
  country = undefined;
  const page = await loadCoursePage("course-a");
  assert.equal(page.course.title, "Course A");
  assert.equal(page.quote, null);
  assert.match(page.pricingError, /Unable to determine pricing country/);
});

test("course page uses current saved prices on each load and never caches another region", async () => {
  const originalPrice = records[0].price;
  try {
    assert.equal((await loadCoursePage("course-a")).quote.subtotal, originalPrice);
    records[0].price = 12000;
    assert.equal((await loadCoursePage("course-a")).quote.subtotal, 12000);
    country = "US";
    assert.equal((await loadCoursePage("course-a")).quote.subtotal, 199.99);
  } finally {
    records[0].price = originalPrice;
  }
});

test("course page database errors and unknown slugs surface explicitly", async () => {
  await assert.rejects(loadCoursePage("unlisted"), /Course not found/);
  databaseError = true;
  await assert.rejects(loadCoursePage("course-a"), /Unable to load course pricing/);
});

test("localhost development without hosting geolocation shows Indian course fees", async () => {
  country = undefined;
  process.env.NODE_ENV = "development";
  assert.deepEqual(getVisitorPricing(), { country: "IN", currency: "INR" });
  const quote = await loadCourseQuote("course-a");
  assert.equal(quote.subtotal, 10000);
  assert.equal(quote.currency, "INR");
});

test("development override and hosting country take priority over local INR default", () => {
  country = undefined;
  process.env.NODE_ENV = "development";
  process.env.PRICING_TEST_COUNTRY = "PH";
  assert.equal(getVisitorPricing().currency, "USD");
  delete process.env.PRICING_TEST_COUNTRY;
  country = "US";
  assert.equal(getVisitorPricing().currency, "USD");
});

test("production without geolocation never defaults to INR, even with a test override", async () => {
  country = undefined;
  process.env.NODE_ENV = "production";
  process.env.PRICING_TEST_COUNTRY = "IN";
  assert.equal(getVisitorPricing().currency, null);
  await assert.rejects(loadCourseQuote("course-a"), /Unable to determine pricing country/);
});

test("regional responses are private and cannot be shared between countries", () => {
  assert.deepEqual(getVisitorPricing(), { country: "IN", currency: "INR" });
  assert.equal(headers.get("Cache-Control"), "private, no-store");
});

test("local testing override cannot change production country", () => {
  const originalMode = process.env.NODE_ENV;
  try {
    process.env.PRICING_TEST_COUNTRY = "PH";
    process.env.NODE_ENV = "development";
    assert.equal(getVisitorPricing().currency, "USD");
    process.env.NODE_ENV = "production";
    assert.equal(getVisitorPricing().currency, "INR");
  } finally {
    delete process.env.PRICING_TEST_COUNTRY;
    if (originalMode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalMode;
  }
});

test("authoritative course quote supports saved slug and exact title", async () => {
  const bySlug = await loadCourseQuote("course-a");
  const byTitle = await loadCourseQuote("Course A");
  assert.deepEqual(bySlug, byTitle);
  assert.equal(bySlug.total, 12200);
  assert.equal(bySlug.currency, "INR");
});

test("US and Philippines checkout use saved final USD totals for every cart course", async () => {
  for (const location of ["US", "PH"]) {
    country = location;
    const quote = await loadCheckoutQuote([
      { course: "course-a", qty: 1 },
      { course: "course-b", qty: 1 },
    ]);
    assert.equal(quote.currency, "USD");
    assert.equal(quote.total, 299.99);
    assert.equal(quote.subtotal, 299.99);
    assert.equal(quote.gst, 0);
    assert.equal(quote.razorpayFee, 0);
    assert.deepEqual(
      quote.lines.map((line) => line.slug),
      ["course-a", "course-b"],
    );
    assert.deepEqual(
      quote.lines.map((line) => line.image),
      ["/a.webp", "/b.webp"],
    );
  }
});

test("Indian multi-course payment sums GST and gateway charges", async () => {
  const quote = await loadCheckoutQuote([
    { course: "course-a", qty: 1 },
    { course: "course-b", qty: 1 },
  ]);
  assert.equal(quote.subtotal, 15000);
  assert.equal(quote.gst, 2700);
  assert.equal(quote.razorpayFee, 600);
  assert.equal(quote.total, 18300);
});

test("one missing international fee blocks the whole cart, without partial charging", async () => {
  country = "PH";
  await assert.rejects(
    loadCheckoutQuote([
      { course: "course-a", qty: 1 },
      { course: "course-without-usd", qty: 1 },
    ]),
    /Contact us for international pricing/,
  );
});

test("slug and title aliases cannot purchase the same course twice", async () => {
  await assert.rejects(
    loadCheckoutQuote([
      { course: "course-a", qty: 1 },
      { course: "Course A", qty: 1 },
    ]),
    /Duplicate course/,
  );
});

test("unknown courses and database failures cannot fall back to static fees", async () => {
  await assert.rejects(loadCourseQuote("unlisted"), /Course not found/);
  databaseError = true;
  await assert.rejects(loadCourseQuote("course-a"), /Unable to load course pricing/);
});
