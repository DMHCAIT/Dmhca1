import { test } from "node:test";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { load } from "cheerio";
import sharp from "sharp";

const server = (await import("../.vercel/output/functions/__server.func/index.mjs")).default;

test("contact icons offer smaller mobile images and retain full-size originals", async () => {
  const response = await server.fetch(new Request("https://www.dmhca.in/"), {}, { waitUntil() {} });
  assert.equal(response.status, 200);
  const $ = load(await response.text());

  for (const name of ["contact-icon", "whatsapp-icon", "international-call-icon"]) {
    const original = `public/${name}.webp`;
    const mobile = `public/${name}-56.webp`;
    const image = $(`img[src="/${name}.webp"]`);
    assert.equal(image.length, 1, name);
    assert.equal(image.attr("srcset"), `/${name}-56.webp 56w, /${name}.webp 96w`);
    assert.equal(image.attr("sizes"), "(min-width: 768px) 36px, 28px");
    const [smallMetadata, originalMetadata, smallSize, originalSize] = await Promise.all([
      sharp(mobile).metadata(),
      sharp(original).metadata(),
      stat(mobile),
      stat(original),
    ]);
    assert.equal(smallMetadata.width, 56, name);
    assert.equal(originalMetadata.width, 96, name);
    assert.ok(smallSize.size < originalSize.size, name);
  }
});
