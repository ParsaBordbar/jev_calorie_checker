export interface Translation {
  fa: string;
  en: string;
}

export interface Food {
  id: string;
  name: Translation;
  servingSize: Translation;
  calories: number;
  category: Translation;
}

export type ItemStatus = "matched" | "unmatched" | "not-food";

export interface ItemResult {
  input: string;
  status: ItemStatus;
  food?: Food;
  servings?: number;
  calories?: number;
  matchConfidence?: number;
  matchOk?: number;
  isFood: number;
  fullScan?: boolean;
}

export interface MealResult {
  input: string;
  items: ItemResult[];
  totalCalories: number;
  usage: { input_tokens: number; output_tokens: number; calls: number };
  model?: string;
}