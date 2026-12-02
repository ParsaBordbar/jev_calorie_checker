import { choice, noul, score } from "@typesafe-ai/sdk";
import type { Food } from "./types.js";

export const NONE = "none_of_these";

export const SERVING_LEVELS = [
  { mult: 0.1, label: "A tiny fraction of a serving (about a tenth: a sugar cube, a pinch, a sip)" },
  { mult: 0.25, label: "About a quarter of a serving" },
  { mult: 0.5, label: "About half a serving" },
  { mult: 1, label: "About one serving" },
  { mult: 2, label: "About two servings" },
  { mult: 3, label: "About three servings" },
  { mult: 5, label: "About four to six servings" },
  { mult: 8, label: "About seven to nine servings" },
  { mult: 12, label: "About ten to fourteen servings" },
  { mult: 18, label: "Fifteen or more servings" },] as const;


  export const UNIT_HINTS = [
  "1 glass or cup ≈ 240 ml ≈ 2.4 × 100 g",
  "1 plate or bowl of rice or stew ≈ 12–20 tablespoons ≈ 250–350 g",
  "1 tablespoon ≈ 15 g; 1 teaspoon ≈ 5 g",
  "1 medium piece of fruit ≈ 100–150 g; 1 skewer of kebab ≈ 100 g",
  "1 slice of pizza ≈ 100 g; 1 palm of bread ≈ 30 g",
  "1 sugar cube ≈ 5 g; 1 slice of cheese ≈ 28 g; 1 handful of nuts ≈ 30 g",
  "If no quantity is stated, assume one typical portion as eaten (a plate of rice, a bowl of stew, a glass of a drink, one piece of fruit), not one database unit",];

const SERVING_RUBRIC = SERVING_LEVELS.map((l) => l.label) as unknown as readonly [
  string,
  string,
  ...string[],
];

export const describe = (f: Food) => ({
  fa: f.name.fa,
  en: f.name.en,
  category: f.category.en,
});

// Stage 1: is it food at all, and which candidate is it?
export function matchQuestions(candidates: Food[]) {
  const criteria: Record<string, ReturnType<typeof describe> | string> = {
    [NONE]: "The food or drink described is not in this list, or the text is not about food",
  };
  for (const f of candidates) criteria[f.id] = describe(f);

  return {
    isFood: noul("Does this text describe something a person ate or drank?"),
    food: choice(
      [
        "Which database entry is the food or drink the person describes? Match on the food itself, ignoring quantity words.",
        "A generic name should map to its most common variant in the list (plain 'cheese' → feta, 'rice' → cooked rice as eaten, not raw).",
        `Pick ${NONE} only when nothing in the list is the same kind of food or drink.`,
      ],
      criteria,
    ),
  } as const;
}

// Stage 2: how much of the matched food, and is the match really right?
export function quantityQuestions() {
  return {
    servings: score(
      "How many of the food's serving units (servingSize) did the person consume? Convert the quantity words and units in the text into multiples of servingSize using unitHints.",
      SERVING_RUBRIC,
    ),
    matchOk: noul(
      "The matched food is the same food or drink the person described (not merely a similar one)",
    ),
  } as const;
}

// Expected serving multiplier from Jev's probability distribution over the rubric.
export function expectedServings(probabilities: Record<string, number>): number {
  let total = 0;
  for (const [idx, p] of Object.entries(probabilities)) {
    const level = SERVING_LEVELS[Number(idx)];
    if (level) total += p * level.mult;
  }
  return total;
}