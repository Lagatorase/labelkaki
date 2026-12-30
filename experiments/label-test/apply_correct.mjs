// writes corrected copies of the browser results: node apply_correct.mjs dev f
import fs from "node:fs";
import { makeCorrector } from "./browser/correct.js";

const [split, tag] = process.argv.slice(2);
const words = JSON.parse(fs.readFileSync("browser/words.json", "utf8"));
for (const lang of ["ja", "ko", "zh", "en"]) {
  const f = `out/${split}_${lang}_${tag}.json`;
  if (!fs.existsSync(f)) continue;
  const fix = makeCorrector(words[lang], lang);
  const d = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const v of Object.values(d)) v.lines = [fix(v.lines)];
  fs.writeFileSync(`out/${split}_${lang}_${tag}-fixed.json`, JSON.stringify(d));
}
