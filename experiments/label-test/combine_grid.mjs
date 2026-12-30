// tries ways of combining sizes on the development photos: node combine_grid.mjs ja ko
import fs from "node:fs";
import { combine } from "./browser/combine.js";
const setups = {
  f1200: [[1200, .3]], f1800: [[1800, .3]], f2600: [[2600, .3]], g1200: [[1200, .7]], g1800: [[1800, .7]], g2600: [[2600, .7]],
  p2: [[1200, .3], [1800, .3]], q2: [[1200, .3], [2600, .3]], q3: [[1200, .3], [1800, .3], [2600, .3]], r2: [[1200, .3], [2600, .7]], fall: null };
const old = {
  s800: [[800, .3]], s1200: [[1200, .3]], s1800: [[1800, .3]], s2600: [[2600, .3]], h800: [[800, .7]], h1200: [[1200, .7]], h1800: [[1800, .7]], h2600: [[2600, .7]],
  c2: [[1200, .7], [2600, .3]], c3: [[800, .7], [1200, .7], [1800, .7]], c4: [[800, .7], [1200, .3], [1800, .7], [2600, .3]], h4: [[800, .7], [1200, .7], [1800, .7], [2600, .7]], all: null,
};
for (const lang of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(`out/dev_${lang}_scales2.json`));
  for (const [name, want] of Object.entries(setups)) {
    const out = {};
    for (const [id, v] of Object.entries(d)) {
      const p = v.passes.filter((x) => !want || want.some(([s, t]) => x.size === s && x.thresh === t));
      out[id] = { lines: combine(p).map((x) => x.text), seconds: +p.reduce((s, x) => s + x.seconds, 0).toFixed(1) };
    }
    fs.writeFileSync(`out/dev_${lang}_${name}.json`, JSON.stringify(out));
  }
}
