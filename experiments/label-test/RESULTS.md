# Label test results, 31 December 2026

**Passed.** 93.9% of 2,367 ingredients on 157 clear photos were read correctly (95% range 91.2% to 96.0%, by photo). The pass mark was 90%.

| Clear photos | Photos | Ingredients | Before correction | After correction | 95% range |
|---|---|---|---|---|---|
| All | 157 | 2,367 | 92.7% | **93.9%** | 91.2% to 96.0% |
| English | 45 | 679 | 98.2% | 98.2% | 97.3% to 99.0% |
| Japanese | 36 | 541 | 93.5% | 95.6% | 93.7% to 97.1% |
| Chinese | 44 | 472 | 94.9% | 95.1% | 92.7% to 97.3% |
| Korean | 32 | 675 | 84.9% | 87.4% | 78.7% to 93.6% |

- **Korean did not reach 90%**, so it is marked as an early version on the site and not counted as supported.
- Photos that were not clear (glare, blur, cut off, wrong language): 84.8% of 706 readable ingredients on 32 photos.
- Every ingredient was right on 89 of the 157 clear photos.
- Time in a real browser on a laptop (Chromium, 4 processor threads, no graphics card), for all 210 photos: middle 2.0 s, 95th percentile 4.7 s, slowest 5.8 s, after a one-time model download. Phones will be slower and were not measured.

## After the test: the finished list

The pass mark was about reading. What people see is the list after splitting, which I measured later with `scripts/eval_parser.mjs`. A name counts only when it is split out exactly, with no wrong character. The clear photos were halved: I looked at mistakes in one half (77 photos) to improve the splitting, and only counted the other half (80 photos).

| Half not used for tuning | Photos | Ingredients listed exactly | Entries shown that are right |
|---|---|---|---|
| Japanese | 17 | 92.4% | 88.5% |
| Chinese | 22 | 87.8% | 81.9% |
| English | 23 | 90.3% | 85.2% |
| Korean | 18 | 66.5% | 79.4% |

These photos were already part of the reading test, so this is not a completely fresh set.

## After the test: the version on the site

The reader may only output characters it has been given for each language. The first list came from ingredient names, so it lacked 飽 and others needed for nutrition tables. I added those and read all 210 photos again to check that nothing broke. Reading came out at 94.2% overall (Chinese 96.4%, the others unchanged). The site quotes the first, lower result.

## Limits of this test

- The answers were written by Claude looking at each photo, not by a person. Claude did not see the reader's output while doing it. 12 random answers were looked at a second time by Claude and all agreed.
- A name counts as read if it appears anywhere in the text, so this measures reading, not splitting the list or translating it. Very short names can match by chance.
- Photos come from Open Food Facts volunteers and many are already cropped to the ingredient list.
- Photos are listed in `results/answers.json` by product code, and can be downloaded again with `fetch_labels.py`.

## Credit

Photos and typed ingredient text: Open Food Facts contributors, https://openfoodfacts.org. Photos are CC BY-SA 3.0. The database is under the Open Database License, and the files made from it here (`results/answers.json`, `browser/words.json`) are shared under the same licence.
