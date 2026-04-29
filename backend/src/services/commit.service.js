import * as commitRepo from '../repositories/commit.repo.js';
import * as branchRepo from '../repositories/branch.repo.js';
import { sha256 } from '../utils/hash.js';

export async function createCommit({ repo_id, author_id, message, branch_id, files }) {
  // Get the current branch to find parent commit
  const branch = await branchRepo.findBranchById(branch_id);
  if (!branch) {
    const err = new Error('Branch not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Build snapshot: merge existing snapshot with new files
  const previousSnapshot = branch.latest_snapshot ?? {};
  const snapshot = { ...previousSnapshot };
  for (const file of files) {
    if (file.deleted) {
      delete snapshot[file.path];
    } else {
      snapshot[file.path] = file.content;
    }
  }

  // Generate deterministic hash
  const hash = sha256(
    JSON.stringify(snapshot),
    author_id,
    Date.now().toString()
  );

  return commitRepo.createCommitWithBranchUpdate({
    repo_id,
    author_id,
    message,
    parent_commit_id: branch.latest_commit_id ?? null,
    snapshot,
    hash,
    branch_id,
  });
}

export async function getCommits(repo_id, branch_id, pagination) {
  return commitRepo.findCommitsByRepo(repo_id, branch_id, pagination);
}

export async function getCommitByHash(hash) {
  const commit = await commitRepo.findCommitByHash(hash);
  if (!commit) {
    const err = new Error('Commit not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return commit;
}
