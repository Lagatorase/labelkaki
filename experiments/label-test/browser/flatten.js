// flattens curved labels: measure how text lines slope in each part of the photo, then bend the photo back

const GAP = 40;
const pt = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

// cut the photo into tall strips side by side, because a short piece of a curved line is nearly straight
function strips(cv, STRIPS) {
  const w = Math.ceil(cv.width / STRIPS);
  const out = document.createElement("canvas");
  out.width = (w + GAP) * STRIPS + GAP;
  out.height = cv.height + GAP * 2;
  const g = out.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, out.width, out.height);
  for (let i = 0; i < STRIPS; i++) g.drawImage(cv, i * w, 0, w, cv.height, GAP + i * (w + GAP), GAP, w, cv.height);
  return { canvas: out, toPhoto: (x, y) => { const i = Math.min(STRIPS - 1, Math.max(0, Math.floor((x - GAP) / (w + GAP)))); return [i * w + x - GAP - i * (w + GAP), y - GAP]; } };
}

const terms = (x, y) => [1, x, y, x * x, x * y, x * x * x];

// weighted least squares, small pull towards zero so a few odd boxes cannot bend the photo wildly
function solve(rows) {
  const n = 6, m = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j ? (i ? 0.02 : 1e-6) : 0)));
  const total = rows.reduce((s, r) => s + r.w, 0) || 1;
  for (const r of rows) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) m[i][j] += (r.w / total) * r.t[i] * r.t[j]; m[i][n] += (r.w / total) * r.t[i] * r.slope; }
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k;
    [m[i], m[p]] = [m[p], m[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}

function fit(points) {
  let rows = points.map((p) => ({ ...p, t: terms(p.x, p.y), base: p.w }));
  let c = null;
  for (let round = 0; round < 6; round++) {
    c = solve(rows);
    // pieces that disagree with the rest count less each round
    rows = rows.map((r) => { const off = Math.abs(r.slope - r.t.reduce((s, v, i) => s + v * c[i], 0)); return { ...r, w: r.base / (1 + (off / 0.03) ** 2) }; });
  }
  return (x, y) => terms(x, y).reduce((s, v, i) => s + v * c[i], 0);
}

function bend(cv, slopeAt) {
  const W = cv.width, H = cv.height, S = Math.max(W, H);
  const src = cv.getContext("2d").getImageData(0, 0, W, H).data;
  const cols = 48, rowsN = 32;
  // follow the slope outwards from the middle to find where each flat row sits in the photo
  const path = [];
  let lo = 0, hi = 0;
  for (let r = 0; r <= rowsN; r++) {
    const y0 = (r / rowsN) * H, line = new Float32Array(cols + 1), dx = W / cols, mid = cols / 2;
    line[mid] = y0;
    for (let c = mid; c < cols; c++) line[c + 1] = line[c] + dx * slopeAt(((c + 0.5) * dx - W / 2) / S, (line[c] - H / 2) / S);
    for (let c = mid; c > 0; c--) line[c - 1] = line[c] - dx * slopeAt(((c - 0.5) * dx - W / 2) / S, (line[c] - H / 2) / S);
    path.push(line);
    lo = Math.max(lo, ...line.map((v) => v - y0)); hi = Math.max(hi, ...line.map((v) => y0 - v));
  }
  const top = Math.min(H * 0.4, Math.ceil(lo)), bottom = Math.min(H * 0.4, Math.ceil(hi)); // room for corners that move out
  const out = document.createElement("canvas");
  out.width = W; out.height = Math.round(H + top + bottom);
  const g = out.getContext("2d"), img = g.createImageData(out.width, out.height), dst = img.data;
  for (let y = 0; y < out.height; y++) {
    const ry = ((y - top) / H) * rowsN, r = Math.min(rowsN - 1, Math.max(0, Math.floor(ry))), fr = ry - r;
    for (let x = 0; x < W; x++) {
      const cx = (x / W) * cols, c = Math.floor(cx), fc = cx - c, a = path[r], b = path[r + 1];
      const sy = (a[c] * (1 - fc) + a[c + 1] * fc) * (1 - fr) + (b[c] * (1 - fc) + b[c + 1] * fc) * fr;
      const o = (y * W + x) * 4, y1 = Math.floor(sy), f = sy - y1;
      if (y1 < 0 || y1 >= H - 1) { dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 255; continue; }
      const p = (y1 * W + x) * 4, q = p + W * 4;
      for (let k = 0; k < 3; k++) dst[o + k] = src[p + k] * (1 - f) + src[q + k] * f;
      dst[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return out;
}

export async function flatten(cv, detect, rounds = 2) {
  let worst = 0;
  let pieces = 7;
  for (let i = 0; i < rounds; i++) {
    const s = strips(cv, pieces), S = Math.max(cv.width, cv.height), points = [];
    for (const { poly } of await detect(s.canvas)) {
      const [a, b, c, d] = poly.map(pt);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.hypot(d[0] - a[0], d[1] - a[1]);
      if (len < 2 * h) continue; // too short to have a reliable direction
      const [x, y] = s.toPhoto((a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4);
      points.push({ x: (x - cv.width / 2) / S, y: (y - cv.height / 2) / S, slope: ((b[1] - a[1]) / (b[0] - a[0]) + (c[1] - d[1]) / (c[0] - d[0])) / 2, w: len / h });
    }
    const good = points.filter((p) => Math.abs(p.slope) < 0.6);
    if (good.length < 8) {
      if (pieces === 7) { pieces = 3; i--; continue; } // big print, so use wider strips
      if (good.length < 3) break;
    }
    const slopeAt = fit(good);
    worst = Math.max(...good.map((p) => Math.abs(slopeAt(p.x, p.y))));
    if (worst < 0.008) break; // already flat
    cv = bend(cv, slopeAt);
  }
  return { canvas: cv, worst };
}
