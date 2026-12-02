# jev-calorie-checker

Persian food calorie checker. Type what you ate in Persian or English; get matched
foods from the `persianFoodCaloriesApi` database and an estimated kcal total.

Uses [TypeSafe's Jev](https://typesafe.ai) (typed decisions, not text) for the two
judgement calls a regex can't make: *which* food an item refers to, and *how many*
servings the wording implies.

## Setup

```sh
pnpm install
cp .env.example .env   # TYPESAFE_API_KEY (+ base URL if OpenRouter), MONGO_URL
pnpm check "دو تا تخم مرغ آب‌پز و یک لیوان آش جو"
pnpm dev               # interactive
```

The database is read directly from the api's Mongo (`persian-calories-food.foods`).
Set `FOODS_JSON` to a JSON array export instead if Mongo is not running.

## Pipeline

1. `normalize.ts` – Persian normalisation (ی/ک forms, ZWNJ, digits) and item splitting
   on newline / `،` / `,` / ` و ` / ` and ` / ` با ` / ` with ` (kept intact when the phrase is a DB name).
2. `retrieve.ts` – local fuzzy shortlist (Dice similarity + substring + token overlap),
   top 12 per item, so Jev gets a small candidate list.
3. `jev.ts` stage 1 – `noul` "is this food?" + `choice` over candidates (with a
   `none_of_these` escape hatch). Low confidence or `none` → second `choice` over all
   163 foods.
4. `jev.ts` stage 2 – `score` on a 10-level servings rubric (with unit-conversion hints in the state); the expected multiplier
   is the probability-weighted mean of the levels. `noul` "is the match really the
   same food?" flags shaky matches with ⚠.
5. `kcal = servings × food.calories`, summed.

## Layout

- `src/index.ts` – CLI (one-shot, `--json`, or REPL)
- `src/checker.ts` – per-item pipeline and totals
- `src/db.ts` – Mongo / JSON loader
- `src/format.ts` – terminal output
