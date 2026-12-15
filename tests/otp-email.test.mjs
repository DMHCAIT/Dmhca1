import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "cheerio";
import { createOtpEmail } from "../src/lib/otp-email.ts";

test("OTP email preserves the code, expiry and safety guidance in both formats", () => {
  const { html, text } = createOtpEmail({ name: "Alex", otp: "123456", validMinutes: 15 });
  const $ = load(html);
  const content = $("body").text();
  for (const body of [content, text]) {
    assert.match(body, /Hello Alex/);
    assert.match(body, /123456/);
    assert.match(body, /15 minutes/);
    assert.match(body, /Never share this code/);
    assert.match(body, /support@dmhca\.in/);
  }
  assert.equal($('meta[name="viewport"]').length, 1);
});

test("OTP email escapes the display name and handles a missing name", () => {
  const hostileName = `<img src=x onerror="alert(1)"> & '`;
  const { html } = createOtpEmail({ name: hostileName, otp: "123456", validMinutes: 15 });
  const $ = load(html);
  assert.equal($("img").length, 0);
  assert.ok($("body").text().includes(hostileName));
  assert.match(createOtpEmail({ name: "  ", otp: "123456", validMinutes: 15 }).text, /Hello there/);
});
