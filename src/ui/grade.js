// the drink grade panel. Figures are filled in from the photo and stay editable, because one misread digit changes the grade
import { grade } from "../text/grade.js";
import { el } from "./dom.js";

const HOW = {
  A: "1 g of sugar or less and no sweetener, and 0.7 g of saturated fat or less",
  B: "up to 5 g of sugar and 1.2 g of saturated fat",
  C: "up to 10 g of sugar and 2.8 g of saturated fat",
  D: "more than 10 g of sugar or more than 2.8 g of saturated fat",
};

export function gradePanel(nutrition, { sweetener, unknown }, lang, onGrade) {
  const n = nutrition || { unsure: {} };
  const field = (label, value, unit, doubt) => {
    const input = el("input", { type: "number", min: "0", step: "any", inputMode: "decimal", value: value ?? "" });
    return [input, el("label", {}, label, el("span", { className: "unit" }, input, unit), doubt ? el("small", {}, `The photo reads "${doubt}", which is not certain`) : null)];
  };
  const [sugar, sugarBox] = field("Sugar", n.sugar, "g", n.unsure.sugar), [fat, fatBox] = field("Saturated fat", n.satFat, "g", n.unsure.satFat);
  const [size, sizeBox] = field("These figures are for", n.size, "ml");
  const [milk, milkBox] = field("Of the sugar, lactose", n.lactose, "g", n.unsure.lactose);
  const sweet = el("input", { type: "checkbox", checked: sweetener });
  const out = el("div", { className: "verdict", role: "status" });
  const num = (i) => (i.value.trim() === "" ? null : Number(i.value));

  const update = () => {
    const per = num(size), s = num(sugar), f = num(fat), k = per > 0 ? 100 / per : NaN;
    const g = s === null ? null : grade({ sugar: s * k, satFat: f === null ? null : f * k, lactose: (num(milk) || 0) * k, sweetener: sweet.checked });
    if (!g) {
      out.replaceChildren(el("p", {}, s === null
        ? lang === "ja" && !n.unsure.sugar ? "No sugar figure found. Many Japanese labels only print carbohydrate (炭水化物), which is not the same. If yours prints 糖類, type that figure in." : "Type in the sugar figure from the label to see the grade."
        : "Type how many ml the figures are for. It is usually printed at the top of the table."));
      return;
    }
    // an unread name could be a sweetener, which would rule out an A
    const maybeSweet = g.grade === "A" && unknown && !sweet.checked;
    const why = [g.atBest ? "Saturated fat is missing, and it could lower the grade." : "", maybeSweet ? "Some ingredients were not recognised. If one is a sweetener, the grade is B." : ""].filter(Boolean).join(" ");
    out.replaceChildren(
      el("p", { className: "scale", "aria-hidden": "true" }, ["A", "B", "C", "D"].map((x) => el("span", { className: x === g.grade ? "here" : "" }, x))),
      el("p", {}, el("strong", {}, `Estimated Nutri-Grade: ${g.grade}${why ? " at best" : ""}.`), ` Per 100 ml, ${g.grade} means ${HOW[g.grade]}. ${why}`));
  };
  const form = el("form", { className: "figures", onsubmit: (e) => e.preventDefault(), oninput: update }, sugarBox, fatBox, sizeBox, n.lactose !== null && n.lactose !== undefined ? milkBox : null, el("label", { className: "check" }, sweet, "Contains a sweetener"));
  update();
  let counted = false;
  const read = n.sugar != null || n.satFat != null;
  return el("details", { className: "drink", ontoggle: (e) => { if (e.target.open && !counted) { counted = true; onGrade(); } } },
    el("summary", {}, "Is it a drink? Estimate its Nutri-Grade"),
    read ? el("p", { className: "hint" }, "Check these against the label first. One misread digit changes the grade.") : null,
    form, out,
    el("p", { className: "hint" }, "Our own estimate from the ", el("a", { href: "https://www.hpb.gov.sg/healthy-living/food-and-beverage/nutri-grade/" }, "limits published in Singapore"), ", not an official grade. It does not cover alcohol or special purpose food."));
}
