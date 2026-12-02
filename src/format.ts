import type { ItemResult, MealResult } from "./types.js";

const pct = (p: number) => `${(p * 100).toFixed(0)}%`;

function line(r: ItemResult): string {
  switch (r.status) {
    case "not-food":
      return `  ✗ ${r.input}\n      not food/drink (p=${pct(1 - r.isFood)})`;
    case "unmatched":
      return `  ? ${r.input}\n      no match in database`;
    case "matched": {
      const f = r.food!;
      const flag = (r.matchOk ?? 1) < 0.5 || (r.matchConfidence ?? 1) < 0.6 ? " ⚠ verify" : "";
      return (
        `  ✓ ${r.input}\n` +
        `      ${f.name.en} (${f.name.fa}) · ${r.servings!.toFixed(1)} × ${f.servingSize.en} @ ${f.calories} kcal` +
        ` = ${r.calories} kcal\n` +
        `      match ${pct(r.matchConfidence!)} · is-same ${pct(r.matchOk!)}${r.fullScan ? " · full-scan" : ""}${flag}`
      );
    }  }
}

export function formatMeal(m: MealResult): string {
  const rows = m.items.map(line).join("\n");
  const sep = "─".repeat(60);
  return (
    `${sep}\n${rows}\n${sep}\n` +
    `  TOTAL ≈ ${m.totalCalories} kcal\n` +
    `  ${m.usage.calls} Jev calls · in=${m.usage.input_tokens} out=${m.usage.output_tokens}` +
    (m.model ? ` · ${m.model}` : "")  );
}