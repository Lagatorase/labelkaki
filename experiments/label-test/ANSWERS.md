# How the answer lists are made

For every photo id in the batch:

1. Look at the photo with `view.py`. Zoom into parts of the label until every character is certain. Do not guess from the typed text.
2. Decide `clear`: true only when the ingredient list is in the expected language, all of it is in the photo, and every ingredient can be read with certainty. Otherwise false, with a short `reason`.
3. Write `ingredients`: every ingredient exactly as printed, in order. Copy the printed characters, including any spelling mistake on the label.

Splitting rules:

- One entry per name. Split at commas, 、, slashes, colons and brackets, so 増粘剤(加工デンプン、キサンタン) becomes three entries: 増粘剤, 加工デンプン, キサンタン.
- Leave out percentages, amounts, headings such as 原材料名 or Ingredients, countries and places of origin such as (国内製造), and allergy statements such as 一部に乳成分を含む or "Contains milk".
- Keep words together when a name wraps onto the next line.
- E numbers count as names, for example INS 330 or E330.

For photos that are not clear, list what can be read with certainty. An empty list is fine.

The typed text in `data/sample.json` came from volunteers and is often wrong. Use it only as a hint of where to look. The photo decides.

Cases that came up while checking, applied to every language:

- その他, 其他, 기타 and "other" are not ingredients, leave them out.
- アミノ酸等 after 調味料 is its own entry.
- Handling notes such as 分別生産流通管理済み, and source notes such as 鶏肉由来, are left out.
- Headings of a sub-part, such as a sachet name, are left out, but what is inside it is listed.
- Older and newer forms of the same character, such as 麹 and 麴, count as equal.
