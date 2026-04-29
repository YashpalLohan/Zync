import { pool } from '../db/pool.js';

/**
 * All SQL for the repositories table lives here.
 */

export async function createRepo({ name, description, owner_id, is_private }) {
  const { rows } = await pool.query(
    `INSERT INTO repositories (name, description, owner_id, is_private)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name, description ?? null, owner_id, is_private ?? false]
  );
  return rows[0];
}

export async function findRepoById(id) {
  const { rows } = await pool.query(
    `SELECT r.*,
            u.name AS owner_name, u.email AS owner_email,
            COUNT(DISTINCT b.id)::int AS branch_count,
            COUNT(DISTINCT c.id)::int AS commit_count,
            TO_CHAR(r.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
     FROM repositories r
     LEFT JOIN users u ON u.id = r.owner_id
     LEFT JOIN branches b ON b.repo_id = r.id
     LEFT JOIN commits c ON c.repo_id = r.id
     WHERE r.id = $1
     GROUP BY r.id, u.name, u.email`,
    [id]
  );
  return rows[0] ?? null;
}

export async function findReposByOwner(owner_id) {
  const { rows } = await pool.query(
    `SELECT r.*,
            COUNT(DISTINCT b.id)::int AS branch_count,
            COUNT(DISTINCT c.id)::int AS commit_count,
            TO_CHAR(MAX(c.created_at), 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS latest_commit_at,
            TO_CHAR(r.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
     FROM repositories r
     LEFT JOIN branches b ON b.repo_id = r.id
     LEFT JOIN commits c ON c.repo_id = r.id
     WHERE r.owner_id = $1
     GROUP BY r.id
     ORDER BY COALESCE(MAX(c.created_at), r.created_at) DESC`,
    [owner_id]
  );
  return rows;
}

export async function findRepoByOwnerAndName(owner_id, name) {
  const { rows } = await pool.query(
    `SELECT r.*, u.name AS owner_name
     FROM repositories r
     LEFT JOIN users u ON u.id = r.owner_id
     WHERE r.owner_id = $1 AND LOWER(r.name) = LOWER($2)`,
    [owner_id, name]
  );
  return rows[0] ?? null;
}

export async function updateRepoById(id, { name, description, is_private }) {
  const { rows } = await pool.query(
    `UPDATE repositories SET
       name = COALESCE($2, name),
       description = COALESCE($3, description),
       is_private = COALESCE($4, is_private)
     WHERE id = $1
     RETURNING *`,
    [id, name, description, is_private]
  );
  return rows[0] ?? null;
}

export async function deleteRepoById(id) {
  await pool.query(`DELETE FROM repositories WHERE id = $1`, [id]);
}
