import * as branchRepo from '../repositories/branch.repo.js';
import * as commitRepo from '../repositories/commit.repo.js';

export async function createBranch({ repo_id, name, from_commit_id }) {
  // Validate source commit exists
  if (from_commit_id) {
    const commit = await commitRepo.findCommitById(from_commit_id);
    if (!commit || commit.repo_id !== repo_id) {
      const err = new Error('Source commit not found in this repository');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }
  }

  const existing = await branchRepo.findBranchByName(repo_id, name);
  if (existing) {
    const err = new Error(`Branch '${name}' already exists`);
    err.status = 409;
    err.code = 'BRANCH_EXISTS';
    throw err;
  }

  return branchRepo.createBranch({
    name,
    repo_id,
    latest_commit_id: from_commit_id ?? null,
    is_default: false,
  });
}

export async function getBranches(repo_id) {
  const branches = await branchRepo.findBranchesByRepo(repo_id);
  
  // For each branch, calculate file attribution (last commit per file)
  for (const branch of branches) {
    if (!branch.latest_snapshot) {
      branch.file_meta = {};
      continue;
    }

    const history = await commitRepo.findCommitsWithSnapshots(branch.id, 50);
    const meta = {};
    const paths = Object.keys(branch.latest_snapshot);

    // Initialize with latest commit
    paths.forEach(p => {
      meta[p] = { 
        message: branch.latest_commit_message, 
        at: branch.latest_commit_at, 
        hash: branch.latest_commit_hash 
      };
    });

    // Scan backwards to find the actual last modified commit for each path
    // We start from the 2nd commit and compare snapshots
    for (let i = 0; i < history.length - 1; i++) {
      const current = history[i];
      const parent = history[i + 1];
      const currentSnap = current.snapshot || {};
      const parentSnap = parent.snapshot || {};

      paths.forEach(p => {
        // If content is same as parent, it wasn't changed in 'current'
        // If we find it's different, then 'current' was the last one to change it
        // Since we iterate from latest to oldest, the first time we find a difference
        // is the latest change. Wait, actually we need to find the point where it STOPPED changing.
        
        // Simpler logic:
        // For each path, look through commits from latest to oldest.
        // The last commit where snapshot[path] !== parent_snapshot[path] is the one.
      });
    }
    
    // Actually, a more efficient way:
    // For each path p:
    // find the first commit c in history such that c.snapshot[p] !== parent(c).snapshot[p]
    
    for (const p of paths) {
      for (let i = 0; i < history.length; i++) {
        const commit = history[i];
        const parent = history[i+1]; // might be undefined
        const currentContent = commit.snapshot?.[p];
        const parentContent = parent?.snapshot?.[p];

        if (currentContent !== parentContent) {
          meta[p] = { message: commit.message, at: commit.created_at, hash: commit.hash };
          break; // Found the latest change for this path
        }
      }
    }
    branch.file_meta = meta;
    branch.previous_snapshot = history.length > 1 ? (history[1].snapshot || {}) : {};
  }

  return branches;
}

export async function getBranchByName(repo_id, name) {
  const branch = await branchRepo.findBranchByName(repo_id, name);
  if (!branch) {
    const err = new Error(`Branch '${name}' not found`);
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  // Calculate file attribution
  const history = await commitRepo.findCommitsWithSnapshots(branch.id, 50);
  const meta = {};
  const paths = Object.keys(branch.latest_snapshot || {});
  
  for (const p of paths) {
    for (let i = 0; i < history.length; i++) {
      const commit = history[i];
      const parent = history[i+1];
      if (commit.snapshot?.[p] !== parent?.snapshot?.[p]) {
        meta[p] = { message: commit.message, at: commit.created_at, hash: commit.hash };
        break;
      }
    }
  }
  branch.file_meta = meta;
  branch.previous_snapshot = history.length > 1 ? (history[1].snapshot || {}) : {};

  return branch;
}

export async function deleteBranch(repo_id, name) {
  const branch = await branchRepo.findBranchByName(repo_id, name);
  if (!branch) {
    const err = new Error(`Branch '${name}' not found`);
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (branch.is_default) {
    const err = new Error('Cannot delete the default branch');
    err.status = 400;
    err.code = 'DEFAULT_BRANCH_PROTECTED';
    throw err;
  }

  await branchRepo.deleteBranchByName(repo_id, name);
}
