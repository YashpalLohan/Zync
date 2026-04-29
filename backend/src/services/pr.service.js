import * as prRepo from '../repositories/pr.repo.js';
import * as branchRepo from '../repositories/branch.repo.js';
import * as commitRepo from '../repositories/commit.repo.js';
import { diffSnapshots } from './diff.service.js';
import { sha256 } from '../utils/hash.js';

export async function createPR({ repo_id, from_branch_id, to_branch_id, title, description, created_by }) {
  if (from_branch_id === to_branch_id) {
    const err = new Error('Cannot open a pull request between identical branches');
    err.status = 400;
    err.code = 'SAME_BRANCH';
    throw err;
  }
  return prRepo.createPR({ repo_id, from_branch_id, to_branch_id, title, description, created_by });
}

export async function getPRsByRepo(repo_id, status) {
  return prRepo.findPRsByRepo(repo_id, status ?? null);
}

export async function getPRById(id) {
  const pr = await prRepo.findPRById(id);
  if (!pr) {
    const err = new Error('Pull request not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return pr;
}

export async function getDiff(pr_id) {
  const pr = await prRepo.findPRById(pr_id);
  if (!pr) {
    const err = new Error('Pull request not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const [fromBranch, toBranch] = await Promise.all([
    branchRepo.findBranchById(pr.from_branch_id),
    branchRepo.findBranchById(pr.to_branch_id),
  ]);

  const snapshotA = toBranch?.latest_snapshot ?? {};
  const snapshotB = fromBranch?.latest_snapshot ?? {};

  return diffSnapshots(snapshotA, snapshotB);
}

export async function mergePR(pr_id, requesting_user_id) {
  const pr = await prRepo.findPRById(pr_id);
  if (!pr) {
    const err = new Error('Pull request not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (pr.status !== 'open') {
    const err = new Error(`Pull request is already ${pr.status}`);
    err.status = 400;
    err.code = 'PR_NOT_OPEN';
    throw err;
  }

  const [fromBranch, toBranch] = await Promise.all([
    branchRepo.findBranchById(pr.from_branch_id),
    branchRepo.findBranchById(pr.to_branch_id),
  ]);

  // Build merged snapshot
  const mergedSnapshot = {
    ...(toBranch?.latest_snapshot ?? {}),
    ...(fromBranch?.latest_snapshot ?? {}),
  };

  const mergeHash = sha256(JSON.stringify(mergedSnapshot), requesting_user_id, Date.now().toString());

  const mergeCommit = await commitRepo.createCommitWithBranchUpdate({
    repo_id:          pr.repo_id,
    author_id:        requesting_user_id,
    message:          `Merge pull request #${pr_id.slice(0, 8)}: ${pr.title}`,
    parent_commit_id: toBranch?.latest_commit_id ?? null,
    snapshot:         mergedSnapshot,
    hash:             mergeHash,
    branch_id:        pr.to_branch_id,
  });

  return prRepo.mergePR(pr_id, pr.to_branch_id, mergeCommit.id);
}

export async function closePR(pr_id) {
  const pr = await prRepo.closePR(pr_id);
  if (!pr) {
    const err = new Error('Pull request not found or already closed/merged');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return pr;
}
