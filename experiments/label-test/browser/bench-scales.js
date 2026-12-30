// flattens each photo, reads it at several sizes and saves everything, so I can compare ways of combining them
import { toCanvas } from "./prepare.js";
import { flatten } from "./flatten.js";

export const params = (side, thresh) => ({
  textDetLimitSideLen: side, textDetLimitType: "max", textRecScoreThresh: 0.3,
  textDetThresh: thresh, textDetBoxThresh: thresh > 0.5 ? 0.4 : 0.6, textDetUnclipRatio: thresh > 0.5 ? 1.8 : 1.5,
});

function resize(cv, size) {
  const k = size / Math.max(cv.width, cv.height), out = document.createElement("canvas");
  out.width = Math.round(cv.width * k); out.height = Math.round(cv.height * k);
  const g = out.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(cv, 0, 0, out.width, out.height);
  return out;
}

export async function allScales(ocr, blob, sizes, threshes, id) {
  const t0 = performance.now();
  const start = await toCanvas(blob, 2600);
  const { canvas, worst } = await flatten(start, async (cv) => (await ocr.predict(cv, params(1700, 0.5)))[0].items);
  const flatSeconds = +((performance.now() - t0) / 1000).toFixed(2);
  const jpg = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
  await fetch(`/flat/${id}.jpg`, { method: "POST", body: jpg });
  const passes = [];
  for (const size of sizes) for (const thresh of threshes) {
    const t = performance.now();
    const [r] = await ocr.predict(resize(canvas, size), params(size, thresh));
    passes.push({
      size, thresh, seconds: +((performance.now() - t) / 1000).toFixed(2),
      items: r.items.map((x) => ({ text: x.text, score: x.score, poly: x.poly.map((p) => (Array.isArray(p) ? p : [p.x, p.y]).map((v) => v / size)) })),
    });
  }
  return { flatSeconds, worst, passes };
}
