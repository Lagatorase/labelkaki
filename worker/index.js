// two small endpoints next to the static site: anonymous daily counts and typed feedback

const LANGS = ["ja", "ko", "zh", "en"];
export const EVENTS = new Set(["visit", "sample", "grade", "share", "error_open", "error_download", "error_read", ...LANGS.flatMap((l) => [`found_${l}`, `empty_${l}`])]);
const MAX_TEXT = 1000, MAX_BODY = 8000, MAX_FEEDBACK_A_DAY = 300;

const reply = (status) => new Response(null, { status, headers: { "cache-control": "no-store" } });

export async function api(request, env, now = new Date()) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/event" && url.pathname !== "/api/feedback") return reply(404);
  if (request.method !== "POST") return reply(405);
  // only pages of this site may write
  if (request.headers.get("origin") !== url.origin) return reply(403);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413);
  let body;
  try { body = JSON.parse(raw); } catch { return reply(400); }
  if (!body || typeof body !== "object") return reply(400);
  const day = now.toISOString().slice(0, 10);

  if (url.pathname === "/api/event") {
    if (!EVENTS.has(body.name)) return reply(400);
    await env.DB.prepare("INSERT INTO counts (day, name, total) VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET total = total + 1").bind(day, body.name).run();
    return reply(204);
  }
  const text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_TEXT) : "";
  if (!text || !LANGS.includes(body.lang)) return reply(400);
  // stops one person from filling the free database, checked and written in one step
  const done = await env.DB.prepare("INSERT INTO feedback (day, lang, text) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM feedback WHERE day = ?1) < ?4").bind(day, body.lang, text, MAX_FEEDBACK_A_DAY).run();
  return reply(done.meta.changes ? 204 : 429);
}

export default {
  async fetch(request, env) {
    try { return await api(request, env); } catch (error) { console.error(error); return reply(500); }
  },
};
