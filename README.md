# Labelkaki

Take a photo of a Japanese, Chinese or English food label and get the ingredients in plain English, with what each additive is for. Free, no account, and the photo never leaves your device. Korean works too, as a beta.

**Try it: [labelkaki.pages.dev](https://labelkaki.pages.dev)**

*Kaki* is Singlish for a buddy.

<a href="https://labelkaki.pages.dev"><img src="docs/images/desktop.jpg" alt="Labelkaki home page: a drawn pack of Japanese melon soda beside its ingredients in English"></a>

<p>
<img src="docs/images/home.jpg" width="32%" alt="Phone home page with the same pack, four label languages and a red button to add a photo">
<img src="docs/images/result.jpg" width="32%" alt="Ingredients listed with the Japanese word above its English">
<img src="docs/images/grade.jpg" width="32%" alt="Drink grade estimate with editable sugar and saturated fat">
</p>

## What it does

- Reads the label in your browser, sideways and curved photos included
- Shows every ingredient next to the words printed on the pack, so mistakes are easy to spot
- Explains 281 additives and additive groups, with a source link when a food regulator or health body has something to say
- Estimates a drink's Nutri-Grade from the limits published in Singapore, with figures you can correct

It is **not for allergy, halal or medical decisions**. There is no health score, because labels do not say how much of each additive is inside.

## How well it reads

I set the rules and the pass mark (90%) [before the test](experiments/label-test/PROTOCOL.md), then ran it once on photos it had never seen.

| Clear photos | Photos | Ingredients | Read correctly |
|---|---|---|---|
| All | 157 | 2,367 | **93.9%** (95% range 91.2 to 96.0) |
| English | 45 | 679 | 98.2% |
| Japanese | 36 | 541 | 95.6% |
| Chinese | 44 | 472 | 95.1% |
| Korean | 32 | 675 | 87.4%, below the mark, so it is labelled an early version |

Reading is only the first step. The finished list on the page is stricter to score, because a name has to be split out exactly:

| Finished list, 80 clear photos not used for tuning | Ingredients listed exactly | Entries shown that are right |
|---|---|---|
| Japanese, Chinese and English (62 photos) | 90% | 85% |
| Korean (18 photos) | 67% | 79% |

Most of the misses are two names run together, or one wrong character. The printed words are always shown next to the English so you can check.

It took 2.0 seconds for the middle photo and 5.8 for the slowest, on a laptop. Phones are slower and I have not measured them.

The answers were written by Claude from each photo, not by a person, and this measures reading only. [Full results and limits](experiments/label-test/RESULTS.md).

## How it works

```mermaid
flowchart LR
  A[Photo] --> B[Find text lines]
  B --> C[Straighten curved lines]
  C --> D[Read characters]
  D --> E[Fix lookalikes]
  E --> F[Find the ingredient list]
  F --> G[Look up names]
  E --> H[Find sugar and fat]
  G --> I[Result page]
  H --> I
```

1. **Find and read** (`src/reader`). Two small PaddleOCR models run in a web worker through ONNX Runtime. The ready-made browser package cuts text out as rectangles, which mixed up neighbouring lines on bottles and bags, so I wrote my own step that follows each line's curve. That took my development photos from 68% to 95%.
2. **Fix lookalikes** (`src/text/correct.js`). 加エ becomes 加工 when that makes a known ingredient. Numbers and chemical letters are never changed.
3. **Find the list** (`src/text/label.js`). Handles lists under a heading, beside it in a table, or with the heading outside the photo.
4. **Look up** (`src/text/lookup.js`). About 4,400 names. A name made of known parts, like 南瓜粉, is translated part by part and marked as such.
5. **Grade drinks** (`src/text/nutrition.js`, `grade.js`).

The site is static files on Cloudflare Pages. One small function keeps anonymous daily totals and typed feedback in a D1 database.

## Run it

Needs Node 22.

```sh
npm install
npm run setup   # downloads the reading models, 45 MB, and checks them
npm run dev     # http://localhost:5210
npm test
```

To publish your own copy, run `npx wrangler d1 create labelkaki` and `npx wrangler pages project create labelkaki`, put your database id in `wrangler.jsonc` and your account id in `scripts/deploy.mjs`, run `npx wrangler d1 execute labelkaki --remote --file worker/schema.sql`, then `npm run deploy`.

## Help fix a name

Wrong or missing translations are the most useful thing to report. [Open an issue](https://github.com/Lagatorase/labelkaki/issues/new) with the printed name and what it should be. The tables are in `data/terms`, and `python scripts/build_dictionary.py` rebuilds the site's copy.

## Licence

Code: MIT. Ingredient names and test answers: Open Database License, because they contain data from [Open Food Facts](https://openfoodfacts.org). Models: Apache 2.0, from [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR). Details in [NOTICES.md](NOTICES.md).
