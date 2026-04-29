import { Router } from 'express';
import * as repoController from '../controllers/repo.controller.js';
import * as commitController from '../controllers/commit.controller.js';
import * as branchController from '../controllers/branch.controller.js';
import * as prController from '../controllers/pr.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// All repo routes require auth
router.use(protect);

// Repositories
router.post('/',     repoController.createRepo);
router.get('/',      repoController.getMyRepos);
router.get('/:id',   repoController.getRepoById);
router.patch('/:id', repoController.updateRepo);
router.delete('/:id', repoController.deleteRepo);

// Commits (nested under repo)
router.post('/:id/commits',        commitController.createCommit);
router.get('/:id/commits',         commitController.getCommits);

// Branches (nested under repo)
router.post('/:id/branches',              branchController.createBranch);
router.get('/:id/branches',               branchController.getBranches);
router.get('/:id/branches/:name',         branchController.getBranchByName);
router.delete('/:id/branches/:name',      branchController.deleteBranch);

// Pull Requests (nested under repo)
router.post('/:id/pulls',          prController.createPR);
router.get('/:id/pulls',           prController.getPRsByRepo);
router.get('/:id/pulls/:pr_id',    prController.getPRById);
router.get('/:id/pulls/:pr_id/diff', prController.getDiff);
router.post('/:id/pulls/:pr_id/merge', prController.mergePR);
router.patch('/:id/pulls/:pr_id/close', prController.closePR);

export default router;
