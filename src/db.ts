import { readFile } from "node:fs/promises";
import { MongoClient } from "mongodb";
import { config } from "./configs.js";
import type { Food, Translation } from "./types.js";

const { foodsJson } = config;

interface RawFood {
  _id?: unknown;
  id?: unknown;
  name: Translation;
  servingSize: Translation;
  calories: number;
  category: Translation;
}

const toFood = (raw: RawFood, i: number): Food => ({
  id: String(raw._id ?? raw.id ?? i),
  name: raw.name,
  servingSize: raw.servingSize,
  calories: raw.calories,
  category: raw.category,
});

export async function loadFoods(): Promise<Food[]> {
  if (foodsJson) {
    const raw = JSON.parse(await readFile(foodsJson, "utf8")) as RawFood[];
    return raw.map(toFood);
  }

  const mongo = new MongoClient(config.mongoUrl, { serverSelectionTimeoutMS: 3_000 });
  try {
    await mongo.connect();
    const raw = await mongo.db().collection<RawFood>("foods").find({}).toArray();
    return raw.map(toFood);
  } finally {
    await mongo.close();
  }
}