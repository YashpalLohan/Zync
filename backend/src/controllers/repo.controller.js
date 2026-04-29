import { z } from 'zod';
import * as repoService from '../services/repo.service.js';

const createRepoSchema = z.object({
  name:        z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/, 'Only letters, numbers, hyphens, underscores'),
  description: z.string().max(500).optional(),
  is_private:  z.boolean().default(false),
});

export async function createRepo(req, res, next) {
  try {
    const parsed = createRepoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }
    const repo = await repoService.createRepo({ ...parsed.data, owner_id: req.user.id });
    res.status(201).json({ success: true, data: { repo } });
  } catch (err) { next(err); }
}

export async function getMyRepos(req, res, next) {
  try {
    const repos = await repoService.getReposByOwner(req.user.id);
    res.json({ success: true, data: { repos } });
  } catch (err) { next(err); }
}

export async function getRepoById(req, res, next) {
  try {
    const repo = await repoService.getRepoById(req.params.id, req.user.id);
    res.json({ success: true, data: { repo } });
  } catch (err) { next(err); }
}

export async function deleteRepo(req, res, next) {
  try {
    await repoService.deleteRepo(req.params.id, req.user.id);
    res.json({ success: true, message: 'Repository deleted' });
  } catch (err) { next(err); }
}

const updateRepoSchema = z.object({
  name:        z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/, 'Only letters, numbers, hyphens, underscores').optional(),
  description: z.string().max(500).optional(),
  is_private:  z.boolean().optional(),
});

export async function updateRepo(req, res, next) {
  try {
    const parsed = updateRepoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }
    const repo = await repoService.updateRepo(req.params.id, req.user.id, parsed.data);
    res.json({ success: true, data: { repo } });
  } catch (err) { next(err); }
}
