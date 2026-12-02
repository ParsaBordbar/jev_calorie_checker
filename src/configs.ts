export const config = {
  mongoUrl: process.env.MONGO_URL ?? "mongodb://127.0.0.1:27017/persian-calories-food",
  foodsJson: process.env.FOODS_JSON,
  check: {
    minConfidence: 0.6,
    shortlistSize: 12,
  },
} as const;