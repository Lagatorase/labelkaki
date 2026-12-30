import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { api } from "../worker/index.js";

// a real SQLite database behind the same calls D1 offers
function database() {
  const db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync(new URL("../worker/schema.sql", import.meta.url), "utf8"));
  return { db, DB: { prepare: (sql) => ({ bind: (...v) => ({ run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...v).changes) } }) }) }) } };
}
const post = (path, body, more = {}) => new Request("https://site.test" + path, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { origin: "https://site.test", ...more } });

test("counts add up per day and hold nothing else", async () => {
  const env = database();
  for (let i = 0; i < 3; i++) assert.equal((await api(post("/api/event", { name: "visit", extra: "x" }), env, new Date("2027-01-01T05:00:00Z"))).status, 204);
  assert.deepEqual(env.db.prepare("SELECT * FROM counts").all().map((r) => ({ ...r })), [{ day: "2027-01-01", name: "visit", total: 3 }]);
});
test("unknown events, other sites, other methods and broken input are refused", async () => {
  const env = database(), status = async (r) => (await api(r, env)).status;
  assert.equal(await status(post("/api/event", { name: "x" })), 400);
  assert.equal(await status(post("/api/event", { name: "visit" }, { origin: "https://other.test" })), 403);
  assert.equal(await status(new Request("https://site.test/api/event")), 405);
  assert.equal(await status(post("/api/event", "{")), 400);
  assert.equal(await status(post("/api/event", "null")), 400);
  assert.equal(await status(post("/api/other", {})), 404);
  assert.equal(await status(post("/api/feedback", "x".repeat(9000))), 413);
});
test("feedback is trimmed, cut and needs a known language", async () => {
  const env = database();
  assert.equal((await api(post("/api/feedback", { text: "  " + "a".repeat(2000), lang: "ja" }), env)).status, 204);
  assert.equal(env.db.prepare("SELECT text FROM feedback").get().text.length, 1000);
  assert.equal((await api(post("/api/feedback", { text: "hi", lang: "fr" }), env)).status, 400);
  assert.equal((await api(post("/api/feedback", { text: " ", lang: "ja" }), env)).status, 400);
});
test("feedback stops at the daily limit", async () => {
  const env = database(); let last;
  for (let i = 0; i < 301; i++) last = await api(post("/api/feedback", { text: "hi", lang: "en" }), env);
  assert.equal(last.status, 429);
});
