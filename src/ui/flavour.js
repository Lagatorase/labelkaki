// each label language looks like its own snack: colours, drawn pack and example ingredients
import { el } from "./dom.js";

const EXAMPLES = {
  ja: [["砂糖", "Sugar"], ["香料", "Flavouring"], ["酸味料", "Acidulant", "adds sourness"], ["着色料", "Colour"]],
  zh: [["山楂", "Hawthorn"], ["白砂糖", "White sugar"], ["柠檬酸", "Citric acid", "adds sourness"]],
  en: [["Potatoes"], ["Maltodextrin"], ["E627", "Disodium guanylate", "boosts savoury taste"]],
  ko: [["원유", "Raw milk"], ["설탕", "Sugar"], ["카라기난", "Carrageenan", "thickens"]],
};
const root = document.documentElement;

export function flavour(lang) {
  const first = !document.getElementById("demo").childElementCount;
  if (!first && root.dataset.flavour === lang) return;
  root.dataset.flavour = lang;
  const pack = document.getElementById("pack");
  pack.src = `/packs/${lang}.svg`;
  document.getElementById("demo").replaceChildren(...EXAMPLES[lang].map(([printed, english, job]) =>
    el("p", { className: "pair" }, el("span", { lang }, printed), english ? el("b", {}, english) : null, job ? el("i", {}, job) : null)));
  // the phone's address bar follows the colour too
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(root).getPropertyValue("--tint").trim();
  if (!first && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    pack.animate([{ transform: "rotate(-14deg) scale(.86)" }, { transform: "rotate(-3deg) scale(1.03)", offset: .6 }, { transform: "rotate(-6deg)" }], { duration: 380, easing: "ease-out" });
}
