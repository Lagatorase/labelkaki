// finds the ingredient list on a label and splits it into names

const HEADS = {
  ja: /原\s*材\s*料\s*名?|材料名|原料名/,
  ko: /원\s*재\s*료\s*명?(\s*및\s*함량)?|원료명/,
  zh: /配\s*料\s*表?|^料(?=\s*[:：])|原\s*材?\s*料|成\s*[份分]/,
  en: /ingredients?/i,
};
// words that open the next part of the label
const STOPS = {
  ja: /内容[量総]|同[一じ](工場|ライン|設備|製造)|製造(工場|ライン|設備)|固形量|賞味期限|消費期限|保存方法|製造者|販売者|製造所|製造元|輸入者|加工者|加工所|栄養成分|名\s*称|品\s*名|使用上|調理方法|お問い?合|殺菌方法|種類別|アルコール分|召し?上がり|開封[前後]|本品は|本製品|この商品|お客様|TEL|製品に含まれ|アレル[ギゲ]/,
  ko: /내용량|소비기한|유통기한|보관방법|보관상|제조원|제조업소|제조사|제조시설|판매원|유통전문|수입원|포장재질|품목보고|영양정보|영양성분|식품\s?유형|식품의\s?유형|제품명|반품|고객|소비자|[이본]\s?제품은|부정[.·\s]*불량|주의사항|업소명|용기재질|조리방법|알레르기/,
  zh: /净含量|(生[产產]|加工)(此|本|该|該)|[此本该該](生[产產][线線]|工厂|工廠|[产產]品|食品)|[厂廠]房|生产日期|保质期|贮存|储存|贮藏|产品标准|标准(代)?号|执行标准|许可证|生产商|制造商|生产者|地址|电话|致敏|食用方法|饮用方法|营养(?=成分|标签|信息)|營養(?=成分|標示|標籤|資訊)|委托|受托|保存|有效[日期]|製造|內容量|淨重|过敏原|過敏|注意|規格|廠商|服務|进口商|产品类型|产品类别|产品名称|品名|温馨提示|本产品|本產品|食品类别|淨含量|食用建議/,
  en: /allerg|(same|shared) (facility|line|equipment)|((made|produced|processed|packed) )?(in|on) (a|the same) (facility|line|factory|plant)|processed in|contains?\s*:|may contain|storage|store (in|at)|best before|nutrition(al)?\s+(facts|information|value|panel)|net (wt|weight|content)|manufactured|product of|imported (by|and)|distributed|directions|keep (in|refrig|cool|away)|expiry|serving s|per serving|packed (by|for)|produced (by|in|for)|made in|warning|for best|customer|shake well|www\.|no artificial|suitable for|instructions/i,
};
// words that can also be part of an ingredient, so they only count at the start of a line
const STARTS = {
  ja: /^(※|原産国|原産地)/, ko: /^원산지/, zh: /^(产地|產地|原产|原產|营养$|營養$|用法)/, en: /^(nutrition|preparation|contains\b|energy\b|serving)/i,
};
// notes inside the list that are not ingredients, removed before splitting
const NOISE = {
  ja: [/[(（]?\s*一部に[^()（）]{1,120}?(を?含む|[)）]|$)[)）]?/g],
  ko: [/((밀|메밀|대두|우유|알류|계란|난류|땅콩|호두|잣|새우|게|오징어|고등어|조개류|굴|전복|홍합|돼지고기|쇠고기|닭고기|복숭아|토마토|아황산류|가금류)\s*(\([^)]*\))?\s*[,、.·]?\s*)+함유/g, /페닐알라닌\s*함유/g],
  zh: [/[(（]?含苯丙氨酸[)）]?/g, /[(（]?非基因改造[)）]?/g],
  en: [/\(\s*from [a-z ]+\)/gi, /\bas (a )?(sweetener|preservative|antioxidant|stabili[sz]er)s?\b/gi],
};
// single entries that only say where something is from or made
const PLACES_KO = "국내|외국|수입|호주|미국|중국|캐나다|뉴질랜드|프랑스|독일|이탈리아|스페인|네덜란드|덴마크|벨기에|영국|일본|태국|베트남|인도|인도네시아|말레이시아|필리핀|싱가포르|브라질|칠레|페루|터키|튀르키예|러시아|우크라이나|폴란드|헝가리|오스트리아|스위스|스웨덴|핀란드|노르웨이|아일랜드|멕시코|아르헨티나|이집트|이란|가나|스리랑카|파키스탄|미얀마|대만|유럽|EU|에콰도르|콜롬비아|과테말라|우루과이|세르비아|불가리아|그리스|포르투갈|원양";
const ORIGIN = {
  ja: /^(.{0,10}(製造|由来)|国産|.{1,10}産(又は.*)?|.*を含む|遺伝子組み?換え.*|分別生産流通管理済み?|その他|.{1,10}又は.{1,10})$/,
  ko: new RegExp(`^(국산|(${PLACES_KO})\\s?산|(${PLACES_KO})|수입산)(\\s*\\d.*)?$`),
  zh: /^(产地|產地|原产地|原產地)/, en: /^$/,
};

const clean = (t) => t.normalize("NFKC").trim();

// text to the right of a heading on the same line, or null when the line has no heading
function afterHead(text, lang) {
  const m = text.match(HEADS[lang]);
  if (!m) return null;
  // a heading comes first on its line, or right after a full stop or another field
  if (lang === "zh" && !/[:：;；]/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 2)) && m.index + m[0].length < text.length) return null;
  if (lang === "en" && !/^[\s:.;-]|^$/.test(text.slice(m.index + m[0].length))) return null;
  return text.slice(m.index + m[0].length).replace(/^[\s:：;；.\-|\]】〕)）]+/, "");
}

function untilStop(text, lang, skip = 0) {
  if (!skip && STARTS[lang].test(text)) return { text: "", stopped: true };
  const m = text.slice(skip).match(STOPS[lang]);
  return m ? { text: text.slice(0, skip + m.index), stopped: true } : { text, stopped: false };
}

const height = (a) => a.h || 0.02;

// items: {text, left:[x,y], right:[x,y], h} in reading order. Returns the lines of the ingredient list
export function findSection(items, lang, known) {
  const all = items.map((i) => ({ ...i, source: i, text: clean(i.text) })).filter((i) => i.text);
  let best = null;
  all.forEach((head, at) => {
    if (head.dim) return;
    const rest = afterHead(head.text, lang);
    if (rest === null) return;
    const ways = rest.length > 1 ? [below(all, head, at, rest, lang)] : [beside(all, head, lang), below(all, head, at, "", lang)];
    const lines = ways.filter(Boolean).sort((a, b) => b.join("").length - a.join("").length)[0];
    const size = lines.join("").length;
    // the English heading can appear in small print too, so the longest list wins
    if (size > 1 && (!best || size > best.join("").length)) best = lines;
  });
  if (best) best.headed = true;
  return best || (known ? densest(all, lang, known) : null);
}

// the list starts right after the heading and carries on underneath
function below(all, head, at, first, lang) {
  const lines = [], used = (lines.used = []);
  let cut = untilStop(first, lang);
  if (cut.text) lines.push(cut.text);
  if (!cut.stopped) used.push(head);
  let last = head, margin = first ? head.left[0] : Infinity;
  for (let i = at + 1; i < all.length && !cut.stopped && lines.length < 60; i++) {
    const x = all[i];
    const h = Math.max(height(last), height(x));
    // text that starts far to the right belongs to another column, unless it carries on the same row
    const sameRow = Math.abs(x.left[1] - last.right[1]) < 0.6 * h && x.left[0] > last.right[0] - h && x.left[0] < last.right[0] + 2.5 * h;
    if (margin === Infinity) margin = x.left[0];
    if (x.left[0] > margin + 6 * h && !sameRow) continue;
    if (x.left[1] - last.left[1] > 3.2 * h) break; // big gap, the list is over
    if (x.dim) { last = x; continue; } // too blurry to read, but it keeps the place of a line
    cut = untilStop(x.text, lang);
    if (cut.text) lines.push(cut.text);
    if (!cut.stopped) used.push(x);
    last = x;
    margin = Math.min(margin, x.left[0]);
  }
  return lines;
}

// the heading is a cell of a table, the list fills the cell to its right, above and below the heading's own height
function beside(all, head, lang) {
  const h = height(head), right = all.filter((x) => x !== head && !x.dim && x.left[0] > head.right[0] - 0.5 * h);
  if (!right.length) return null;
  const near = right.map((x) => [Math.abs(x.left[1] - head.right[1]), x]).filter(([d]) => d < 1.6 * h).sort((a, b) => a[0] - b[0])[0];
  if (!near) return null;
  const x0 = near[1].left[0];
  const column = right.filter((x) => Math.abs(x.left[0] - x0) < 2.5 * h).sort((a, b) => a.left[1] - b.left[1]);
  const mid = column.indexOf(near[1]);
  if (mid < 0) return null;
  // another field name to the left of a line means that line belongs to another cell
  const other = (x) => all.some((o) => o !== head && o.right[0] < x.left[0] + 0.5 * h && Math.abs(o.right[1] - x.left[1]) < 0.7 * height(x) && STOPS[lang].test(o.text));
  let from = mid, to = mid;
  const joined = (a, b) => b.left[1] - a.left[1] < 2.2 * Math.max(height(a), height(b));
  while (from > 0 && joined(column[from - 1], column[from]) && !other(column[from - 1]) && !STOPS[lang].test(column[from - 1].text)) from--;
  while (to + 1 < column.length && joined(column[to], column[to + 1]) && !other(column[to + 1])) to++;
  const lines = [], used = (lines.used = []);
  for (const x of column.slice(from, to + 1)) {
    // pieces further right on the same row belong to the same line
    const row = [x, ...right.filter((o) => o !== x && !column.includes(o) && o.left[0] > x.right[0] - h && Math.abs(o.left[1] - x.right[1]) < 0.5 * height(x)).sort((a, b) => a.left[0] - b.left[0])];
    const cut = untilStop(row.map((r) => r.text).join(" "), lang);
    if (cut.text) lines.push(cut.text);
    if (cut.stopped) break;
    used.push(...row);
  }
  return lines;
}

const OPEN = "([{<（【〔「", CLOSE = ")]}>）】〕」";

// splits corrected text into names and remembers what sits inside brackets
export function splitNames(text, lang, known = () => null) {
  let t = clean(text);
  for (const n of NOISE[lang]) t = t.replace(n, (m) => (/^[(（]/.test(m) ? "" : ","));
  // a comma inside these additive names is part of the name
  t = t.replace(/([单單])[,，、]\s*([双雙])/g, "$1\u0002$2").replace(/辛[,，、]\s*癸酸/g, "辛\u0002癸酸").replace(/(\d)[,，](\d)/g, "$1.$2");
  if (lang === "ja") t = t.replace(/\bV\.\s*([A-Z])/g, "V$1");
  const names = [];
  let depth = 0, now = "", group = 0, groups = 0;
  const above = [];
  const push = () => {
    let name = now.replaceAll("\u0002", ",").trim();
    now = "";
    name = name.replace(/^[\s\-–—_'"“”‘’*※●■・·.:|]+|[\s\-–—_"“”‘*※●■・·.:|]+$/g, "");
    name = name.replace(/(^|\s)[<>≥≤約约약]?\s*\d+(?:\.\d+)?\s*(?:%|％|g|mg|ml)(?=$|\s)/gi, " ").replace(/(\D)\d+(?:\.\d+)?\s*%.*$/, "$1").replace(/^\d+(?:\.\d+)?\s*%\s*/, "").trim();
    if (lang === "zh") name = name.replace(/^含(?=.{2})/, "");
    if (!name || /^[\d.\s%]+$/.test(name) && !/^\d{3,4}$/.test(name) || (name.length < 2 && !/[\u3400-\u9fff\uac00-\ud7af]/.test(name))) return;
    if (ORIGIN[lang].test(name)) return;
    // "sugar and salt" is two names, "mono and diglycerides" is one
    const parts = lang === "en" && !known(name) ? name.split(/\s+(?:and|&)\s+/i) : [name];
    for (const printed of parts) if (printed) names.push({ printed, depth, group });
  };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (OPEN.includes(c)) {
      // codes such as E500(ii) keep their bracket
      const code = t.slice(i).match(/^[(（]\s*(iii|ii|iv|i|vi|v)\s*[)）]/i);
      if (code && /\d[a-z]?\s*$/i.test(now)) { now = now.trim() + `(${code[1].toLowerCase()})`; i += code[0].length - 1; continue; }
      push(); depth++; above.push(group); group = ++groups;
    } else if (CLOSE.includes(c)) { push(); depth = Math.max(0, depth - 1); group = above.pop() ?? 0; } else if (/[、,，;；:：/／。•●・·|]/.test(c) || (c === "." && !/\d/.test(t[i + 1] || ""))) push();
    else now += c;
  }
  push();
  return names;
}

// no heading in the photo: take the run of lines with the most names from the dictionary
function densest(all, lang, known) {
  let sum = 0, from = 0, best = { sum: 0 };
  all.forEach((x, i) => {
    if (x.dim) return;
    const names = splitNames(x.text, lang).filter((n) => n.printed.length > 1);
    const hits = names.filter((n) => known(n.printed)).length;
    if (sum <= 0) { sum = 0; from = i; }
    sum += hits - 0.6 * Math.max(names.length - hits, names.length ? 0 : 1);
    if (sum > best.sum) best = { sum, from, to: i };
  });
  // one or two lucky words are not an ingredient list
  if (best.sum < 2) return null;
  const lines = [], used = (lines.used = []);
  for (const x of all.slice(best.from, best.to + 1).filter((i) => !i.dim)) {
    const cut = untilStop(afterHead(x.text, lang) ?? x.text, lang);
    if (cut.text) lines.push(cut.text);
    if (cut.stopped && lines.length > 1) break;
    if (!cut.stopped) used.push(x);
  }
  return lines;
}
