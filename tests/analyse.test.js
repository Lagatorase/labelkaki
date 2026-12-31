// the whole chain from reader output to the list on the page. Most of these were real bugs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyse, makeTools } from "../src/text/analyse.js";

const json = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const additives = json("additives"), tools = {};
const run = (lang, ...rows) => {
  tools[lang] ||= makeTools(json(lang), additives, lang);
  const items = rows.flatMap((r, i) => (typeof r === "string" ? [[0.05, r]] : r).map(([x, text, score = 0.95]) => ({ text, score, left: [x, i * 0.05], right: [x + text.length * 0.012, i * 0.05], h: 0.03 })));
  return analyse(items, lang, tools[lang]);
};
const printed = (r) => r.names.map((n) => n.printed), english = (r) => r.names.map((n) => n.english);

test("Korean acids and sweeteners in brackets are kept, origins are not", () => {
  const r = run("ko", "원재료명 정제수,설탕(호주산),산도조절제(구연산),감미료(수크랄로스,사과산)", "내용량 340ml");
  for (const x of ["구연산", "수크랄로스", "사과산"]) assert.ok(printed(r).includes(x), x);
  assert.ok(!printed(r).includes("호주산")); assert.equal(r.sweetener, true);
});
test("fortifiers, preparations and footnotes do not end the list", () => {
  assert.ok(printed(run("zh", "配料:水,白砂糖,营养强化剂(维生素C),三氯蔗糖,柠檬酸", "净含量:500毫升")).includes("三氯蔗糖"));
  assert.ok(printed(run("en", "Ingredients: water, fruit preparation (sugar, mango), nutritional yeast, salt")).includes("salt"));
  assert.ok(printed(run("ja", "原材料名 砂糖、有機大豆※、食塩/甘味料(ステビア)、香料", "内容量 100g")).includes("香料"));
});
test("a nutrition table beside the list stays out of it, and the list stays out of the figures", () => {
  const r = run("en", [[0.05, "Ingredients: Water,"], [0.65, "Energy 45kcal"]], [[0.05, "sugar, citric acid,"], [0.65, "Fat 0.5g"]], [[0.05, "flavouring, sucralose."], [0.65, "Sugars 12g"]], [[0.65, "Per 100ml"]]);
  assert.deepEqual(printed(r).map((x) => x.toLowerCase()), ["water", "sugar", "citric acid", "flavouring", "sucralose"]);
  assert.equal(r.nutrition.sugar, 12); assert.equal(r.nutrition.size, 100);
});
test("mono- and diglycerides survive correction", () => {
  for (const c of [",", "，", "、"]) assert.ok(run("zh", `配料:水,食品添加剂(单${c}双甘油脂肪酸酯,柠檬酸)`).names.some((n) => n.code === "E471"), c);
});
test("a correction never turns one chemical into another", () => {
  const e = english(run("en", "Ingredients: water, potassium nitrate, calcium sulphite, vitamin K2, salt")).join().toLowerCase();
  assert.ok(!/citrate|sulphate|b2/.test(e), e);
  assert.ok(!english(run("ko", "원재료명 정제수,구연산칼슘,설탕")).join().includes("otassium"));
});
test("a corrected spelling is marked", () => {
  const r = run("ja", "原材料名 砂糖、加エデンプン、食塩");
  assert.equal(r.names.find((n) => n.printed === "加工デンプン").corrected, true);
  assert.equal(r.names.find((n) => n.printed === "砂糖").corrected, false);
});
test("the same name inside a bracket and outside it are both listed", () => {
  assert.equal(printed(run("ja", "原材料名 チョコレート(砂糖、カカオマス)、小麦粉、砂糖、食塩")).filter((x) => x === "砂糖").length, 2);
});
test("only the origin is removed from a bracket", () => {
  const p = printed(run("ja", "原材料名 植物油脂(パーム油、大豆油、国内製造)、甘味料(スクラロース、アセスルファムK、大豆由来)"));
  for (const x of ["パーム油", "大豆油", "スクラロース", "アセスルファムK"]) assert.ok(p.includes(x), x);
  assert.ok(!p.includes("国内製造") && !p.includes("大豆由来"));
});
test("a blurry line inside the list is reported", () => {
  assert.equal(run("en", "Ingredients: water, sugar,", [[0.05, "c?t#c ac!d, sa1t,", 0.2]], "flavouring, salt").unclear, 1);
});
test("sweetener numbers, water and code brackets are understood", () => {
  const r = run("en", "Ingredients: water, sweetener (960a, E952), raising agent E500(ii), mono and diglycerides, sugar and salt");
  assert.equal(r.names.filter((n) => n.kind === "sweetener").length, 3);
  assert.ok(!printed(r).includes("ii"));
  assert.ok(r.names.some((n) => n.code === "E471"), printed(r).join("|"));
  assert.ok(printed(r).includes("salt"));
  assert.equal(run("zh", "配料:水,盐,糖").names.every((n) => n.english), true);
});
test("text without any known name is not a list", () => assert.equal(run("en", "HELLO", "www.example.com").names.length, 0));
test("a product with one ingredient still gives a list", () => assert.deepEqual(printed(run("en", "Ingredient: 100% Sunflower Seed Oil")), ["Sunflower Seed Oil"]));
test("a Chinese heading split over two pieces is found", () => assert.ok(printed(run("zh", "配", "料:新鲜马铃薯,棕榈油")).includes("棕榈油")));
test("names stuck together by an unread comma or slash are separated", () => {
  assert.deepEqual(printed(run("ja", "原材料名 砂糖、食塩乳化剤")), ["砂糖", "食塩", "乳化剤"]);
  assert.ok(printed(run("ja", "原材料名 砂糖、植物油脂、ノ香料")).includes("香料"));
});
test("a factory allergy notice is never listed as an ingredient", () => {
  assert.deepEqual(printed(run("zh", "配料:糖、水、薄荷脂", "生產此食品的廠房亦處理大豆類、奶類及蛋類製品")), ["糖", "水", "薄荷脂"]);
  assert.deepEqual(printed(run("zh", "配料:糖、水、薄荷脂生產此食品的廠房亦處理大豆類", "奶類及蛋類製品")), ["糖", "水", "薄荷脂"]);
  assert.deepEqual(printed(run("ja", "原材料名 砂糖、食塩", "同じ工場で卵、乳を含む製品を製造")), ["砂糖", "食塩"]);
  assert.deepEqual(printed(run("en", "Ingredients: Sugar, Salt.", "Made on a line that also handles milk, soy")), ["Sugar", "Salt"]);
});
