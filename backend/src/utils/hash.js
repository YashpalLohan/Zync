import { createHash } from 'crypto';

/**
 * Generate a SHA-256 hash string from arbitrary content.
 * Used to produce unique commit hashes.
 *
 * @param  {...string} parts — content segments to concatenate before hashing
 * @returns {string} hex-encoded SHA-256 digest
 */
export function sha256(...parts) {
  return createHash('sha256').update(parts.join('|')).digest('hex');
}
