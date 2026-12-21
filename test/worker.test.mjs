import { test } from "node:test";
import assert from "node:assert";
import worker from "../src/index.js";

const env = { CF_ACCOUNT_ID: "a", CF_TOKEN: "t", SITE_TAG: "s", START_DATE: "2026-01-01" };
const get = () => new Request("https://x.test/api/views");

test("sums counts", async () => {
  globalThis.fetch = async () => Response.json({ data: { viewer: { accounts: [{ rumPageloadEventsAdaptiveGroups: [{ count: 3 }, { count: 4 }] }] } }, errors: null });
  const r = await worker.fetch(get(), env);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { views: 7 });
});

test("graphql errors are 502, not views 0", async () => {
  globalThis.fetch = async () => Response.json({ data: null, errors: [{ message: "bad" }] });
  const r = await worker.fetch(get(), env);
  assert.equal(r.status, 502);
});

test("POST is 405, OPTIONS is 204", async () => {
  assert.equal((await worker.fetch(new Request("https://x.test/", { method: "POST" }), env)).status, 405);
  assert.equal((await worker.fetch(new Request("https://x.test/", { method: "OPTIONS" }), env)).status, 204);
});

test("missing config is 500", async () => {
  assert.equal((await worker.fetch(get(), {})).status, 500);
});
