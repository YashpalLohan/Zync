import { z } from 'zod';
import * as prService from '../services/pr.service.js';

const createPRSchema = z.object({
  from_branch_id: z.string().uuid(),
  to_branch_id:   z.string().uuid(),
  title:          z.string().min(1).max(500),
  description:    z.string().max(5000).optional(),
});

export async function createPR(req, res, next) {
  try {
    const parsed = createPRSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }
    const pr = await prService.createPR({ repo_id: req.params.id, created_by: req.user.id, ...parsed.data });
    res.status(201).json({ success: true, data: { pr } });
  } catch (err) { next(err); }
}

export async function getPRsByRepo(req, res, next) {
  try {
    const { status } = req.query;
    const prs = await prService.getPRsByRepo(req.params.id, status);
    res.json({ success: true, data: { prs } });
  } catch (err) { next(err); }
}

export async function getPRById(req, res, next) {
  try {
    const pr = await prService.getPRById(req.params.pr_id);
    res.json({ success: true, data: { pr } });
  } catch (err) { next(err); }
}

export async function getDiff(req, res, next) {
  try {
    const diff = await prService.getDiff(req.params.pr_id);
    res.json({ success: true, data: { diff } });
  } catch (err) { next(err); }
}

export async function mergePR(req, res, next) {
  try {
    const pr = await prService.mergePR(req.params.pr_id, req.user.id);
    res.json({ success: true, data: { pr } });
  } catch (err) { next(err); }
}

export async function closePR(req, res, next) {
  try {
    const pr = await prService.closePR(req.params.pr_id);
    res.json({ success: true, data: { pr } });
  } catch (err) { next(err); }
}
