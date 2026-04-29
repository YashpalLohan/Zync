import { pool } from '../db/pool.js';

/**
 * All SQL for the pull_requests table lives here.
 */

export async function createPR({ repo_id, from_branch_id, to_branch_id, title, description, created_by }) {
  const { rows } = await pool.query(
    `INSERT INTO pull_requests (repo_id, from_branch_id, to_branch_id, title, description, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [repo_id, from_branch_id, to_branch_id, title, description ?? null, created_by]
  );
  return rows[0];
}

export async function findPRsByRepo(repo_id, status) {
  const { rows } = await pool.query(
    `SELECT pr.*,
            fb.name AS from_branch_name,
            tb.name AS to_branch_name,
            u.name AS author_name, u.avatar_url AS author_avatar
     FROM pull_requests pr
     LEFT JOIN branches fb ON fb.id = pr.from_branch_id
     LEFT JOIN branches tb ON tb.id = pr.to_branch_id
     LEFT JOIN users u ON u.id = pr.created_by
     WHERE pr.repo_id = $1
       AND ($2::text IS NULL OR pr.status = $2)
     ORDER BY pr.created_at DESC`,
    [repo_id, status ?? null]
  );
  return rows;
}

export async function findPRById(id) {
  const { rows } = await pool.query(
    `SELECT pr.*,
            fb.name AS from_branch_name, fb.latest_commit_id AS from_latest_commit_id,
            tb.name AS to_branch_name, tb.latest_commit_id AS to_latest_commit_id,
            u.name AS author_name, u.avatar_url AS author_avatar
     FROM pull_requests pr
     LEFT JOIN branches fb ON fb.id = pr.from_branch_id
     LEFT JOIN branches tb ON tb.id = pr.to_branch_id
     LEFT JOIN users u ON u.id = pr.created_by
     WHERE pr.id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function mergePR(pr_id, to_branch_id, merge_commit_id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: [pr] } = await client.query(
      `UPDATE pull_requests
       SET status = 'merged', merged_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [pr_id]
    );

    await client.query(
      `UPDATE branches SET latest_commit_id = $1 WHERE id = $2`,
      [merge_commit_id, to_branch_id]
    );

    await client.query('COMMIT');
    return pr;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function closePR(pr_id) {
  const { rows } = await pool.query(
    `UPDATE pull_requests SET status = 'closed' WHERE id = $1 AND status = 'open' RETURNING *`,
    [pr_id]
  );
  return rows[0] ?? null;
}
