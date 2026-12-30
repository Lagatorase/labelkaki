import test from "node:test";
import assert from "node:assert/strict";
import { findNutrition } from "../src/text/nutrition.js";
// builds reader-like pieces from rows of [x, text]
const page = (...rows) => rows.flatMap((r, i) => r.map(([x, text]) => ({ text, left: [x, i * 0.05], right: [x + text.length * 0.012, i * 0.05], h: 0.03 })));

test("English two column table takes the per 100 ml column", () => {
  const n = findNutrition(page([[0.4, "Per Serving (250ml)"], [0.7, "Per 100ml"]], [[0, "Saturated fat"], [0.45, "2.0g"], [0.72, "0.8g"]], [[0, "Total Sugars"], [0.45, "26.5g"], [0.72, "10.6g"]]), "en");
  assert.equal(n.sugar, 10.6); assert.equal(n.satFat, 0.8); assert.equal(n.liquid, true);
});
test("Chinese table with no saturated fat row", () => {
  const n = findNutrition(page([[0, "项目"], [0.4, "每100毫升"], [0.7, "NRV%"]], [[0, "碳水化合物"], [0.4, "4.5克"], [0.7, "2%"]], [[0, "-糖"], [0.4, "4.5克"]]), "zh");
  assert.equal(n.sugar, 4.5); assert.equal(n.satFat, null);
});
test("Taiwanese table in 公克", () => {
  const n = findNutrition(page([[0.3, "每份 250毫升"], [0.6, "每100毫升"]], [[0, "飽和脂肪"], [0.3, "0公克"], [0.6, "0公克"]], [[0, "糖"], [0.3, "20公克"], [0.6, "8公克"]]), "zh");
  assert.equal(n.sugar, 8); assert.equal(n.satFat, 0);
});
test("Korean text in one run, where g was read as 9", () => {
  const n = findNutrition(page([[0, "100mL당45 kcal"]], [[0, "나트륨 30mg 2%"], [0.3, "탄수화물10g 3%"], [0.6, "당류99 9%"]], [[0, "트랜스지방0g 포화지방 0g 0%"]]), "ko");
  assert.equal(n.sugar, null); assert.equal(n.unsure.sugar, "99"); assert.equal(n.satFat, 0); assert.equal(n.size, 100);
});
test("Japanese per bottle keeps the printed figure and its size", () => {
  const n = findNutrition(page([[0, "栄養成分表示 1本(500ml)当たり"]], [[0, "炭水化物 50g 糖類 40g"]]), "ja");
  assert.equal(n.sugar, 40); assert.equal(n.size, 500);
});
test("Japanese carbohydrate alone is not sugar", () => {
  assert.equal(findNutrition(page([[0, "100mlあたり 糖質 5g 炭水化物 5g"]]), "ja"), null);
});
test("no printed amount leaves the size blank", () => {
  const n = findNutrition(page([[0, "Sugars 12g"]]), "en");
  assert.equal(n.sugar, 12); assert.equal(n.size, null);
});
test("percentages, sugar alcohols and unsaturated fat are not amounts of sugar or saturated fat", () => {
  assert.equal(findNutrition(page([[0, "Per 100g"]], [[0, "Unsaturated fat"], [0.4, "5g"]], [[0, "Sugar alcohol"], [0.4, "3g"]], [[0, "No sugar added"]]), "en"), null);
});
test("milligrams become grams", () => assert.equal(findNutrition(page([[0, "Per 100ml"]], [[0, "Sugars"], [0.3, "500mg"]]), "en").sugar, 0.5));

test("19 with the unit in the row name stays 19", () => {
  const n = findNutrition(page([[0, "Per 100ml"]], [[0, "Saturated fat (g)"], [0.5, "0"]], [[0, "Sugars (g)"], [0.5, "19"]]), "en");
  assert.equal(n.sugar, 19); assert.equal(n.satFat, 0);
});
test("19 with no unit anywhere is left for the person to check", () => {
  const n = findNutrition(page([[0, "Per 100ml"]], [[0, "Sugars"], [0.5, "19"]]), "en");
  assert.equal(n.sugar, null); assert.equal(n.unsure.sugar, "19");
});
test("pack size is not the serving size", () => {
  const n = findNutrition(page([[0, "内容量 1000ml"]], [[0, "コップ1杯(200ml)当たり"]], [[0, "糖類 18g"]]), "ja");
  assert.equal(n.size, 200); assert.equal(n.sugar, 18);
});
test("two columns read as one piece still give the per 100 ml figure", () => {
  const n = findNutrition(page([[0.4, "Per serving (50ml)"], [0.75, "Per 100ml"]], [[0, "Sugars"], [0.45, "4.0g"], [0.78, "8.0g"]], [[0, "Saturated fat 0.2g 0.4g"]]), "en");
  assert.equal(n.sugar, 8);
});
