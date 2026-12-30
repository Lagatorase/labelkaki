import test from "node:test";
import assert from "node:assert/strict";
import { makeCorrector } from "./browser/correct.js";

const ja = makeCorrector(["加工デンプン", "乳化剤", "クエン酸", "クエン酸Na", "ビタミンB2", "クリームチーズ", "砂糖", "食塩", "大麦粉"], "ja");
const en = makeCorrector(["sugar", "palm oil", "sucralose", "maltodextrin"], "en");

test("fixes lookalike characters", () => assert.equal(ja(["加エデンプン、乳化剂"]), "加工デンプン、乳化剤"));
test("fixes a name split over two lines", () => assert.equal(ja(["砂糖、クリームチ", "ース、食塩"]), "砂糖、クリームチーズ、食塩"));
test("never turns one real ingredient into another", () => {
  for (const t of ["クエン酸K", "ビタミンB1", "大豆粉", "黒砂糖"]) assert.equal(ja([t]), t);
  assert.equal(en(["sucrose"]), "sucrose");
});
test("fixes one slip in a long English name", () => assert.equal(en(["Ingredients: Maltodextrln, sugar"]), "Ingredients: maltodextrin, sugar"));
test("keeps amounts", () => assert.equal(ja(["乳化剂10%"]), "乳化剤10%"));
test("fixes a name stuck to other text", () => assert.equal(ja(["デキストリン乳化剂内容量"]), "デキストリン乳化剤内容量"));
test("keeps traditional Chinese as printed", () => assert.equal(makeCorrector(["碳酸盐类"], "zh")(["碳酸鹽類"]), "碳酸鹽類"));
const ko = makeCorrector(["팜올레인유", "우유", "두유", "엿기름", "정제소금"], "ko");
test("fixes one wrong part in a Korean letter", () => assert.equal(ko(["팔올레인유,옛기름"]), "팜올레인유,엿기름"));
test("keeps milk and soy milk apart", () => { for (const t of ["우유", "두유", "주유"]) assert.equal(ko([t]), t); });
const br = makeCorrector(["パン酵母", "食塩", "イーストフード", "乳製品"], "ja");
test("splits names when the comma at a line end was not read", () => assert.equal(br(["乳製品", "バン酵母、食塩"]), "乳製品、パン酵母、食塩"));
test("corrects a name before a heading on the next line", () => assert.equal(br(["食塩、イーストラード", "原材料名"]), "食塩、イーストフード、原材料名"));
