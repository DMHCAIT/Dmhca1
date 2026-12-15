import { beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

let updates;
let loginError;
let alreadyVerified;
const otp = "123456";
mock.module("@tanstack/react-start", {
  namedExports: {
    createServerFn: () => ({
      validator: () => ({ handler: (handler) => handler }),
    }),
  },
});
mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      from(table) {
        let update;
        const query = {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          gt() {
            return this;
          },
          order() {
            return this;
          },
          limit() {
            return this;
          },
          update(value) {
            update = value;
            updates.push({ table, value });
            return this;
          },
          async single() {
            if (table === "otp_tokens") {
              return {
                data: { id: "otp", otp_hash: createHash("sha256").update(otp).digest("hex") },
                error: null,
              };
            }
            return {
              data: { id: "user", email: "person@example.test", full_name: "Test" },
              error: null,
            };
          },
          async maybeSingle() {
            if (table === "otp_tokens" && alreadyVerified) {
              return { data: null, error: null };
            }
            if (table === "users" && loginError) {
              return { data: null, error: { code: "failure" } };
            }
            return { data: { id: table === "users" ? "user" : "otp" }, error: null };
          },
          then(resolve) {
            return Promise.resolve({
              error: update && loginError ? { code: "failure" } : null,
            }).then(resolve);
          },
        };
        return query;
      },
    }),
  },
});

const { verifyOTP } = await import("../src/routes/api/verify-otp.ts");
beforeEach(() => {
  updates = [];
  loginError = false;
  alreadyVerified = false;
});

test("records a successful verified sign-in", async () => {
  const result = await verifyOTP({ data: { email: "person@example.test", otp } });
  assert.equal(result.success, true);
  assert.ok(
    updates.some(
      (entry) => entry.table === "users" && !Number.isNaN(Date.parse(entry.value.last_login)),
    ),
  );
});

test("does not record an invalid OTP", async () => {
  await assert.rejects(
    verifyOTP({ data: { email: "person@example.test", otp: "000000" } }),
    /Invalid OTP/,
  );
  assert.equal(updates.length, 0);
});

test("reports failure rather than claiming an unrecorded sign-in", async () => {
  loginError = true;
  await assert.rejects(
    verifyOTP({ data: { email: "person@example.test", otp } }),
    /Unable to complete sign-in/,
  );
});

test("does not record a sign-in when the OTP was already consumed", async () => {
  alreadyVerified = true;
  await assert.rejects(
    verifyOTP({ data: { email: "person@example.test", otp } }),
    /Unable to verify this code/,
  );
  assert.equal(updates.some((entry) => entry.table === "users"), false);
});
