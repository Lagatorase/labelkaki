import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { findSection, splitNames } from "../src/text/label.js";
import { makeLookup } from "../src/text/lookup.js";
const dict = (l) => makeLookup(JSON.parse(fs.readFileSync(new URL(`../src/data/${l}.json`, import.meta.url))));
const page = (...rows) => rows.map((text, i) => ({ text, left: [0.05, i * 0.05], right: [0.9, i * 0.05], h: 0.03 }));
const names = (text, lang) => splitNames(text, lang).map((n) => n.printed);

test("Japanese list stops at the next field and drops allergen notes", () => {
  const s = findSection(page("名称 清涼飲料水", "原材料名 果糖ぶどう糖液糖(国内製造)、", "緑茶/ビタミンC、(一部に大豆を含む)", "内容量 500ml"), "ja");
  assert.deepEqual(names(s.join(""), "ja"), ["果糖ぶどう糖液糖", "緑茶", "ビタミンC"]);
});
test("Korean list drops origins and allergen notes", () => {
  const s = findSection(page("원재료명 정제수,설탕(호주산),구연산", "우유,대두 함유", "내용량 340ml"), "ko");
  assert.deepEqual(names(s.join(","), "ko"), ["정제수", "설탕", "구연산"]);
});
test("Chinese list keeps the comma inside mono- and diglycerides", () => {
  const s = findSection(page("配料:水,白砂糖,食品添加剂(单,双甘油脂肪酸酯,柠檬酸)", "净含量:500毫升"), "zh");
  assert.deepEqual(names(s.join(""), "zh"), ["水", "白砂糖", "食品添加剂", "单,双甘油脂肪酸酯", "柠檬酸"]);
});
test("English list drops amounts and splits brackets", () => {
  const s = findSection(page("Ingredients: Wheat flour (62%), sugar,", "raising agents (E500(ii), E503), salt.", "Contains: wheat"), "en");
  assert.deepEqual(names(s.join(" "), "en"), ["Wheat flour", "sugar", "raising agents", "E500(ii)", "E503", "salt"]);
});
test("front of a pack gives no list", () => {
  assert.equal(findSection(page("おいしい", "緑茶", "500ml"), "ja", dict("ja")), null);
});
test("a list with no heading in the photo is still found", () => {
  const s = findSection(page("Delicious!", "water, sugar, citric acid, salt", "www.example.com"), "en", dict("en"));
  assert.match(s.join(""), /citric acid/);
});
test("known names, E numbers and joined names are translated", () => {
  assert.equal(dict("ja")("砂糖").english, "Sugar");
  assert.equal(dict("ko")("정제수").code, null);
  assert.equal(dict("zh")("柠檬酸").code, "E330");
  assert.equal(dict("en")("Citric Acid").code, "E330");
  assert.equal(dict("en")("INS 330").code, "E330");
  assert.equal(dict("en")("E500(ii)").code, "E500");
  assert.equal(dict("zh")("南瓜粉").english, "Pumpkin powder");
  assert.equal(dict("zh")("甲乙丙丁戊"), null);
});
