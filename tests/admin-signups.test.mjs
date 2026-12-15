import { test } from "node:test";
import assert from "node:assert/strict";
import { listSignupAccounts, mergeSignupAccounts } from "../src/lib/admin-signups.server.ts";

test("combines signup details with accounts and keeps unmatched records", () => {
  const accounts = [
    {
      id: "1",
      email: "USER@example.test",
      full_name: "User",
      phone_number: null,
      created_at: "2025-01-01",
      last_login: "2026-01-01",
    },
    {
      id: "2",
      email: "pending@example.test",
      full_name: "Pending",
      phone_number: null,
      created_at: "2025-03-01",
      last_login: null,
    },
  ];
  const signups = [
    {
      id: "old",
      email: "user@example.test",
      name: "Old",
      phone: null,
      course_interested: "Old interest",
      created_at: "2025-01-01",
    },
    {
      id: "new",
      email: "user@example.test",
      name: "New",
      phone: "123",
      course_interested: "Cardiology",
      created_at: "2025-02-01",
    },
    {
      id: "orphan",
      email: "other@example.test",
      name: "Other",
      phone: null,
      course_interested: null,
      created_at: "2025-02-01",
    },
  ];
  const result = mergeSignupAccounts(accounts, signups);
  assert.equal(result.length, 3);
  const user = result.find((row) => row.id === "account-1");
  assert.equal(user.interests, "Cardiology");
  assert.equal(user.phone, "123");
  assert.equal(user.lastLogin, "2026-01-01");
  assert.equal(result.find((row) => row.id === "account-2").lastLogin, null);
  assert.equal(result.find((row) => row.id === "signup-orphan").name, "Other");
});

test("loads every page and surfaces database failures", async () => {
  const accounts = Array.from({ length: 1001 }, (_, index) => ({
    id: String(index),
    email: `${index}@example.test`,
    full_name: null,
    phone_number: null,
    created_at: null,
    last_login: null,
  }));
  let fail = false;
  const db = {
    from(table) {
      return {
        select() {
          return this;
        },
        order() {
          return this;
        },
        async range(from, to) {
          if (fail && table === "user_signups") return { data: null, error: { message: "failed" } };
          return { data: table === "users" ? accounts.slice(from, to + 1) : [], error: null };
        },
      };
    },
  };
  assert.equal((await listSignupAccounts(db)).length, 1001);
  fail = true;
  await assert.rejects(listSignupAccounts(db), /Unable to read signup data/);
});
