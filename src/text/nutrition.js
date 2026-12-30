// reads sugar and saturated fat from the nutrition table. Anything doubtful is left blank for the person to fill in

const NAMES = {
  ja: { sugar: /糖\s*類/, satFat: /飽和脂肪酸/, lactose: /乳糖/ },
  ko: { sugar: /당\s*류(?!\s*가공)/, satFat: /포화\s*지방/, lactose: /유당/ },
  zh: { sugar: /(总|總)?糖(?!醇|精|果|浆|漿)/, satFat: /[饱飽]和脂肪/, lactose: /乳糖/ },
  en: { sugar: /(total\s*)?sugars?\b/i, satFat: /saturate(d|s)?(\s*(fat|fatty acids))?/i, lactose: /lactose/i },
};
const WRONG = { ja: /以外|不飽和/, ko: /불포화/, zh: /不[饱飽]和|添加糖|乳糖|无糖|無糖|低糖/, en: /added sugar|unsaturated|no sugar|less sugar|sugar alcohol|sugar free|sugar-free|lower in|brown sugar/i };
const LETTER = /[a-z\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/i;
const NUMBER = /([<＜]?)\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(mg|毫克|g|公克|克|グラム|%)?/iy;

const clean = (t) => t.normalize("NFKC").replace(/(\d)\s+(?=(?:g|mg|ml|克|公克|毫升)(?![a-z]))/gi, "$1").replace(/(^|[^a-z\d])[oO](?=\s*(?:g|克|公克)(?![a-z]))/g, "$10").replace(/(\d)[oO](?=g|克|公克)/g, "$10");

// every amount from the start of a piece until other words begin, with its place in the piece
function amounts(text, unitKnown) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (/[\d<＜]/.test(c)) {
      NUMBER.lastIndex = i;
      const m = NUMBER.exec(text);
      if (!m || !m[2]) { i++; continue; }
      const end = NUMBER.lastIndex, next = text[end] || "";
      const unit = m[3] || "";
      if (!/kcal|kj|ml|千|大卡/i.test(text.slice(end, end + 4)) && unit !== "%") {
        const value = parseFloat(m[2].replace(",", ".")) / (/mg|毫克/i.test(unit) ? 1000 : 1);
        // a printed g is often read as 9, so 89 without a unit can be 8 g
        const doubt = !unit && !unitKnown && /^\d[\d.]*9$/.test(m[2]);
        if (value < 100 || doubt) out.push({ value, doubt, text: m[2], at: (i + end) / 2 / text.length });
      }
      i = Math.max(end, i + 1);
      if (LETTER.test(next)) break;
    } else if (LETTER.test(c)) break;
    else i++;
  }
  return out;
}

// amounts such as "Per 100 ml", "1本(500ml)当たり", "每份 250毫升". A pack size alone does not count
function columns(items) {
  const found = [];
  for (const x of items) {
    for (const m of x.text.matchAll(/(\d{1,4}(?:\.\d+)?)\s*(ml|毫升|g|公克|克)(?![a-z])/gi)) {
      const size = parseFloat(m[1]), before = x.text.slice(0, m.index), after = x.text.slice(m.index + m[0].length);
      if (size < 10 || size > 2500) continue;
      const said = /(per|every|serving size|hidangan|每一?份量?|每一?份|每|제공량)[^\d]{0,24}$/i.test(before) || /^\s*[)）\]]?\s*(当|當|あたり|당(?!류))/.test(after);
      const alone = size === 100 && !LETTER.test(before + after);
      if (!said && !alone) continue;
      const share = (m.index + m[0].length / 2) / x.text.length;
      found.push({ size, liquid: /ml|毫升/i.test(m[2]), at: x.left[0] + (x.right[0] - x.left[0]) * share });
    }
  }
  return found;
}

// all amounts on the row of a name, left to right
function rowFor(items, name, wrong) {
  for (const x of items) {
    const m = [...x.text.matchAll(new RegExp(name.source, name.flags + "g"))].find((f) => {
      const near = x.text.slice(Math.max(0, f.index - 6), f.index + f[0].length + 8), before = x.text.slice(0, f.index);
      // the name has to open a row: at the start, or after the amount of the row before it
      return !wrong.test(near) && (!LETTER.test(before) || /(\d\s*(m?g|公克|克|%)?|[\s/(-])$/i.test(before));
    });
    if (!m) continue;
    const rest = x.text.slice(m.index + m[0].length), unitKnown = /^\s*[(（]\s*(g|公克|克)\s*[)）]/i.test(rest);
    const own = rest.replace(/^\s*[(（][^)）]*[)）]/, ""), from = x.text.length - own.length;
    const width = x.right[0] - x.left[0], out = amounts(own, unitKnown).map((a) => ({ ...a, at: x.left[0] + (width * (from + a.at * own.length)) / x.text.length }));
    // the row carries on to the right, along the direction this piece is heading
    if (!LETTER.test(own.replace(/m?g|公克|毫?克|グラム/gi, ""))) {
      const slope = (x.right[1] - x.left[1]) / Math.max(1e-6, width);
      const right = items.filter((o) => o !== x && o.left[0] > x.right[0] - x.h && Math.abs(o.left[1] - (x.right[1] + slope * (o.left[0] - x.right[0]))) < 0.65 * x.h).sort((a, b) => a.left[0] - b.left[0]);
      for (const o of right) {
        if (LETTER.test(o.text.trim()[0] || "")) break; // another row name starts here
        out.push(...amounts(o.text, unitKnown).map((a) => ({ ...a, at: o.left[0] + (o.right[0] - o.left[0]) * a.at })));
      }
    }
    if (out.length) return out;
  }
  return null;
}

// returns the printed figures and the amount they are for: {sugar, satFat, lactose, size, liquid, unsure}
export function findNutrition(raw, lang) {
  const items = raw.map((i) => ({ ...i, text: clean(i.text) }));
  const names = NAMES[lang], heads = columns(items);
  const sizes = [...new Map(heads.map((h) => [h.size, h])).values()];
  const main = sizes.find((h) => h.size === 100) || sizes[0] || null;
  const unsure = {};
  const take = (key) => {
    const values = rowFor(items, names[key], WRONG[lang]);
    if (!values) return null;
    let pick = values[0];
    if (sizes.length > 1) {
      // several columns: the amount under the wanted heading, or none when the row does not have one for each
      const gap = (v, h) => Math.abs(v.at - h.at);
      pick = values.reduce((a, b) => (gap(b, main) < gap(a, main) ? b : a));
      if (values.length < sizes.length && sizes.some((h) => gap(pick, h) < gap(pick, main))) { unsure[key] = pick.text; return null; }
    }
    if (pick.doubt) { unsure[key] = pick.text; return null; }
    return pick.value;
  };
  const sugar = take("sugar"), satFat = take("satFat"), lactose = take("lactose");
  if (sugar === null && satFat === null && !Object.keys(unsure).length) return null;
  return { sugar, satFat, lactose, size: main?.size ?? null, liquid: main?.liquid ?? null, unsure };
}
