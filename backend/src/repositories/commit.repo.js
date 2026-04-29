import { pool } from '../db/pool.js';

/**
 * All SQL for the commits table lives here.
 * createCommitWithBranchUpdate runs inside a transaction.
 */

export async function createCommitWithBranchUpdate({
  repo_id,
  author_id,
  message,
  parent_commit_id,
  snapshot,
  hash,
  branch_id,
}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: [commit] } = await client.query(
      `INSERT INTO commits (repo_id, author_id, message, parent_commit_id, snapshot, hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, repo_id, author_id, message, parent_commit_id, hash, created_at`,
      [repo_id, author_id, message, parent_commit_id ?? null, JSON.stringify(snapshot), hash]
    );

    await client.query(
      `UPDATE branches SET latest_commit_id = $1 WHERE id = $2`,
      [commit.id, branch_id]
    );

    await client.query('COMMIT');
    return commit;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function findCommitsByRepo(repo_id, branch_id, { limit = 20, offset = 0 } = {}) {
  const { rows } = await pool.query(
    `SELECT c.id, c.message, c.hash, c.parent_commit_id,
            TO_CHAR(c.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
            u.name AS author_name, u.avatar_url AS author_avatar, u.id AS author_id
     FROM commits c
     LEFT JOIN users u ON u.id = c.author_id
     WHERE c.repo_id = $1
       AND ($2::uuid IS NULL OR c.id IN (
         WITH RECURSIVE chain AS (
           SELECT id, parent_commit_id FROM commits WHERE id = (
             SELECT latest_commit_id FROM branches WHERE id = $2
           )
           UNION ALL
           SELECT c2.id, c2.parent_commit_id FROM commits c2
           JOIN chain ON chain.parent_commit_id = c2.id
         )
         SELECT id FROM chain
       ))
     ORDER BY c.created_at DESC
     LIMIT $3 OFFSET $4`,
    [repo_id, branch_id ?? null, limit, offset]
  );
  return rows;
}

export async function findCommitByHash(hash) {
  const { rows } = await pool.query(
    `SELECT c.*, u.name AS author_name, u.avatar_url AS author_avatar
     FROM commits c
     LEFT JOIN users u ON u.id = c.author_id
     WHERE c.hash = $1`,
    [hash]
  );
  return rows[0] ?? null;
}

export async function findCommitById(id) {
  const { rows } = await pool.query(
    `SELECT c.*, u.name AS author_name, u.avatar_url AS author_avatar
     FROM commits c
     LEFT JOIN users u ON u.id = c.author_id
     WHERE c.id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function findCommitsWithSnapshots(branch_id, limit = 100) {
  const { rows } = await pool.query(
    `WITH RECURSIVE chain AS (
       SELECT id, parent_commit_id, message, hash, snapshot, created_at
       FROM commits
       WHERE id = (SELECT latest_commit_id FROM branches WHERE id = $1)
       UNION ALL
       SELECT c.id, c.parent_commit_id, c.message, c.hash, c.snapshot, c.created_at
       FROM commits c
       JOIN chain ON chain.parent_commit_id = c.id
     )
     SELECT id, message, hash, snapshot, 
            TO_CHAR(created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
     FROM chain
     LIMIT $2`,
    [branch_id, limit]
  );
  return rows;
}
