import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as userRepo from '../repositories/user.repo.js';

const SALT_ROUNDS = 12;
const ACCESS_EXPIRY = '15m';
const REFRESH_EXPIRY = '7d';

function generateAccessToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: ACCESS_EXPIRY });
}

function generateRefreshToken(payload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_EXPIRY });
}

export async function register({ name, email, password }) {
  const existing = await userRepo.findUserByEmail(email);
  if (existing) {
    const err = new Error('Email already in use');
    err.status = 409;
    err.code = 'EMAIL_CONFLICT';
    throw err;
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userRepo.createUser({ name, email, password: hashed });

  const tokenPayload = { id: user.id, email: user.email };
  return {
    user,
    accessToken: generateAccessToken(tokenPayload),
    refreshToken: generateRefreshToken(tokenPayload),
  };
}

export async function login({ email, password }) {
  const user = await userRepo.findUserByEmail(email);
  if (!user) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  // Strip password from returned user object
  const { password: _, ...safeUser } = user;

  const tokenPayload = { id: user.id, email: user.email };
  return {
    user: safeUser,
    accessToken: generateAccessToken(tokenPayload),
    refreshToken: generateRefreshToken(tokenPayload),
  };
}

export async function refreshToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    const err = new Error('Refresh token expired or invalid');
    err.status = 401;
    err.code = 'INVALID_REFRESH_TOKEN';
    throw err;
  }

  const user = await userRepo.findUserById(decoded.id);
  if (!user) {
    const err = new Error('User not found');
    err.status = 401;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }

  const tokenPayload = { id: user.id, email: user.email };
  return {
    user,
    accessToken: generateAccessToken(tokenPayload),
    refreshToken: generateRefreshToken(tokenPayload),
  };
}
