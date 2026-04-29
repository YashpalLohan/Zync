import { z } from 'zod';
import * as commitService from '../services/commit.service.js';

const createCommitSchema = z.object({
  message:   z.string().min(1).max(1000),
  branch_id: z.string().uuid(),
  files: z.array(z.object({
    path:    z.string().min(1),
    content: z.string().optional(),
    deleted: z.boolean().optional(),
  })).min(1),
});

export async function createCommit(req, res, next) {
  try {
    const parsed = createCommitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }
    const commit = await commitService.createCommit({
      repo_id:   req.params.id,
      author_id: req.user.id,
      ...parsed.data,
    });
    res.status(201).json({ success: true, data: { commit } });
  } catch (err) { next(err); }
}

export async function getCommits(req, res, next) {
  try {
    const { branch_id, limit = '20', offset = '0' } = req.query;
    const commits = await commitService.getCommits(
      req.params.id,
      branch_id ?? null,
      { limit: Number(limit), offset: Number(offset) }
    );
    res.json({ success: true, data: { commits } });
  } catch (err) { next(err); }
}

export async function getCommitByHash(req, res, next) {
  try {
    const commit = await commitService.getCommitByHash(req.params.hash);
    res.json({ success: true, data: { commit } });
  } catch (err) { next(err); }
}
