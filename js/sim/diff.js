// Line diff (LCS) and a diff3-style three-way merge that writes real conflict markers.

export const lines = (text) => {
  if (text == null || text === '') return [];
  const arr = text.split('\n');
  if (arr[arr.length - 1] === '') arr.pop();
  return arr;
};
export const joinLines = (arr) => (arr.length ? arr.join('\n') + '\n' : '');

/** Longest common subsequence match pairs [[i,j],...] between arrays a and b. */
function lcsPairs(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** Edit script: array of {op:' '|'-'|'+', text, oldNo, newNo}. */
export function diffLines(oldText, newText) {
  const a = lines(oldText);
  const b = lines(newText);
  const pairs = lcsPairs(a, b);
  const out = [];
  let i = 0;
  let j = 0;
  for (const [pi, pj] of [...pairs, [a.length, b.length]]) {
    while (i < pi) { out.push({ op: '-', text: a[i], oldNo: i + 1 }); i++; }
    while (j < pj) { out.push({ op: '+', text: b[j], newNo: j + 1 }); j++; }
    if (pi < a.length && pj < b.length) out.push({ op: ' ', text: a[pi], oldNo: pi + 1, newNo: pj + 1 });
    i = pi + 1;
    j = pj + 1;
  }
  return out;
}

export function diffStat(oldText, newText) {
  let add = 0;
  let del = 0;
  for (const e of diffLines(oldText, newText)) {
    if (e.op === '+') add++;
    else if (e.op === '-') del++;
  }
  return { add, del };
}

/** Group an edit script into unified hunks with `context` lines around changes. */
export function hunks(oldText, newText, context = 3) {
  const script = diffLines(oldText, newText);
  const changeIdx = script.map((e, k) => (e.op !== ' ' ? k : -1)).filter((k) => k >= 0);
  if (!changeIdx.length) return [];
  const groups = [];
  let start = Math.max(0, changeIdx[0] - context);
  let end = Math.min(script.length - 1, changeIdx[0] + context);
  for (let k = 1; k < changeIdx.length; k++) {
    const s = Math.max(0, changeIdx[k] - context);
    if (s <= end + 1) end = Math.min(script.length - 1, changeIdx[k] + context);
    else { groups.push([start, end]); start = s; end = Math.min(script.length - 1, changeIdx[k] + context); }
  }
  groups.push([start, end]);
  return groups.map(([s, e]) => {
    const body = script.slice(s, e + 1);
    let oldStart = 0;
    let newStart = 0;
    // find first line numbers
    for (let k = s; k >= 0; k--) { if (script[k].oldNo) { oldStart = script[k].oldNo + (k < s ? 1 : 0); break; } }
    for (let k = s; k >= 0; k--) { if (script[k].newNo) { newStart = script[k].newNo + (k < s ? 1 : 0); break; } }
    if (!oldStart) oldStart = body.some((x) => x.oldNo) ? 1 : 0;
    if (!newStart) newStart = body.some((x) => x.newNo) ? 1 : 0;
    const oldLen = body.filter((x) => x.op !== '+').length;
    const newLen = body.filter((x) => x.op !== '-').length;
    return { oldStart, oldLen, newStart, newLen, lines: body };
  });
}

/**
 * Three-way merge of text. Returns {text, conflict:boolean, conflicts:number}.
 * labels: {ours:'HEAD', theirs:'main'}
 */
export function merge3(base, ours, theirs, labels = { ours: 'HEAD', theirs: 'theirs' }) {
  if (ours === theirs) return { text: ours, conflict: false, conflicts: 0 };
  if (base === ours) return { text: theirs, conflict: false, conflicts: 0 };
  if (base === theirs) return { text: ours, conflict: false, conflicts: 0 };
  const O = lines(base);
  const A = lines(ours);
  const B = lines(theirs);
  const ma = new Map(lcsPairs(O, A).map(([o, a]) => [o, a]));
  const mb = new Map(lcsPairs(O, B).map(([o, b]) => [o, b]));
  const out = [];
  let conflicts = 0;
  let o = 0;
  let a = 0;
  let b = 0;
  const flush = (oEnd, aEnd, bEnd) => {
    const oh = O.slice(o, oEnd);
    const ah = A.slice(a, aEnd);
    const bh = B.slice(b, bEnd);
    const eq = (x, y) => x.length === y.length && x.every((v, k) => v === y[k]);
    if (eq(ah, bh)) out.push(...ah);
    else if (eq(oh, ah)) out.push(...bh);
    else if (eq(oh, bh)) out.push(...ah);
    else {
      // zealous: lines both sides agree on stay outside the markers, like git's default
      let pre = 0;
      while (pre < ah.length && pre < bh.length && ah[pre] === bh[pre]) pre++;
      let suf = 0;
      while (suf < ah.length - pre && suf < bh.length - pre && ah[ah.length - 1 - suf] === bh[bh.length - 1 - suf]) suf++;
      conflicts++;
      out.push(...ah.slice(0, pre), `<<<<<<< ${labels.ours}`, ...ah.slice(pre, ah.length - suf), '=======', ...bh.slice(pre, bh.length - suf), `>>>>>>> ${labels.theirs}`, ...ah.slice(ah.length - suf));
    }
  };
  // stable points: base lines matched in both
  for (let k = 0; k < O.length; k++) {
    if (ma.has(k) && mb.has(k) && ma.get(k) >= a && mb.get(k) >= b) {
      flush(k, ma.get(k), mb.get(k));
      out.push(O[k]);
      o = k + 1;
      a = ma.get(k) + 1;
      b = mb.get(k) + 1;
    }
  }
  flush(O.length, A.length, B.length);
  return { text: joinLines(out), conflict: conflicts > 0, conflicts };
}

export const hasConflictMarkers = (text) => /^(<<<<<<<|=======|>>>>>>>)( |$)/m.test(text || '');
