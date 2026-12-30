// turns the reader's pieces of text into the list the page shows
import { order } from "../reader/order.js";
import { makeCorrector } from "./correct.js";
import { findSection, splitNames } from "./label.js";
import { makeLookup } from "./lookup.js";
import { findNutrition } from "./nutrition.js";

const loaders = {
  ja: () => import("../data/ja.json"), ko: () => import("../data/ko.json"), zh: () => import("../data/zh.json"), en: () => import("../data/en.json"),
};
const tools = {};
const SURE = 0.4; // below this the reader is mostly guessing

export async function loadLanguage(lang) {
  if (!tools[lang]) {
    const [entries, additives] = await Promise.all([loaders[lang]().then((m) => m.default), import("../data/additives.json").then((m) => m.default)]);
    tools[lang] = makeTools(entries, additives, lang);
  }
  return tools[lang];
}
export const makeTools = (entries, additives, lang) => ({ lookup: makeLookup(entries), correct: makeCorrector(entries.map((e) => e[0]), lang), additives });

const letters = (t) => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
// the comma in this additive's Chinese name looks like the end of an ingredient
const joinPairs = (t) => t.replace(/([单單])\s*[,，、.]\s*([双雙]甘油)/g, "$1$2");

// two known names with an unread comma or slash between them, only when one is an additive so real compound names stay whole
function unstick(name, lookup) {
  const exact = (t) => { const h = lookup(t); return h?.exact ? h : null; };
  if (exact(name) || !/^[\u3040-\u30ff\u3400-\u9fffA-Z]+$/.test(name)) return [name]; // it made Korean slightly worse
  if (/^[ノ丿]/.test(name) && exact(name.slice(1))) return [name.slice(1)]; // a slash read as ノ
  for (let i = name.length - 2; i >= 2; i--) {
    const a = name.slice(0, i), b = name.slice(i), x = exact(a), y = exact(b);
    if (x && y && [x, y].some((h) => h.kind === "additive" || h.kind === "sweetener")) return [a, b];
  }
  return [name];
}

export function analyse(raw, lang, { lookup, correct, additives }) {
  const all = order(raw.map((i) => ({ ...i, dim: i.score <= SURE }))), items = all.filter((i) => !i.dim);
  const section = findSection(all, lang, lookup);
  const lines = (section || []).map(joinPairs), before = letters(lines.join(""));
  const seen = new Set(), names = [];
  for (const { printed, depth, group } of section ? splitNames(correct(lines), lang, lookup).flatMap((n) => unstick(n.printed, lookup).map((printed) => ({ ...n, printed }))) : []) {
    const hit = lookup(printed), key = `${group} ${printed}`;
    // allergen notes are not ingredients, and a repeat only counts as one inside the same bracket
    if (hit?.kind === "note" || seen.has(key)) continue;
    seen.add(key);
    const info = hit?.code ? additives[hit.code] : null;
    names.push({
      printed, depth, code: hit?.code || null, kind: hit?.kind || "unknown", info,
      english: hit?.english || info?.name || (lang === "en" ? printed : null), joined: hit ? !hit.exact : false,
      // the photo said something slightly different
      corrected: !before.includes(letters(printed)),
    });
  }
  const used = new Set(section?.used?.map((i) => i.source));
  const known = names.filter((n) => n.kind !== "unknown").length;
  return {
    names: known || section?.headed ? names : [], // without a heading, words that are all unknown are not a list
    lines: items.map((i) => i.text), unclear: unclearLines(all, used),
    nutrition: findNutrition(items.filter((i) => !used.has(i)), lang),
    sweetener: names.some((n) => n.kind === "sweetener"), unknown: names.some((n) => n.kind === "unknown"),
  };
}

// lines too blurry to read that sit between lines of the list
function unclearLines(all, used) {
  if (used.size < 2) return 0;
  const list = [...used], ys = list.map((i) => i.left[1]), top = Math.min(...ys), bottom = Math.max(...ys);
  const left = Math.min(...list.map((i) => i.left[0])), right = Math.max(...list.map((i) => i.right[0]));
  return all.filter((i) => i.dim && i.left[1] > top && i.left[1] < bottom && i.right[0] > left && i.left[0] < right && i.right[0] - i.left[0] > 2 * i.h).length;
}
