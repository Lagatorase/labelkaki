# Label reading test: rules

Written before any label was read by the models. Changes after that point are listed at the bottom.

## Question

Can models small enough to run in a browser read the ingredient list on a real photo of an Asian food label?

## Photos

- Source: Open Food Facts, products with an ingredients photo and typed ingredients in Japanese, Korean, Chinese or English (English from products sold in Singapore).
- Taken from the Open Food Facts bulk export of 28 Dec 2026, picked at random with a fixed seed. Not picked by how they look.
- At least 100 test photos, about 25 or more for each language where enough exist.
- A separate development set of about 5 per language is used to choose settings. The test set is run once with the final settings.

## Clear or not clear

Each photo is judged before the models read it, without seeing model output. The judging is done by Claude (a large vision model) looking at the photo, not by a person, so the answers can contain mistakes of their own. A photo is clear when:

1. the ingredient list is in the expected language and all of it is in the photo
2. every ingredient can be read at full size

Photos that are not clear are still run and reported separately. They do not count towards the pass mark.

## Correct answers

The typed Open Food Facts text is often incomplete or wrong, so each list is checked against the photo by Claude and corrected. This is also done without seeing model output, and I re-check a random part of it.

## Scoring

- The list is split into single ingredients. Spaces, punctuation, full-width forms, letter case and percentages are ignored.
- An ingredient is correct when it appears in the text the model read with no more than 1 wrong character per 10. Names under 10 characters must match exactly.

The website will correct common misreadings before showing anything, such as 加エ to 加工, using a list of ingredient names from products that are not in this test. The pass mark uses the corrected text, because that is what users see. The score before correction is reported next to it.

Known weakness: a very short name such as 塩 can match inside a longer one such as 食塩, which makes the score slightly kind.

## Pass mark

- At least 90% of ingredients correct across all clear test photos, and
- under 15 seconds per photo in a real browser on this PC, after the models have loaded.

If either fails, I stop building the label scanner and switch to the concert group planner instead (decided before any label was read).

Each language is also reported on its own. If the overall mark passes but one language is under 90%, that language is not advertised as supported at launch.

## Limits

- These photos were taken by volunteers for a database, so they may be better or worse than what users take.
- Speed on this PC does not show speed on a phone.

## Notes on the photos

Photos are rebuilt from the originals in the Open Food Facts public store using their saved crop, because the normal photo server was too slow.

## Changes after the first run

None.
