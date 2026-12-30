# Labelkaki design

## What it is and why

A free website for people in Singapore who buy Japanese, Korean and Chinese snacks and drinks and cannot read the back of the pack. They take a photo and get the ingredients in English, what each additive does, and for drinks an estimated Nutri-Grade. Yuka does this kind of thing in Europe and North America from barcodes, but it is not offered in Asia, and barcodes do not help when a product is missing from the database. Reading the label itself works for any product.

Success means real people use it on their own groceries, and the results are right often enough to trust.

## Must do

- Works in a phone browser. No app, no account.
- Languages: Japanese, Korean, Chinese and English, each only advertised if it reached 90% in the label test.
- Photos never leave the phone. The reading models run in the browser.
- Shows the printed text beside every result, so a wrong reading can be spotted.
- Says plainly when it does not know an ingredient.
- Drinks: sugar and saturated fat per 100 ml, and an estimated grade using the Health Promotion Board thresholds.
- Collects only anonymous counts, and feedback a person chooses to type.

## Must not do

- No health score, no "toxic" or "clean" wording, no advice on allergies, halal or medical conditions.
- No copying of the official Nutri-Grade mark or Yuka's look.
- No cost to run.

## Ways it could be built

1. Reading in the browser (chosen). Free at any number of users and private. Costs a one-time download of about 45 MB per language.
2. Reading on a server. Faster first visit, but costs money as it grows and photos leave the phone.
3. Paid vision service. Probably the best reading, but every photo costs money.

## Parts

- **Reader** (`src/reader`): photo in, lines of text out. Finds lines, follows their curve, reads them. Runs in a worker so the page stays usable.
- **Correction** (`src/text/correct.js`): fixes lookalike characters using known ingredient names.
- **Label parser** (`src/text/label.js`): finds the ingredient list and splits it into names, and finds sugar and fat in the nutrition table.
- **Dictionary** (`src/data`): names in four languages mapped to one English entry, with a plain explanation for additives.
- **Page** (`src/ui`): photo, progress, results, feedback.
- **Counter** (`worker`): one small Cloudflare Worker with a D1 database. Stores a daily total per event name, plus typed feedback. No addresses, no cookies, no photo or label text unless the person types it.

## Grade rule

From the Health Promotion Board figure, per 100 ml. The worse of the two decides.

| Grade | Sugar | Saturated fat |
|---|---|---|
| A | up to 1 g and no sweetener | up to 0.7 g |
| B | over 1 to 5 g | over 0.7 to 1.2 g |
| C | over 5 to 10 g | over 1.2 to 2.8 g |
| D | over 10 g | over 2.8 g |

Declared lactose and galactose are subtracted from sugar. If sugar is not printed, which is common on Japanese labels, no grade is shown and the page says why. If only saturated fat is missing, the grade is shown as "at best". A drink with 1 g of sugar or less and a sweetener is B.

## Left to the builder

Look and wording, within the rules above.
