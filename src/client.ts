import { TypeSafeClient } from "@typesafe-ai/sdk";


export const client = new TypeSafeClient({
  timeout: 15_000,
  retry: { maxRetries: 2 },
});
