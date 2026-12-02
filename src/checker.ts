import { client } from "./client.js";
import { expectedServings, matchQuestions, NONE, quantityQuestions, describe, UNIT_HINTS } from "./jev.js";
import { splitItems } from "./normalize.js";
import { shortlist } from "./retrieve.js";
import { config } from "./configs.js";
import type { Food, ItemResult, MealResult } from "./types.js";

export interface CheckOptions {
  // Minimum Jev confidence to accept a shortlist match before falling back to the full table.
  minConfidence?: number;
  // Shortlist size handed to Jev on the first pass.
  shortlistSize?: number;
}

interface Tally {
  input_tokens: number;
  output_tokens: number;
  calls: number;
  model?: string;
}

async function pickFood(
  item: string,
  candidates: Food[],
  tally: Tally,
): Promise<{ food?: Food; confidence: number; isFood: number }> {
  const byId = new Map(candidates.map((f) => [f.id, f]));
  const { answers, usage, model } = await client.systemOne({
    state: { item },
    questions: matchQuestions(candidates),
  });
  tally.input_tokens += usage.input_tokens;
  tally.output_tokens += usage.output_tokens;
  tally.calls += 1;
  tally.model = model;

  const picked = answers.food.choice === NONE ? undefined : byId.get(answers.food.choice);
  return { food: picked, confidence: answers.food.confidence, isFood: answers.isFood.noul };
}

async function checkItem(
  item: string,
  foods: Food[],
  tally: Tally,
  opts: Required<CheckOptions>,
): Promise<ItemResult> {
  // Pass 1: local fuzzy shortlist → Jev picks.
  let pass = await pickFood(item, shortlist(item, foods, opts.shortlistSize), tally);
  let fullScan = false;

  if (pass.isFood < 0.5) {
    return { input: item, status: "not-food", isFood: pass.isFood };
  }

  // Pass 2: shortlist missed → let Jev choose from the whole table.
  if (!pass.food || pass.confidence < opts.minConfidence) {
    fullScan = true;
    const full = await pickFood(item, foods, tally);
    if (full.food && (!pass.food || full.confidence >= pass.confidence)) pass = full;
  }

  if (!pass.food) {
    return { input: item, status: "unmatched", isFood: pass.isFood, fullScan };
  }

  const food = pass.food;
  const { answers, usage } = await client.systemOne({
    state: {
      item,
      matchedFood: describe(food),
      servingSize: { fa: food.servingSize.fa, en: food.servingSize.en },
      caloriesPerServing: food.calories,
      unitHints: UNIT_HINTS,
    },
    questions: quantityQuestions(),
  });
  tally.input_tokens += usage.input_tokens;
  tally.output_tokens += usage.output_tokens;
  tally.calls += 1;

  const servings = expectedServings(answers.servings.probabilities);
  return {
    input: item,
    status: "matched",
    food,
    servings,
    calories: Math.round(servings * food.calories),
    matchConfidence: pass.confidence,
    matchOk: answers.matchOk.noul,
    isFood: pass.isFood,
    fullScan,
  };
}

// Free-text meal description → matched foods and total kcal.
export async function checkMeal(
  text: string,
  foods: Food[],
  options: CheckOptions = {},
): Promise<MealResult> {
  const opts: Required<CheckOptions> = {
    minConfidence: options.minConfidence ?? config.check.minConfidence,
    shortlistSize: options.shortlistSize ?? config.check.shortlistSize,
  };
  const tally: Tally = { input_tokens: 0, output_tokens: 0, calls: 0 };
  const protectedNames = foods.flatMap((f) => [f.name.fa, f.name.en]);
  const items = await Promise.all(
    splitItems(text, protectedNames).map((it) => checkItem(it, foods, tally, opts)),
  );
  const totalCalories = items.reduce((sum, r) => sum + (r.calories ?? 0), 0);
  return {
    input: text,
    items,
    totalCalories,
    usage: { input_tokens: tally.input_tokens, output_tokens: tally.output_tokens, calls: tally.calls },
    model: tally.model,
  };
}