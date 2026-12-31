import { count, sendFeedback } from "./api.js";
import { openPhoto, readPhoto, ReadError } from "./reader/client.js";
import { analyse, loadLanguage } from "./text/analyse.js";
import { flavour } from "./ui/flavour.js";
import { showResult } from "./ui/result.js";

const $ = (id) => document.getElementById(id);
const lang = () => document.querySelector("input[name=lang]:checked").value;
const SITE = location.origin;
const PROBLEMS = {
  open: ["This photo could not be opened", "Try a JPEG or PNG, or take a screenshot of the photo and use that."],
  download: ["The reader did not finish downloading", "Check your connection and add the photo again. Parts already saved are kept."],
  read: ["The photo could not be read", "Your device may have run out of memory. Close other tabs, or crop the photo to the ingredients and add it again."],
  empty: ["No ingredient list found", "Check that the language is right, then take the photo closer, with the ingredients filling the picture. The list is usually on the back."],
};
let said = "", turn = 0, thumbUrl = null;

function problem(kind) {
  const [title, text] = PROBLEMS[kind];
  $("problem").querySelector("h2").textContent = title;
  $("problem").querySelector("p").textContent = text;
  $("problem").hidden = false; $("work").hidden = true;
}

function progress({ step, got, total }) {
  const mb = (n) => Math.round(n / 1e6);
  if (step !== said) { said = step; $("spoken").textContent = { download: "Downloading the reader", start: "Starting the reader", read: "Reading the label" }[step]; }
  $("status").textContent = step === "download" ? `Getting the reader ready: ${mb(got)} of ${mb(total)} MB. It is saved for next time.` : step === "start" ? "Starting the reader" : "Reading the label";
  // reading has no known length, so the bar just shows it is busy
  if (step === "download") $("bar").value = got / total; else $("bar").removeAttribute("value");
}

async function start(file, language) {
  const mine = ++turn, stale = () => mine !== turn; // a newer photo replaces this one
  $("problem").hidden = $("result").hidden = true;
  $("work").hidden = false;
  if (thumbUrl) URL.revokeObjectURL(thumbUrl);
  $("thumb").src = thumbUrl = URL.createObjectURL(file);
  $("status").textContent = "Opening the photo"; $("bar").removeAttribute("value");
  $("work").scrollIntoView({ block: "center" });
  try {
    const [photo, tools] = await Promise.all([openPhoto(file), loadLanguage(language).catch(() => { throw new ReadError("download"); })]);
    const { items, seconds } = await readPhoto(photo, language, (s) => stale() || progress(s));
    if (stale()) return;
    const found = analyse(items, language, tools);
    if (!found.names.length) { count(`empty_${language}`); return problem("empty"); }
    count(`found_${language}`);
    showResult($("result"), found, language, { seconds, onShare: share, onGrade: () => count("grade"), onMissing: report });
    $("work").hidden = true;
    $("result").focus({ preventScroll: true }); $("result").scrollIntoView({ block: "start" });
  } catch (error) {
    if (stale()) return;
    const kind = error instanceof ReadError ? error.message : "read";
    if (!(error instanceof ReadError)) console.error(error);
    count(`error_${kind}`); problem(kind);
  }
}

async function share(names, button) {
  count("share");
  const text = "Ingredients, read from the label:\n" + names.map((n) => (n.english && n.english !== n.printed ? `${n.printed} = ${n.english}` : n.printed)).join("\n") + "\nIt can contain mistakes. Not for allergy, halal or medical decisions.";
  try {
    if (navigator.share) return await navigator.share({ text, url: SITE });
    await navigator.clipboard.writeText(`${text}\n${SITE}`);
    button.textContent = "Copied";
  } catch (error) { if (error.name !== "AbortError") button.textContent = "Could not copy"; }
}

function report(printed) {
  const typed = $("words").value.trim();
  $("words").value = `${typed ? typed + "\n" : ""}Not translated: ${printed.join(", ")}`.slice(0, 1000);
  $("words").focus();
}

$("photo").addEventListener("change", (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // so the same photo can be picked again
  if (file) start(file, lang());
});
$("sample").addEventListener("click", async () => {
  count("sample");
  document.querySelector("input[value=ja]").checked = true; note();
  try {
    const res = await fetch("/sample.png");
    if (!res.ok) throw new Error();
    start(await res.blob(), "ja");
  } catch { problem("download"); }
});
const note = () => { $("koreanNote").hidden = lang() !== "ko"; flavour(lang()); };
document.querySelectorAll("input[name=lang]").forEach((i) => i.addEventListener("change", note));
note();

$("feedback").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = e.target.querySelector("button");
  button.disabled = true;
  try { await sendFeedback($("words").value, lang()); $("words").value = ""; $("sent").textContent = "Feedback sent. Thank you."; }
  catch { $("sent").textContent = "It was not sent. Your text is still here, try again in a minute."; }
  button.disabled = false;
});
count("visit");
