import { test } from "node:test";
import assert from "node:assert/strict";
import { landingPhoneCountries, parseLandingPhone } from "../src/lib/landing-phone.ts";

function country(code) {
  const item = landingPhoneCountries.find((entry) => entry.code === code);
  assert.ok(item, `Missing ${code}`);
  return item;
}

test("country list includes the requested territories and calling code variants", () => {
  assert.equal(country("IN").dial, "+91");
  assert.equal(country("VA").dial, "+39");
  assert.equal(country("AS").dial, "+1 684");
  assert.equal(country("DO").dial, "+1 809 / +1 829 / +1 849");
  assert.equal(country("PR").dial, "+1 787 / +1 939");
  assert.equal(country("BQ").name, "Bonaire, Sint Eustatius and Saba");
  assert.equal(country("KN").name, "Saint Kitts and Nevis");
  assert.equal(country("HK").name, "Hong Kong");
});

test("national phone input is normalized for the selected country", () => {
  assert.equal(parseLandingPhone("98765 43210", country("IN")), "+919876543210");
  assert.equal(parseLandingPhone("020 7946 0018", country("GB")), "+442079460018");
  assert.equal(parseLandingPhone("7331234", country("AS")), "+16847331234");
  assert.equal(parseLandingPhone("939 555 1234", country("PR")), "+19395551234");
  assert.equal(parseLandingPhone("+919876543210", country("IN")), null);
  assert.equal(parseLandingPhone("abc9876543210", country("IN")), null);
  assert.equal(parseLandingPhone("123", country("IN")), null);
});
