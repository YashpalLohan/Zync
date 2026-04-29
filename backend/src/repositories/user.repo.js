import { pool } from '../db/pool.js';

/**
 * All SQL for the users table lives here.
 * Functions return plain JS objects — never raw pg Row objects.
 */

export async function findUserByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, name, email, password, avatar_url, bio, created_at
     FROM users WHERE email = $1`,
    [email]
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await pool.query(
    `SELECT id, name, email, avatar_url, bio, created_at
     FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function createUser({ name, email, password }) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, avatar_url, bio, created_at`,
    [name, email, password]
  );
  return rows[0];
}

export async function updateUser(id, { name, bio, avatar_url }) {
  const { rows } = await pool.query(
    `UPDATE users SET
       name       = COALESCE($2, name),
       bio        = COALESCE($3, bio),
       avatar_url = COALESCE($4, avatar_url)
     WHERE id = $1
     RETURNING id, name, email, avatar_url, bio, created_at`,
    [id, name, bio, avatar_url]
  );
  return rows[0] ?? null;
}
