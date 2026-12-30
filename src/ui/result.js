// the result, laid out like the label: printed word first, English under it
import { el } from "./dom.js";
import { gradePanel } from "./grade.js";

const TAG = { ja: "ja", ko: "ko", zh: "zh", en: "en" };
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

function row(n, lang) {
  const same = lang === "en" && n.english?.toLowerCase() === n.printed.toLowerCase();
  const words = [
    el("span", { className: "printed", lang: TAG[lang] }, n.printed),
    same ? null : el("b", {}, n.english || "Not in our dictionary yet"),
    n.info ? el("i", {}, n.info.job) : n.joined ? el("i", {}, "worked out word by word") : null,
    n.corrected ? el("i", { className: "fixed" }, "spelling corrected, check the pack") : null,
  ];
  const className = `item ${n.kind}${n.depth ? " inside" : ""}`;
  if (!n.info) return el("li", { className }, el("div", { className: "words" }, words));
  return el("li", { className }, el("details", {}, el("summary", { className: "words" }, words),
    el("div", { className: "more" }, el("p", {}, n.info.what),
      n.info.note ? el("p", { className: "note" }, n.info.note, " ", el("a", { href: n.info.source }, "Source")) : null,
      /^E\d/.test(n.code) ? el("p", { className: "hint" }, `Additive number ${n.code.slice(1)}`) : null)));
}

export function showResult(box, found, lang, { seconds, onShare, onGrade, onMissing }) {
  const { names, lines, nutrition, unclear } = found;
  const isAdditive = (n) => n.kind === "additive" || n.kind === "sweetener";
  // "sweetener (sucralose)" is one additive, so a group is not counted when its members are listed inside it
  const real = names.filter((n, i) => !(n.code?.startsWith("G-") && names[i + 1]?.depth > n.depth && isAdditive(names[i + 1])));
  const additives = real.filter(isAdditive).length, unknown = names.filter((n) => !n.english);
  box.replaceChildren(...[
    el("h2", { id: "resultTitle" }, `${plural(real.length, "ingredient")}, ${plural(additives, "additive")}`),
    el("p", {}, "In the order printed, which is usually most to least. Tap an additive to see what it is."),
    el("p", { className: "careful" }, "Reading mistakes happen. Don't rely on this for allergies, halal or medical decisions."),
    el("div", { className: "paper" }, el("ul", { className: "items" }, names.map((n) => row(n, lang)))),
    unclear ? el("p", { className: "careful" }, `${plural(unclear, "line")} inside the list could not be read, so something may be missing. Try a closer or sharper photo.`) : null,
    unknown.length ? el("p", { className: "hint" }, `${plural(unknown.length, "name")} could not be translated, from a reading mistake or a gap in our dictionary. `, el("button", { type: "button", className: "link", onclick: () => onMissing(unknown.map((n) => n.printed)) }, "Report")) : null,
    gradePanel(nutrition, found, lang, onGrade),
    el("details", { className: "raw" }, el("summary", {}, "Everything read from the photo"), el("p", { lang: TAG[lang] }, lines.flatMap((l) => [l, el("br")]))),
    el("div", { className: "actions" }, el("button", { type: "button", className: "plain", onclick: (e) => onShare(names, e.currentTarget) }, "Share this list")),
    el("p", { className: "hint" }, `Read in ${seconds.toFixed(1)} seconds on this device.`),
  ].filter(Boolean));
  box.hidden = false;
}
