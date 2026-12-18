import { after, beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

let states;
let effect;
let authCallback;
let session;
let verify;
const listeners = new Map();
const originalDocument = globalThis.document;
const originalWindow = globalThis.window;

mock.module("react", {
  namedExports: {
    useState(initial) {
      const index = states.length;
      states.push(initial);
      return [initial, (value) => (states[index] = value)];
    },
    useEffect(callback) {
      effect = callback;
    },
  },
});
mock.module(new URL("../src/lib/supabase.ts", import.meta.url).href, {
  namedExports: {
    supabaseClient: {
      auth: {
        getSession: async () => ({ data: { session }, error: null }),
        onAuthStateChange(callback) {
          authCallback = callback;
          return { data: { subscription: { unsubscribe() {} } } };
        },
      },
    },
  },
});
mock.module(new URL("../src/lib/admin-access.function.ts", import.meta.url).href, {
  namedExports: { verifyAdminAccess: (...args) => verify(...args) },
});

const { useAdminAuth } = await import("../src/hooks/useAdminAuth.ts");
const tick = () => new Promise((resolve) => setTimeout(resolve, 10));
const makeSession = (id) => ({ user: { id }, access_token: `token-${id}` });

beforeEach(() => {
  states = [];
  listeners.clear();
  session = makeSession("admin");
  verify = async () => ({ role: "full" });
  const target = {
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
  };
  globalThis.document = { ...target, visibilityState: "visible" };
  globalThis.window = target;
});
after(() => {
  globalThis.document = originalDocument;
  globalThis.window = originalWindow;
});

test("refreshing the same session preserves the open panel while access is checked", async () => {
  useAdminAuth();
  const cleanup = effect();
  await tick();
  assert.deepEqual(states, ["full", false]);

  let finish;
  verify = () => new Promise((resolve) => (finish = resolve));
  authCallback("TOKEN_REFRESHED", session);
  listeners.get("visibilitychange")();
  await tick();
  assert.deepEqual(states, ["full", false]);
  finish({ role: "content" });
  await tick();
  assert.deepEqual(states, ["content", false]);
  cleanup();
});

test("account changes and sign-out clear access and ignore stale verification", async () => {
  useAdminAuth();
  const cleanup = effect();
  await tick();

  let finish;
  verify = () => new Promise((resolve) => (finish = resolve));
  session = makeSession("other");
  authCallback("SIGNED_IN", session);
  assert.deepEqual(states, [null, true]);
  await tick();
  authCallback("SIGNED_OUT", null);
  assert.deepEqual(states, [null, false]);
  finish({ role: "full" });
  await tick();
  assert.deepEqual(states, [null, false]);
  cleanup();
});

test("a failed background verification revokes access", async () => {
  useAdminAuth();
  const cleanup = effect();
  await tick();
  verify = async () => {
    throw new Error("access revoked");
  };
  const log = mock.method(console, "error", () => {});
  listeners.get("focus")();
  await tick();
  assert.deepEqual(states, [null, false]);
  assert.equal(log.mock.callCount(), 1);
  log.mock.restore();
  cleanup();
});
