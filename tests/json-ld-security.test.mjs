import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "cheerio";
import { serializeJsonLd } from "../src/lib/json-ld.ts";

test("JSON-LD keeps script-closing content as data rather than executable markup", () => {
  const value = {
    name: "</script><script>window.injected = true</script>",
    faq: "<img src=x onerror=alert(1)>",
  };
  const html = `<script type="application/ld+json">${serializeJsonLd(value)}</script>`;
  const $ = load(html);
  assert.equal($("script").length, 1);
  assert.equal($("img").length, 0);
  assert.deepEqual(JSON.parse($('script[type="application/ld+json"]').html()), value);
});
