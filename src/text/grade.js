// estimates the Singapore Nutri-Grade of a drink from its published limits, per 100 ml
// https://www.hpb.gov.sg/healthy-living/food-and-beverage/nutri-grade/
const SUGAR = [["A", 1], ["B", 5], ["C", 10]];
const FAT = [["A", 0.7], ["B", 1.2], ["C", 2.8]];
const step = (value, limits) => (limits.find(([, max]) => value <= max + 1e-9) || ["D"])[0];

// sugar and satFat in g per 100 ml, satFat may be null. Returns null when there is no sugar figure
export function grade({ sugar, satFat, lactose = 0, sweetener = false }) {
  if (!Number.isFinite(sugar) || sugar < 0 || (Number.isFinite(satFat) && satFat < 0)) return null;
  let bySugar = step(Math.max(0, sugar - (lactose || 0)), SUGAR);
  // any sweetener rules out an A
  if (bySugar === "A" && sweetener) bySugar = "B";
  const byFat = Number.isFinite(satFat) ? step(satFat, FAT) : null;
  const final = byFat && byFat > bySugar ? byFat : bySugar;
  return { grade: final, bySugar, byFat, atBest: byFat === null && final !== "D" };
}
