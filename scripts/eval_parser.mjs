// how well the whole chain finds and names ingredients, using saved reader output from the label test
// node scripts/eval_parser.mjs a|b|all [lang|all] [show] [tag]
import fs from "node:fs";
import { analyse, makeTools } from "../src/text/analyse.js";

const [half = "all", only = "all", show = 0, tag = "ship"] = process.argv.slice(2);
const dir = "experiments/label-test/", read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const answers = read(dir + "results/answers.json"), additives = read("src/data/additives.json");
const norm = (s) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replaceAll("麴", "麹");
const all = { hit: 0, want: 0, right: 0, got: 0 }, main = { ...all };
for (const lang of only === "all" ? ["ja", "ko", "zh", "en"] : [only]) {
  const tools = makeTools(read(`src/data/${lang}.json`), additives, lang), out = read(`${dir}out/test_${lang}_${tag}-1600-0.3-2.5.json`);
  let hit = 0, want = 0, got = 0, right = 0, none = 0, n = 0, named = 0;
  const bad = [];
  Object.keys(out).sort().forEach((id, i) => {
    const a = answers[id];
    if (!a?.clear || (half === "a" && i % 2) || (half === "b" && !(i % 2))) return;
    n++;
    const list = analyse(out[id].items, lang, tools).names, names = list.map((x) => norm(x.printed)), truth = a.ingredients.map(norm).filter(Boolean);
    const found = truth.filter((t) => names.includes(t)), ok = names.filter((x) => truth.includes(x));
    if (!names.length) none++;
    hit += found.length; want += truth.length; right += ok.length; got += names.length; named += list.filter((x) => x.english).length;
    bad.push([found.length - truth.length - (names.length - ok.length), id, `${found.length}/${truth.length}`, "MISSED " + truth.filter((t) => !names.includes(t)).join(" "), "EXTRA " + names.filter((x) => !truth.includes(x)).join(" ")]);
  });
  for (const t of lang === "ko" ? [all] : [all, main]) { t.hit += hit; t.want += want; t.right += right; t.got += got; }
  const pc = (x, y) => ((x / y) * 100).toFixed(1) + "%";
  console.log(lang, "photos", n, "| listed exactly", pc(hit, want), "| of what is shown, correct", pc(right, got), "| shown in English", pc(named, got), "| nothing found", none);
  for (const b of bad.sort((x, y) => x[0] - y[0]).slice(0, +show)) console.log("  ", b.slice(1).join(" | ").slice(0, 330));
}
for (const [name, t] of [["all four", all], ["without Korean", main]]) console.log(name, "listed", ((t.hit / t.want) * 100).toFixed(1) + "%", "correct among shown", ((t.right / t.got) * 100).toFixed(1) + "%");
