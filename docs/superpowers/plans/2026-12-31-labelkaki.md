# Labelkaki Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A free website that turns a photo of an Asian food label into plain English, in the browser.

**Architecture:** Static Vite site. The reader from the label test runs in a web worker. A small Cloudflare Worker serves the site and stores anonymous daily counts and typed feedback in D1.

**Tech Stack:** Vanilla JavaScript, Vite, onnxruntime-web, PaddleOCR models, Cloudflare Workers with static assets and D1, node:test.

**Spec:** docs/superpowers/specs/2026-12-31-labelkaki-design.md

## Global Constraints

- $0 to run. Every served file under 25 MiB.
- Photos and label text never sent anywhere unless a person types it into feedback.
- Not for allergy, halal or medical decisions, shown beside every result.
- No "toxic", "clean", "bad" or invented scores.
- Word lists built from Open Food Facts keep its Open Database License and credit.
- Commit messages in past tense, no AI attribution, CLAUDE.md never committed.

## Review Focus

- Photo with no ingredient list, such as the front of a pack: say so and suggest turning it over.
- Wrong language picked: say it does not look like that language.
- iPhone photos (HEIC, sideways, 12 megapixels): open, turn and read without running out of memory.
- Slow or dropped connection during the first download: show progress, allow retry.
- Nutrition per serving, not per 100 ml: convert only when the serving size is printed, otherwise no grade.

### Task 1: Dictionary
**Files:** `scripts/build_dictionary.py`, `src/data/dictionary.json`, `src/data/additives.json`, `tests/dictionary.test.js`
**Produces:** `dictionary[lang][printed] = [english, code, kind]`, `additives[code] = {name, job, what, note?, source?}`
- [ ] Tests: 砂糖, 정제수, 柠檬酸, "citric acid" map to sugar, water, E330, E330. Every additive code in the dictionary has an entry in additives. No banned words in any text.
- [ ] Build from the checked tables, measure how many ingredients on labels outside the test are covered.

### Task 2: Label parser
**Files:** `src/text/label.js`, `src/text/lookup.js`, `tests/label.test.js`
**Produces:** `findIngredients(lines, lang) -> {found, names: [{printed}]}`, `lookup(name, lang) -> {english, code, kind} | null`
- [ ] Tests on real-looking labels in four languages: list starts after its heading, stops at the next heading, brackets split, amounts and origins removed.

### Task 3: Nutrition and grade
**Files:** `src/text/nutrition.js`, `src/text/grade.js`, `tests/nutrition.test.js`, `tests/grade.test.js`
**Produces:** `findNutrition(items, lang) -> {basis, sugar, satFat, lactose}` per 100 ml or null, `grade({sugar, satFat, sweetener}) -> {grade, limits}`
- [ ] Tests: 1.0, 1.1, 5, 5.1, 10, 10.1 g sugar give A, B, B, C, C, D. Sweetener turns A into B. Per serving converts with a printed volume and is null without one.

### Task 4: Reader in a worker
**Files:** `src/reader/reader.js`, `src/reader/worker.js`, `src/reader/client.js`
**Produces:** `readPhoto(file, lang, onProgress) -> Promise<{items, seconds}>`. Models kept in Cache Storage after the first download.
- [ ] Output on the development photos equals the label test output.

### Task 5: Page
**Files:** `index.html`, `src/main.js`, `src/ui/*.js`, `src/style.css`, `privacy.html`
- [ ] Language, photo, progress, results, original text, grade panel, unknown names, feedback. Works at 375 px, with keyboard, light and dark.

### Task 6: Counter
**Files:** `worker/index.js`, `worker/schema.sql`, `wrangler.jsonc`, `tests/worker.test.js`
**Produces:** `POST /api/event {name}`, `POST /api/feedback {text, lang}`. Only listed event names, feedback cut at 1,000 characters.
- [ ] Tests: unknown event rejected, long text cut, other sites rejected, nothing personal stored.

### Task 7: Launch
- [ ] Real browser check of the whole flow, review by a fresh reader, README with honest results, GitHub, Cloudflare, launch posts, interview walkthrough, vault notes.
