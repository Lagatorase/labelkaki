// anonymous counts and typed feedback. Nothing here ever includes the photo or the label
const quiet = navigator.doNotTrack === "1" || navigator.globalPrivacyControl;
const post = (path, body) => fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true });

export function count(name) {
  if (!quiet) post("/api/event", { name }).catch(() => {});
}
export async function sendFeedback(text, lang) {
  const res = await post("/api/feedback", { text, lang });
  if (!res.ok) throw new Error(String(res.status));
}
