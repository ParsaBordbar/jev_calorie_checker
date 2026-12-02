import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { APIError, TypeSafeError } from "@typesafe-ai/sdk";
import { loadFoods } from "./db.js";
import { formatMeal } from "./format.js";
import { checkMeal } from "./checker.js";


const args = process.argv.slice(2);
const json = args.includes("--json");
const text = args.filter((a) => a !== "--json").join(" ").trim();

function reportError(err: unknown): never {
  if (err instanceof APIError) {
    console.error(`API error ${err.status} (request ${err.requestId ?? "n/a"}):`, err.body);
  } else if (err instanceof TypeSafeError) {
    console.error("SDK error:", err.message);
  } else {
    console.error(err);
  }
  process.exit(1);
}

const foods = await loadFoods().catch((err) => {
  console.error("Could not load the food database:", err instanceof Error ? err.message : err);
  console.error("Set MONGO_URL (persianFoodCaloriesApi's Mongo) or FOODS_JSON (a JSON export).");
  process.exit(1);
});
if (foods.length === 0) {
  console.error("Food database is empty.");
  process.exit(1);
}

async function run(input: string) {
  const result = await checkMeal(input, foods);
  console.log(json ? JSON.stringify(result, null, 2) : formatMeal(result));
}

try {
  if (text) {
    await run(text);
  } else {
    console.log(`Loaded ${foods.length} foods. Describe what you ate (fa/en). Empty line or Ctrl-D to quit.`);
    const rl = createInterface({ input: stdin, output: stdout });
    for (;;) {
      const line = (await rl.question("🍽  > ").catch(() => "")).trim();
      if (!line) break;
      await run(line);
    }
    rl.close();
  }
} catch (err) {
  reportError(err);
}
