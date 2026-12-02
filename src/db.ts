import { readFile } from "node:fs/promises";
import { MongoClient } from "mongodb";
import type { Food, Translation } from "./types.js";

const DEFAULT_MONGO_URL = "mongodb://127.0.0.1:27017/persian-calories-food";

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
  const jsonPath = process.env.FOODS_JSON;
  if (jsonPath) {
    const raw = JSON.parse(await readFile(jsonPath, "utf8")) as RawFood[];
    return raw.map(toFood);
  }

  const url = process.env.MONGO_URL ?? DEFAULT_MONGO_URL;
  const mongo = new MongoClient(url, { serverSelectionTimeoutMS: 3_000 });
  try {
    await mongo.connect();
    const raw = await mongo.db().collection<RawFood>("foods").find({}).toArray();
    return raw.map(toFood);
  } finally {
    await mongo.close();
  }
}
