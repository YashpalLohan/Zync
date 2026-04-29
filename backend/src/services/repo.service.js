import * as repoRepo from '../repositories/repo.repo.js';
import * as branchRepo from '../repositories/branch.repo.js';

export async function createRepo({ name, description, is_private, owner_id }) {
  // Check for duplicate name
  const existing = await repoRepo.findRepoByOwnerAndName(owner_id, name);
  if (existing) {
    const err = new Error(`You already have a repository named "${name}"`);
    err.status = 400;
    err.code = 'ALREADY_EXISTS';
    throw err;
  }

  // Create repo + auto-create 'main' branch
  const repo = await repoRepo.createRepo({ name, description, owner_id, is_private });
  const branch = await branchRepo.createBranch({
    name: 'main',
    repo_id: repo.id,
    is_default: true,
  });

  return { ...repo, default_branch: 'main', branches: [branch] };
}

export async function getReposByOwner(owner_id) {
  return repoRepo.findReposByOwner(owner_id);
}

export async function getRepoById(id, requesting_user_id) {
  const repo = await repoRepo.findRepoById(id);
  if (!repo) {
    const err = new Error('Repository not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  if (repo.is_private && repo.owner_id !== requesting_user_id) {
    const err = new Error('Access denied');
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  return repo;
}

export async function updateRepo(id, requesting_user_id, updates) {
  const repo = await repoRepo.findRepoById(id);
  if (!repo) {
    const err = new Error('Repository not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  if (repo.owner_id !== requesting_user_id) {
    const err = new Error('Only the owner can update a repository');
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  // If name is changing, check for uniqueness
  if (updates.name && updates.name.toLowerCase() !== repo.name.toLowerCase()) {
    const existing = await repoRepo.findRepoByOwnerAndName(requesting_user_id, updates.name);
    if (existing) {
      const err = new Error(`You already have a repository named "${updates.name}"`);
      err.status = 400;
      err.code = 'ALREADY_EXISTS';
      throw err;
    }
  }

  return repoRepo.updateRepoById(id, updates);
}

export async function deleteRepo(id, requesting_user_id) {
  const repo = await repoRepo.findRepoById(id);
  if (!repo) {
    const err = new Error('Repository not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (repo.owner_id !== requesting_user_id) {
    const err = new Error('Only the owner can delete a repository');
    err.status = 403;
    err.code = 'FORBIDDEN';
    throw err;
  }

  await repoRepo.deleteRepoById(id);
}
