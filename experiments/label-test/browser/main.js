import { PaddleOCR } from "@paddleocr/paddleocr-js";
import { read } from "./prepare.js";
import { allScales } from "./bench-scales.js";

// ?split=dev&size=1600&langs=ja,ko&straighten=1&tag=name
const q = new URLSearchParams(location.search);
const split = q.get("split"), size = Number(q.get("size") || 1600), backend = q.get("backend") || "wasm";
const tag = q.get("tag") || size;
const opts = { size, straighten: q.get("straighten") === "1", box: Number(q.get("box") || 0.6), unclip: Number(q.get("unclip") || 1.5), thresh: Number(q.get("thresh") || 0.3) };
const log = (t) => { document.getElementById("log").textContent += "\n" + t; };
const asset = (name) => ({ url: `/models/${name}.tar` });

async function makeReader(lang) {
  const rec = lang === "ko" ? "korean_PP-OCRv5_mobile_rec" : "PP-OCRv6_small_rec";
  return PaddleOCR.create({
    textDetectionModelName: "PP-OCRv6_small_det", textDetectionModelAsset: asset("PP-OCRv6_small_det"),
    textRecognitionModelName: rec, textRecognitionModelAsset: asset(rec),
    worker: true, // keeps the page usable while it reads
    ortOptions: { backend, wasmPaths: location.origin + "/", numThreads: Math.min(4, navigator.hardwareConcurrency || 2), simd: true },
  });
}

const ids = (await (await fetch("/ids/" + split)).json());
for (const lang of (q.get("langs") || "ja,ko,zh,en").split(",")) {
  const mine = ids.filter((i) => i.startsWith(lang + "_"));
  if (!mine.length) continue;
  let t = performance.now();
  const ocr = await makeReader(lang);
  log(`${lang} loaded in ${((performance.now() - t) / 1000).toFixed(1)}s, isolated ${crossOriginIsolated}`);
  const out = {};
  for (const id of mine) {
    const blob = await (await fetch(`/photos/${id}.jpg`)).blob();
    t = performance.now();
    if (q.get("scales")) {
      out[id] = await allScales(ocr, blob, q.get("scales").split(",").map(Number), (q.get("threshes") || "0.3,0.7").split(",").map(Number), id);
      log(`${id} ${((performance.now() - t) / 1000).toFixed(1)}s`);
      continue;
    }
    try {
      const r = await read(ocr, blob, opts);
      out[id] = { lines: r.items.map((x) => x.text), polys: r.items.map((x) => x.poly), angle: r.angle, seconds: +((performance.now() - t) / 1000).toFixed(2) };
    } catch (e) {
      out[id] = { lines: [], polys: [], seconds: +((performance.now() - t) / 1000).toFixed(2), error: String(e) };
    }
    log(`${id} ${out[id].seconds}s ${out[id].lines.length} lines ${out[id].error || ""}`);
  }
  await fetch(`/save/${split}_${lang}_${tag}`, { method: "POST", body: JSON.stringify(out) });
  await ocr.dispose?.();
}
log("finished");
document.title = "finished";
