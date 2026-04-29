import { z } from 'zod';
import * as branchService from '../services/branch.service.js';

const createBranchSchema = z.object({
  name:           z.string().min(1).max(255).regex(/^[a-zA-Z0-9/_-]+$/),
  from_commit_id: z.string().uuid().optional(),
});

export async function createBranch(req, res, next) {
  try {
    const parsed = createBranchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }
    const branch = await branchService.createBranch({ repo_id: req.params.id, ...parsed.data });
    res.status(201).json({ success: true, data: { branch } });
  } catch (err) { next(err); }
}

export async function getBranches(req, res, next) {
  try {
    const branches = await branchService.getBranches(req.params.id);
    res.json({ success: true, data: { branches } });
  } catch (err) { next(err); }
}

export async function getBranchByName(req, res, next) {
  try {
    const branch = await branchService.getBranchByName(req.params.id, req.params.name);
    res.json({ success: true, data: { branch } });
  } catch (err) { next(err); }
}

export async function deleteBranch(req, res, next) {
  try {
    await branchService.deleteBranch(req.params.id, req.params.name);
    res.json({ success: true, message: 'Branch deleted' });
  } catch (err) { next(err); }
}
