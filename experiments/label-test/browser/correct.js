// fixes common misreadings by comparing each piece of text with known ingredient names

// characters the reader mixes up because they look alike or are regional forms of each other
const GROUPS = [
  "エ工", "ー一-—–−", "ニ二", "カ力", "ロ口囗", "ハ八", "タ夕", "ト卜", "ヘへ", "べベ", "ぺペ", "リり", "ア了", "ミ三", "ソン", "シツ", "ノ/丿",
  "ァア", "ィイ", "ゥウ", "ェエ", "ォオ", "ッツ", "ャヤ", "ュユ", "ョヨ", "パバハ", "ピビヒ", "プブフ", "ペベヘ", "ポボホ", "ガカ", "ギキ", "グク", "ゲケ", "ゴコ",
  "ザサ", "ジシ", "ズス", "ゼセ", "ゾソ", "ダタ", "ヂチ", "ヅツ", "デテ", "ドト",
  "脂指", "酵醇",
  "o0", "l1iI|", "rn", "cc", "ce", "vy",
];
// the safest ones, where the two characters are close to identical in print
const LOOKALIKE = ["エ工", "ー一-—–−", "ニ二", "カ力", "ロ口囗", "ハ八", "タ夕", "ト卜", "ヘへ", "べベ", "ぺペ", "リり", "ァア", "ィイ", "ゥウ", "ォオ", "ッツ", "ャヤ", "ュユ", "ョヨ"];
const REGIONAL = ["剤剂劑", "増增", "類类", "塩盐鹽", "醤酱醬", "鶏鸡雞", "調调", "質质", "紅红", "維维", "鉄铁鐵", "魚鱼", "発发發", "賞赏"];
const pairs = (groups) => new Set(groups.flatMap((g) => [...g].flatMap((a) => [...g].map((b) => a + b))));
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const FIXED = /[0-9A-Z]/; // numbers and chemical letters change the meaning, so they are never touched

function cost(a, b, same) {
  if (a === b) return 0;
  if (same.has(a + b)) return 0.25;
  if (FIXED.test(a) || FIXED.test(b)) return 9;
  return 1;
}

function distance(a, b, latin, same) {
  if (!latin) {
    // Asian names must keep their length, adding or dropping a character makes a different ingredient
    if (a.length !== b.length) return 9;
    let d = 0;
    for (let i = 0; i < a.length && d < 9; i++) d += cost(a[i], b[i], same);
    return d;
  }
  if (Math.abs(a.length - b.length) > 1) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost(a[i - 1], b[j - 1], same)));
    prev = cur;
  }
  return prev[b.length];
}

export function makeCorrector(words, lang) {
  const latin = lang === "en";
  // Japanese uses its own forms of some characters, Chinese keeps whatever is printed
  const strictGroups = lang === "ja" ? [...LOOKALIKE, ...REGIONAL] : LOOKALIKE;
  const same = pairs([...GROUPS, ...strictGroups]);
  const strict = new Map(strictGroups.flatMap((g) => [...g].map((c) => [c, g[0]])));
  const fold = (t) => (latin ? t : [...t].map((c) => strict.get(c) || c).join(""));
  // the list has typing mistakes too, so when two names look alike the more common one wins
  const folded = new Map();
  for (const w of words) if (!folded.has(fold(w))) folded.set(fold(w), w);
  words = [...folded.values()];
  const known = new Set(words);
  const byLength = new Map();
  for (const w of words) byLength.set(w.length, [...(byLength.get(w.length) || []), w]);

  function fixOne(raw) {
    const t = latin ? raw.toLowerCase() : raw;
    if (t.length < 2 || known.has(t)) return raw;
    // short names may only change lookalikes, long names may also have one wrong character
    const limit = t.length < (latin ? 7 : 6) ? 0.5 : 1.25;
    let best = null, tie = false;
    for (const n of latin ? [t.length - 1, t.length, t.length + 1] : [t.length]) {
      for (const w of byLength.get(n) || []) {
        const d = distance(t, w, latin, same);
        if (d > limit) continue;
        if (!best || d < best.d) { best = { w, d }; tie = false; } else if (d === best.d) tie = true;
      }
    }
    return best && !tie ? best.w : raw; // two equally good answers means leave it alone
  }

  // second pass for Asian text: find known names inside longer runs, for when a separator was not read
  function fixInside(t) {
    const f = fold(t);
    let out = "";
    for (let i = 0; i < t.length;) {
      let hit = null;
      for (let n = Math.min(14, t.length - i); n >= 3 && !hit; n--) hit = folded.get(f.slice(i, i + n));
      out += hit || t[i];
      i += hit ? hit.length : 1;
    }
    return out;
  }

  return function correct(lines) {
    // names often continue on the next line, so join first and then split into names
    const text = lines.join(latin ? " " : "").normalize("NFKC");
    const done = text.split(/([、,，;；:：/()（）\[\]【】{}<>。.*•・·]+)/).map((part, i) => {
      if (i % 2) return part;
      const lead = part.match(/^\s*/)[0], tail = part.match(/\s*$/)[0];
      const amount = part.trim().match(/^(.*?)(\s*\d+(?:\.\d+)?\s*%?)$/);
      const core = amount && amount[1] ? amount[1] : part.trim();
      return lead + fixOne(latin || !CJK.test(core) ? core : core.replace(/\s+/g, "")) + (amount && amount[1] ? amount[2] : "") + tail;
    }).join("");
    return latin ? done : fixInside(done);
  };
}
