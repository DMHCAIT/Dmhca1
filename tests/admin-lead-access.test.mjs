import { test } from "node:test";
import assert from "node:assert/strict";
import { getAdminClient } from "../src/lib/admin-client.server.ts";
import { createClient } from "@supabase/supabase-js";
import { loadCosmetologyLeads } from "../src/lib/admin-leads.server.ts";

test("lead admin operations require a verified full admin", async () => {
  const originalFetch = globalThis.fetch;
  const env = {
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  Object.assign(process.env, {
    VITE_SUPABASE_URL: "https://db.test",
    VITE_SUPABASE_ANON_KEY: "test-anon",
    SUPABASE_SERVICE_ROLE_KEY: "test-service",
  });

  let role = "content";
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    assert.equal(url.hostname, "db.test");
    if (url.pathname === "/auth/v1/user") {
      return Response.json({
        id: "00000000-0000-4000-8000-000000000001",
        email: "admin@example.com",
        email_confirmed_at: "2026-01-01T00:00:00Z",
      });
    }
    if (url.pathname === "/rest/v1/admin_users") {
      return Response.json([{ email: "admin@example.com", role }]);
    }
    throw new Error(`Unexpected mock request: ${url.pathname}`);
  };
  try {
    await assert.rejects(getAdminClient("test-token"), /permission/);
    role = "admin";
    assert.ok(await getAdminClient("test-token"));
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("lead query loads every page and applies the date bounds", async () => {
  const originalFetch = globalThis.fetch;
  const offsets = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    assert.equal(
      url.searchParams.get("lead_source"),
      "eq.pg-diploma-cosmetology-aesthetic-medicine",
    );
    assert.deepEqual(url.searchParams.getAll("created_at"), [
      "gte.2026-01-01T00:00:00.000Z",
      "lt.2027-01-01T00:00:00.000Z",
    ]);
    const offset = Number(url.searchParams.get("offset"));
    offsets.push(offset);
    const end = Math.min(offset + 200, 1050);
    const rows = Array.from({ length: end - offset }, (_, i) => ({ id: String(offset + i) }));
    return Response.json(rows, { headers: { "content-range": `${offset}-${end - 1}/1050` } });
  };
  try {
    const db = createClient("https://db.test", "test-service");
    const rows = await loadCosmetologyLeads(db, {
      start: "2026-01-01T00:00:00.000Z",
      end: "2027-01-01T00:00:00.000Z",
    });
    assert.equal(rows.length, 1050);
    assert.deepEqual(offsets, [0, 200, 400, 600, 800, 1000]);
    assert.equal(rows[1049].id, "1049");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
