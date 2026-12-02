import stringSimilarity from "string-similarity";
import { normalize } from "./normalize.js";
import type { Food } from "./types.js";

interface Scored {
  food: Food;
  score: number;
}

function tokens(s: string): string[] {
  return s.split(" ").filter((t) => t.length > 1);
}

function scoreFood(item: string, itemTokens: string[], food: Food): number {
  const fa = normalize(food.name.fa);
  const en = normalize(food.name.en);

  let score = Math.max(
    stringSimilarity.compareTwoStrings(item, fa),
    stringSimilarity.compareTwoStrings(item, en),
  );

  if (item.includes(fa) || fa.includes(item) || item.includes(en) || en.includes(item)) {
    score += 0.5;
  }

  const nameTokens = new Set([...tokens(fa), ...tokens(en)]);
  const overlap = itemTokens.filter((t) => nameTokens.has(t)).length;
  if (overlap > 0) score += 0.15 * overlap;

  return score;
}

export function shortlist(itemText: string, foods: Food[], k = 12): Food[] {
  const item = normalize(itemText);
  const itemTokens = tokens(item);
  const scored: Scored[] = foods.map((food) => ({ food, score: scoreFood(item, itemTokens, food) }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map((s) => s.food);
}