/**
 * Myers diff algorithm — line-level diff between two text strings.
 * Returns an array of { type: 'add' | 'remove' | 'equal', line: string }.
 *
 * Reference: E.W. Myers, "An O(ND) Difference Algorithm and Its Variations", 1986.
 */

function splitLines(text) {
  return (text ?? '').split('\n');
}

/**
 * Core Myers diff over arrays of lines.
 * @param {string[]} a — "old" lines
 * @param {string[]} b — "new" lines
 * @returns {{ type: 'add'|'remove'|'equal', line: string }[]}
 */
function myersDiffLines(a, b) {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  const v = new Array(2 * max + 1).fill(0);
  const trace = [];

  for (let d = 0; d <= max; d++) {
    trace.push([...v]);
    for (let k = -d; k <= d; k += 2) {
      let x;
      const ki = k + max; // offset index

      if (k === -d || (k !== d && v[ki - 1] < v[ki + 1])) {
        x = v[ki + 1];
      } else {
        x = v[ki - 1] + 1;
      }

      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }

      v[ki] = x;

      if (x >= n && y >= m) {
        return backtrack(trace, a, b, max, d);
      }
    }
  }

  // Fallback: everything added/removed
  return [
    ...a.map(line => ({ type: 'remove', line })),
    ...b.map(line => ({ type: 'add', line })),
  ];
}

function backtrack(trace, a, b, max, lastD) {
  const ops = [];
  let x = a.length;
  let y = b.length;

  for (let d = lastD; d >= 0; d--) {
    const v = trace[d];
    const k = x - y;
    const ki = k + max;

    let prevK;
    if (k === -d || (k !== d && v[ki - 1] < v[ki + 1])) {
      prevK = k + 1;
    } else {
      prevK = k - 1;
    }

    const prevX = v[prevK + max];
    const prevY = prevX - prevK;

    while (x > prevX && y > prevY) {
      ops.unshift({ type: 'equal', line: a[x - 1] });
      x--;
      y--;
    }

    if (d > 0) {
      if (x === prevX) {
        ops.unshift({ type: 'add', line: b[y - 1] });
        y--;
      } else {
        ops.unshift({ type: 'remove', line: a[x - 1] });
        x--;
      }
    }
  }

  return ops;
}

/**
 * Public API — diff two text blobs at line granularity.
 * @param {string} textA
 * @param {string} textB
 * @returns {{ type: 'add'|'remove'|'equal', line: string }[]}
 */
export function myersDiff(textA, textB) {
  return myersDiffLines(splitLines(textA), splitLines(textB));
}
