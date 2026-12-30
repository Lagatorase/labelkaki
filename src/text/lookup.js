// looks a printed name up in the dictionary

const plain = (s) => s.normalize("NFKC").toLowerCase().replace(/[\s'’\-‐‑–_.]/g, "");

const SWEET = /^(E42[01]|E9[56]\d[a-z]?|G-SWEETENER|G-MONKFRUIT|G-SUGARALCOHOLSYRUP)$/;
const ENDINGS = { 粉: "powder", 粉末: "powder", パウダー: "powder", エキス: "extract", 汁: "juice", 果汁: "juice", 油: "oil", 酱: "sauce", 醬: "sauce", 碎: "pieces", 片: "slices", 丁: "cubes", 분말: "powder", 가루: "powder", 농축액: "concentrate", 추출물: "extract", 추출액: "extract", 퓨레: "puree", ピューレ: "puree", ペースト: "paste", 提取物: "extract", 浓缩汁: "juice concentrate", 濃縮汁: "juice concentrate" };

export function makeLookup(entries) {
  const map = new Map();
  for (const [printed, english, code, kind] of entries) if (!map.has(plain(printed))) map.set(plain(printed), { english, code: code || null, kind });
  const byCode = new Map();
  for (const v of map.values()) if (v.code && !byCode.has(v.code)) byCode.set(v.code, v);

  return function lookup(printed) {
    const key = plain(printed);
    const hit = map.get(key);
    if (hit) return { ...hit, kind: SWEET.test(hit.code) ? "sweetener" : hit.kind, exact: true };
    // E330, INS 330, (330) or 330(ii) on their own
    const code = key.match(/^(?:e|ins|食品添加物)?(\d{3,4})([a-f])?(\((?:i|ii|iii|iv|v|vi)\))?$/);
    if (code) {
      const c = `E${code[1]}${code[2] || ""}`;
      // E960a and similar fall back to their family when the exact letter is not listed
      const entry = byCode.get(c) || byCode.get(`E${code[1]}`), number = Number(code[1]);
      const sweet = number === 420 || number === 421 || (number >= 950 && number <= 969);
      return { english: entry?.english || null, code: byCode.has(c) || !entry ? c : `E${code[1]}`, kind: sweet ? "sweetener" : entry?.kind || "additive", exact: true };
    }
    // numbered groups such as 혼합제제2 or 전분1
    const base = key.replace(/(?:[0-9ⅰ-ⅻ]+|i{1,3}|iv)(?:종|種|种)?$/, "");
    if (base.length > 1 && base !== key && map.has(base)) return { ...map.get(base), exact: true };
    return joinParts(key);
  };

  // names made of two or three known parts, such as 南瓜粉 (pumpkin + powder), translated part by part
  function joinParts(key) {
    if (!/^[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]{3,16}$/.test(key)) return null;
    const walk = (at, left) => {
      if (at === key.length) return [];
      if (!left) return null;
      for (let end = key.length - (at === 0 ? 1 : 0); end > at; end--) {
        const part = key.slice(at, end), hit = map.get(part);
        // single letters are too easy to match by chance, apart from a few endings
        if (!hit || !["food", "nutrient"].includes(hit.kind) || (part.length < 2 && !ENDINGS[part])) {
          if (!(ENDINGS[part] && at > 0 && end === key.length)) continue;
        }
        const rest = walk(end, left - 1);
        if (rest) return [ENDINGS[part] && at > 0 ? ENDINGS[part] : hit.english.replace(/ \(.*/, ""), ...rest];
      }
      return null;
    };
    const parts = walk(0, 3);
    if (!parts || parts.length < 2) return null;
    const words = parts.map((w, i) => (i ? w.toLowerCase() : w)).join(" ");
    return { english: words, code: null, kind: "food", exact: false };
  }
}
