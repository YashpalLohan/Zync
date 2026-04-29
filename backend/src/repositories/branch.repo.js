import { pool } from '../db/pool.js';

/**
 * All SQL for the branches table lives here.
 */

export async function createBranch({ name, repo_id, latest_commit_id, is_default = false }) {
  const { rows } = await pool.query(
    `INSERT INTO branches (name, repo_id, latest_commit_id, is_default)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name, repo_id, latest_commit_id ?? null, is_default]
  );
  return rows[0];
}

export async function findBranchesByRepo(repo_id) {
  const { rows } = await pool.query(
    `SELECT b.*,
            c.hash AS latest_commit_hash,
            c.message AS latest_commit_message,
            c.snapshot AS latest_snapshot,
            TO_CHAR(c.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS latest_commit_at,
            u.name AS latest_commit_author
     FROM branches b
     LEFT JOIN commits c ON c.id = b.latest_commit_id
     LEFT JOIN users u ON u.id = c.author_id
     WHERE b.repo_id = $1
     ORDER BY b.is_default DESC, b.created_at DESC`,
    [repo_id]
  );
  return rows;
}

export async function findBranchByName(repo_id, name) {
  const { rows } = await pool.query(
    `SELECT b.*,
            c.hash AS latest_commit_hash,
            c.message AS latest_commit_message,
            c.snapshot AS latest_snapshot,
            TO_CHAR(c.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS latest_commit_at
     FROM branches b
     LEFT JOIN commits c ON c.id = b.latest_commit_id
     WHERE b.repo_id = $1 AND b.name = $2`,
    [repo_id, name]
  );
  return rows[0] ?? null;
}

export async function findBranchById(id) {
  const { rows } = await pool.query(
    `SELECT b.*, c.snapshot AS latest_snapshot, c.hash AS latest_commit_hash
     FROM branches b
     LEFT JOIN commits c ON c.id = b.latest_commit_id
     WHERE b.id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function updateBranchLatestCommit(branch_id, commit_id) {
  const { rows } = await pool.query(
    `UPDATE branches SET latest_commit_id = $2 WHERE id = $1 RETURNING *`,
    [branch_id, commit_id]
  );
  return rows[0] ?? null;
}

export async function deleteBranchByName(repo_id, name) {
  const { rows } = await pool.query(
    `DELETE FROM branches WHERE repo_id = $1 AND name = $2 RETURNING is_default`,
    [repo_id, name]
  );
  return rows[0] ?? null;
}
