import test from "node:test";
import assert from "node:assert/strict";
import { grade } from "../src/text/grade.js";
const g = (sugar, satFat = 0, more = {}) => grade({ sugar, satFat, ...more })?.grade;

test("sugar limits fall on the published side", () => {
  assert.deepEqual([0, 1, 1.1, 5, 5.1, 10, 10.1].map((s) => g(s)), ["A", "A", "B", "B", "C", "C", "D"]);
});
test("saturated fat limits fall on the published side", () => {
  assert.deepEqual([0.7, 0.8, 1.2, 1.3, 2.8, 2.9].map((f) => g(0, f)), ["A", "B", "B", "C", "C", "D"]);
});
test("the worse of the two decides", () => { assert.equal(g(3, 2), "C"); assert.equal(g(11, 0), "D"); });
test("a sweetener turns an A into a B and changes nothing else", () => {
  assert.equal(g(0, 0, { sweetener: true }), "B"); assert.equal(g(7, 0, { sweetener: true }), "C");
});
test("declared lactose is taken off", () => assert.equal(g(5.5, 0, { lactose: 5 }), "A"));
test("no fat figure is an at-best grade, but a D stays a D", () => {
  assert.equal(grade({ sugar: 3, satFat: null }).atBest, true); assert.equal(grade({ sugar: 12, satFat: null }).atBest, false);
});
test("no sugar figure means no grade", () => { assert.equal(grade({ sugar: null, satFat: 1 }), null); assert.equal(grade({ sugar: NaN }), null); });
