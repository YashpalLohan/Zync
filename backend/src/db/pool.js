import pkg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pkg;

export const pool = new Pool(env.DATABASE_URL ? {
  connectionString: env.DATABASE_URL,
  max:               20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
} : {
  user:              env.PG_USER,
  host:              env.PG_HOST,
  database:          env.PG_DATABASE,
  password:          env.PG_PASSWORD,
  port:              Number(env.PG_PORT),
  max:               20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('Unexpected pg pool error:', err);
});
