import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  REDIS_HOST: z.string().default("127.0.0.1"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  PGHOST: z.string().default("127.0.0.1"),
  PGPORT: z.coerce.number().int().positive().default(5432),
  PGUSER: z.string().default("postgres"),
  PGPASSWORD: z.string().default("postgres"),
  PGDATABASE: z.string().default("presentationrobot"),
  OPENAI_API_KEY: z.string().min(20).optional(),
  OPENAI_MODEL_OUTLINE: z.string().default("gpt-4.1-nano"),
  OPENAI_MODEL_SLIDES: z.string().default("gpt-4.1-mini")
});

export const workerEnv = schema.parse(process.env);
