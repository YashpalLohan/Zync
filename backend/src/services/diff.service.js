import { myersDiff } from '../utils/diff.js';

/**
 * Compare two JSONB snapshots and return structured diff output.
 *
 * @param {Record<string, string>} snapshotA — "base" snapshot (to_branch HEAD)
 * @param {Record<string, string>} snapshotB — "head" snapshot (from_branch HEAD)
 * @returns {{ added: string[], removed: string[], modified: { path: string, diff: { type, line }[] }[] }}
 */
export function diffSnapshots(snapshotA, snapshotB) {
  const keysA = new Set(Object.keys(snapshotA ?? {}));
  const keysB = new Set(Object.keys(snapshotB ?? {}));

  const added    = [...keysB].filter(k => !keysA.has(k));
  const removed  = [...keysA].filter(k => !keysB.has(k));

  const modified = [...keysA]
    .filter(k => keysB.has(k) && snapshotA[k] !== snapshotB[k])
    .map(k => ({
      path: k,
      diff: myersDiff(snapshotA[k], snapshotB[k]),
    }));

  // Compute line-change stats
  let linesAdded = 0;
  let linesRemoved = 0;
  for (const { diff } of modified) {
    for (const op of diff) {
      if (op.type === 'add')    linesAdded++;
      if (op.type === 'remove') linesRemoved++;
    }
  }
  // Files added entirely count their lines
  for (const path of added) {
    linesAdded += (snapshotB[path] ?? '').split('\n').length;
  }
  for (const path of removed) {
    linesRemoved += (snapshotA[path] ?? '').split('\n').length;
  }

  return { added, removed, modified, stats: { linesAdded, linesRemoved } };
}
