import { after, mock, test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createClient } from "@supabase/supabase-js";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./admin-client.server") {
      return nextResolve(
        new URL("../src/lib/admin-client.server.ts", import.meta.url).href,
        context,
      );
    }
    return nextResolve(specifier, context);
  },
});

mock.module("@tanstack/react-start", {
  namedExports: {
    createServerFn: () => ({
      validator: (schema) => ({
        handler:
          (handler) =>
          ({ data }) =>
            handler({ data: schema.parse(data) }),
      }),
    }),
  },
});
let verifiedToken;
mock.module(new URL("../src/lib/admin-client.server.ts", import.meta.url).href, {
  namedExports: {
    getAdminClient: async (token) => {
      verifiedToken = token;
      return createClient("https://db.test", "service-key");
    },
  },
});

const { getAdminMessages } = await import("../src/lib/admin-messages.function.ts");
const originalFetch = globalThis.fetch;
after(() => {
  globalThis.fetch = originalFetch;
});

const row = (index, createdAt = "2026-12-18T10:00:00+00:00") => ({
  id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
  created_at: createdAt,
});

test("inbox loads bounded, ordered pages and resumes after the last visible message", async () => {
  const queries = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    queries.push(url);
    return Response.json(
      queries.length === 1 ? Array.from({ length: 26 }, (_, i) => row(30 - i)) : [row(4)],
    );
  };
  const first = await getAdminMessages({ data: { accessToken: "token", status: "new" } });
  assert.equal(verifiedToken, "token");
  assert.equal(first.items.length, 25);
  assert.deepEqual(first.nextCursor, { id: row(6).id, createdAt: row(6).created_at });
  assert.equal(queries[0].searchParams.get("limit"), "26");
  assert.equal(queries[0].searchParams.get("status"), "eq.new");
  assert.equal(queries[0].searchParams.get("order"), "created_at.desc.nullslast,id.desc");

  const second = await getAdminMessages({
    data: { accessToken: "token", status: "new", cursor: first.nextCursor },
  });
  assert.equal(second.items.length, 1);
  assert.equal(second.nextCursor, null);
  assert.equal(
    queries[1].searchParams.get("or"),
    `(created_at.lt.${row(6).created_at},and(created_at.eq.${row(6).created_at},id.lt.${row(6).id}),created_at.is.null)`,
  );
});

test("null timestamps have a stable cursor and malformed cursors are rejected", async () => {
  let url;
  globalThis.fetch = async (input) => {
    url = new URL(String(input));
    return Response.json([]);
  };
  await getAdminMessages({
    data: { accessToken: "token", cursor: { id: row(1).id, createdAt: null } },
  });
  assert.equal(url.searchParams.get("created_at"), "is.null");
  assert.equal(url.searchParams.get("id"), `lt.${row(1).id}`);
  assert.throws(
    () =>
      getAdminMessages({
        data: { accessToken: "token", cursor: { id: row(1).id, createdAt: "bad,filter" } },
      }),
    /Invalid/,
  );
});
