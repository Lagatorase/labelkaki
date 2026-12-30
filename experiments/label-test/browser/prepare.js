// getting a photo ready for the reader: enlarge small ones, straighten tilted ones

export async function toCanvas(blob, longSide, angle = 0) {
  const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
  const k = longSide / Math.max(bmp.width, bmp.height);
  const w = bmp.width * k, h = bmp.height * k;
  const s = Math.abs(Math.sin(angle)), c = Math.abs(Math.cos(angle));
  const pad = 24; // text touching the edge is often missed
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * c + h * s) + pad * 2;
  cv.height = Math.round(w * s + h * c) + pad * 2;
  const g = cv.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, cv.width, cv.height);
  g.imageSmoothingQuality = "high";
  g.translate(cv.width / 2, cv.height / 2);
  g.rotate(-angle);
  g.drawImage(bmp, -w / 2, -h / 2, w, h);
  bmp.close();
  return cv;
}

const pt = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

// typical slope of the text lines, longer lines count for more
export function tilt(items) {
  const found = [];
  for (const { poly } of items) {
    const [a, b] = [pt(poly[0]), pt(poly[1])];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > 80) found.push([Math.atan2(b[1] - a[1], b[0] - a[0]), len]);
  }
  found.sort((x, y) => x[0] - y[0]);
  let half = found.reduce((s, f) => s + f[1], 0) / 2;
  for (const [angle, len] of found) if ((half -= len) <= 0) return angle;
  return 0;
}

export async function read(ocr, blob, { size, straighten, box = 0.6, unclip = 1.5, thresh = 0.3 }) {
  const params = { textDetLimitSideLen: size + 400, textDetLimitType: "max", textRecScoreThresh: 0.3, textDetBoxThresh: box, textDetUnclipRatio: unclip, textDetThresh: thresh };
  let [r] = await ocr.predict(await toCanvas(blob, size), params);
  const angle = tilt(r.items);
  if (straighten && Math.abs(angle) > 0.015) [r] = await ocr.predict(await toCanvas(blob, size, angle), params);
  return { items: r.items, angle };
}
