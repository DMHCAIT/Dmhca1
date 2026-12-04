import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { toJSONAsync } from "seroval";

test("production pricing functions validate input before accessing checkout data", async () => {
  const directory = ".vercel/output/functions/__server.func/_ssr";
  const filename = (await readdir(directory)).find((name) =>
    /^course-pricing\.function-.*\.mjs$/.test(name),
  );
  assert.ok(filename, "build the application before running this test");
  const functions = await import(pathToFileURL(resolve(directory, filename)).href);
  const server = (await import("../.vercel/output/functions/__server.func/index.mjs")).default;

  for (const [fn, data, error] of [
    [functions.getCourseQuote_createServerFn_handler, { course: " " }, "too_small"],
    [functions.getCheckoutQuote_createServerFn_handler, { items: [{ course: "example", qty: 2 }] }, "too_big"],
  ]) {
    const body = JSON.stringify(await toJSONAsync({ data }));
    const response = await server.fetch(
      new Request(`https://www.dmhca.in${fn.url}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-tsr-serverFn": "true",
          accept: "application/json",
        },
        body,
      }),
      {},
      { waitUntil() {} },
    );
    assert.match(await response.text(), new RegExp(error));
  }
});
