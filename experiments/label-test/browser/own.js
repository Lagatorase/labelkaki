// tries settings for my own reader: own.html?split=dev&langs=ja&sides=1600&grow=2.4&tag=x
import { createReader, readLabel } from "./reader.js";
import { order } from "./order.js";
const q = new URLSearchParams(location.search), log = (t) => { document.getElementById("log").textContent += "\n" + t; };
const split = q.get("split") || "dev", nums = (k, d) => (q.get(k) || d).split(",").map(Number);
const ids = await (await fetch("/ids/" + split)).json(), charsets = await (await fetch("/charsets.json")).json();
function turn(b, n) { // for checking that sideways photos still work
  const cv = new OffscreenCanvas(n % 2 ? b.height : b.width, n % 2 ? b.width : b.height), g = cv.getContext("2d");
  g.translate(cv.width / 2, cv.height / 2); g.rotate((n * Math.PI) / 2); g.drawImage(b, -b.width / 2, -b.height / 2);
  return cv;
}
const only = q.get("ids");
for (const lang of (q.get("langs") || "ja,ko,zh,en").split(",")) {
  let t = performance.now();
  const r = await createReader({ base: "/m", rec: lang === "ko" ? "korean_PP-OCRv5_mobile_rec" : "PP-OCRv6_small_rec", allowed: q.get("open") ? null : new Set(charsets[lang]), wasm: location.origin + "/" });
  log(`${lang} ready ${((performance.now() - t) / 1000).toFixed(1)}s`);
  const runs = [];
  for (const side of nums("sides", "1600")) for (const low of nums("lows", "0.3")) for (const grow of nums("grows", "2.4")) runs.push({ side, low, grow, out: {} });
  for (const id of ids.filter((i) => i.startsWith(lang) && (!only || only.includes(i)))) {
    const file = await (await fetch(`/photos/${id}.jpg`)).blob(), t1 = performance.now();
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }), opening = performance.now() - t1;
    for (const run of runs) {
      t = performance.now();
      const { items, times, quarter } = await readLabel(r, q.get("turn") ? await createImageBitmap(turn(bmp, Number(q.get("turn")))) : bmp, run);
      const seconds = +((performance.now() - t + opening) / 1000).toFixed(2); // opening the photo counts too
      run.out[id] = { seconds, quarter, times, items, lines: order(items.filter((x) => x.score > 0.4)).map((x) => x.text) };
    }
    log(`${id} ${bmp.width}x${bmp.height} ${runs.map((x) => x.out[id].seconds).join(" ")}`);
  }
  for (const run of runs) await fetch(`/save/${split}_${lang}_${q.get("tag") || "own"}-${run.side}-${run.low}-${run.grow}`, { method: "POST", body: JSON.stringify(run.out) });
  await r.close();
}
log("finished"); document.title = "finished";
