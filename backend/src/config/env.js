import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL:     z.string().url().optional(),
  PG_USER:          z.string().min(1).optional(),
  PG_HOST:          z.string().min(1).optional(),
  PG_DATABASE:      z.string().min(1).optional(),
  PG_PASSWORD:      z.string().min(1).optional(),
  PG_PORT:          z.string().regex(/^\d+$/).default('5432').optional(),
  JWT_SECRET:       z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  PORT:             z.string().default('3000'),
  NODE_ENV:         z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL:     z.string().url().default('http://localhost:5173'),
}).refine(data => data.DATABASE_URL || (data.PG_USER && data.PG_HOST && data.PG_DATABASE && data.PG_PASSWORD), {
  message: "Either DATABASE_URL or all individual PG_* variables must be provided",
  path: ["DATABASE_URL"]
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
