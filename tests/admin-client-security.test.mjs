import { after, beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";

const originalEnv = {
  VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
};
Object.assign(process.env, {
  VITE_SUPABASE_URL: "https://example.test",
  VITE_SUPABASE_ANON_KEY: "test-anon",
  SUPABASE_SERVICE_ROLE_KEY: "test-service",
});
after(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

let user;
let authError;
let admins;
let adminError;
const adminClient = {
  from(table) {
    assert.equal(table, "admin_users");
    return {
      select: async () => ({ data: admins, error: adminError }),
    };
  },
};
mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: (_url, key) =>
      key === "test-service"
        ? adminClient
        : { auth: { getUser: async () => ({ data: { user }, error: authError }) } },
  },
});
const { getAdminClient } = await import("../src/lib/admin-client.server.ts");

beforeEach(() => {
  user = { email: "Admin@example.test", email_confirmed_at: "2026-01-01T00:00:00Z" };
  authError = null;
  admins = [{ email: "admin@example.test", role: "admin" }];
  adminError = null;
});

test("verified allowlisted admins and moderators can manage courses", async () => {
  assert.equal(await getAdminClient("token"), adminClient);
  admins[0].role = "moderator";
  assert.equal(await getAdminClient("token"), adminClient);
});

test("invalid, unverified, and non-admin sessions are rejected", async () => {
  authError = { message: "invalid token" };
  await assert.rejects(getAdminClient("token"), /session has expired/);
  authError = null;
  user.email_confirmed_at = null;
  await assert.rejects(getAdminClient("token"), /session has expired/);
  user.email_confirmed_at = "2026-01-01T00:00:00Z";
  admins[0].role = "editor";
  await assert.rejects(getAdminClient("token"), /permission/);
  admins = [{ email: "admin@example.test", role: "admin" }];
  user.email = "%@example.test";
  await assert.rejects(getAdminClient("token"), /permission/);
});

test("a failed admin lookup is not treated as an authorized session", async () => {
  adminError = { message: "database unavailable" };
  await assert.rejects(getAdminClient("token"), /couldn't verify admin access/);
});
