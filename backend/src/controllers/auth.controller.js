import { z } from 'zod';
import * as authService from '../services/auth.service.js';

const registerSchema = z.object({
  name:     z.string().min(1).max(100),
  email:    z.string().email(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }

    const { user, accessToken, refreshToken } = await authService.register(parsed.data);
    res.cookie('refreshToken', refreshToken, COOKIE_OPTS);
    res.status(201).json({ success: true, data: { user, accessToken } });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.format(), code: 'VALIDATION_ERROR' });
    }

    const { user, accessToken, refreshToken } = await authService.login(parsed.data);
    res.cookie('refreshToken', refreshToken, COOKIE_OPTS);
    res.json({ success: true, data: { user, accessToken } });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'No refresh token', code: 'NO_REFRESH_TOKEN' });
    }

    const { user, accessToken, refreshToken } = await authService.refreshToken(token);
    res.cookie('refreshToken', refreshToken, COOKIE_OPTS);
    res.json({ success: true, data: { user, accessToken } });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Logged out' });
}

export async function me(req, res, next) {
  try {
    const { findUserById } = await import('../repositories/user.repo.js');
    const user = await findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found', code: 'NOT_FOUND' });
    }
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}
