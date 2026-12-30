// joins readings of the same photo at several sizes: every spot on the label keeps its most confident reading

function area(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}

// overlap of two tilted boxes, cutting one by each edge of the other
function shared(a, b) {
  let out = a;
  for (let i = 0; i < b.length && out.length; i++) {
    const p = b[i], q = b[(i + 1) % b.length], next = [];
    const side = (v) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]);
    for (let j = 0; j < out.length; j++) {
      const u = out[j], v = out[(j + 1) % out.length], su = side(u), sv = side(v);
      if (su >= 0) next.push(u);
      if (su * sv < 0) { const t = su / (su - sv); next.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]); }
    }
    out = next;
  }
  return out.length > 2 ? Math.abs(area(out)) : 0;
}

const shape = (x) => {
  const [a, b, c, d] = x.poly;
  // the detector pads its boxes, so only the middle 60% of the height is compared
  const mix = (m, n, t) => [m[0] + (n[0] - m[0]) * t, m[1] + (n[1] - m[1]) * t];
  let core = [mix(a, d, 0.2), mix(b, c, 0.2), mix(b, c, 0.8), mix(a, d, 0.8)];
  if (area(core) < 0) core = core.reverse();
  return { ...x, core, size: Math.abs(area(core)), left: [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], right: [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], h: Math.hypot(a[0] - d[0], a[1] - d[1]) };
};

export function combine(passes, { minScore = 0.5, overlap = 0.4, power = 4 } = {}) {
  const all = passes.flatMap((p, pass) => p.items.map((x) => ({ ...x, pass }))).filter((x) => x.text.trim() && x.score >= minScore).map(shape);
  // long confident lines first, a long line read well says more than a short one
  const worth = (x) => x.score ** power * Math.log2(2 + x.text.length);
  all.sort((a, b) => worth(b) - worth(a));
  const kept = [];
  // only compared between passes, because one pass never marks the same line twice
  for (const x of all) if (!kept.some((k) => k.pass !== x.pass && shared(k.core, x.core) > overlap * Math.min(k.size, x.size))) kept.push(x);
  return order(kept);
}

// reading order: a piece continues a row when it starts where the row's last piece was heading
export function order(items) {
  const rows = [];
  for (const x of items.map((i) => (i.left ? i : shape(i))).sort((a, b) => a.left[0] - b.left[0])) {
    let best = null, gap = Infinity;
    for (const r of rows) {
      const last = r[r.length - 1];
      const dy = Math.abs(last.right[1] - x.left[1]);
      if (x.left[0] > last.right[0] - 0.5 * x.h && dy < 0.5 * Math.min(last.h, x.h) && dy < gap) { best = r; gap = dy; }
    }
    if (best) best.push(x); else rows.push([x]);
  }
  return rows.sort((a, b) => a[0].left[1] - b[0].left[1]).flat();
}
