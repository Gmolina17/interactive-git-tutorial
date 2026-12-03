// Small shared helpers for the simulator. No DOM access in js/sim/.

/** Styled output token. A terminal line is an array of strings and tokens. */
export const tok = (cls, text) => ({ cls, text: String(text) });
export const c = {
  red: (t) => tok('red', t),
  green: (t) => tok('green', t),
  yellow: (t) => tok('yellow', t),
  blue: (t) => tok('blue', t),
  cyan: (t) => tok('cyan', t),
  magenta: (t) => tok('magenta', t),
  dim: (t) => tok('dim', t),
  bold: (t) => tok('bold', t),
};

/** Normalise a line to an array of parts. */
export function parts(line) {
  if (Array.isArray(line)) return line;
  if (line == null) return [''];
  return [line];
}

/** Plain text of a line (array of parts) or a string. */
export function plain(line) {
  if (typeof line === 'string') return line;
  if (!Array.isArray(line)) return line && line.text !== undefined ? line.text : String(line ?? '');
  return line.map((p) => (typeof p === 'string' ? p : p.text)).join('');
}

/** Deterministic 40-char hex hash of any string (two cyrb53 rounds). */
export function hash40(str) {
  const cyrb = (s, seed) => {
    let h1 = 0xdeadbeef ^ seed;
    let h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  };
  let out = '';
  let seed = 7;
  while (out.length < 40) out += cyrb(str, seed++);
  return out.slice(0, 40);
}

export const short = (h) => (h ? h.slice(0, 7) : '');

/** Split a command line into argv, honouring quotes. Returns {argv, error}. */
export function tokenize(line) {
  const argv = [];
  let cur = '';
  let quote = null;
  let has = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) { quote = null; continue; }
      if (ch === '\\' && quote === '"' && (line[i + 1] === '"' || line[i + 1] === '\\')) { cur += line[++i]; continue; }
      cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; has = true; continue; }
    if (ch === ' ' || ch === '\t') {
      if (has || cur) { argv.push(cur); cur = ''; has = false; }
      continue;
    }
    cur += ch;
    has = true;
  }
  if (quote) return { argv: null, error: 'unterminated-quote' };
  if (has || cur) argv.push(cur);
  return { argv, error: null };
}

/** Split a line on && / ; outside quotes. */
export function splitChain(line) {
  const parts = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) { if (ch === quote) quote = null; cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '&' && line[i + 1] === '&') { parts.push({ cmd: cur.trim(), op: '&&' }); cur = ''; i++; continue; }
    if (ch === ';') { parts.push({ cmd: cur.trim(), op: ';' }); cur = ''; continue; }
    cur += ch;
  }
  parts.push({ cmd: cur.trim(), op: null });
  return parts.filter((p) => p.cmd);
}

/** Parse flags generically: returns {flags:Map, args:[]}. Value flags listed in valueFlags. */
export function parseArgs(argv, valueFlags = []) {
  const flags = {};
  const args = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { args.push(...argv.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) { flags[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const name = a.slice(2);
      if (valueFlags.includes(name) && i + 1 < argv.length) { flags[name] = argv[++i]; continue; }
      flags[name] = true;
      continue;
    }
    if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) {
      const name = a.slice(1);
      if (valueFlags.includes(name) && i + 1 < argv.length) { flags[name] = argv[++i]; continue; }
      if (name.length > 1 && !valueFlags.includes(name)) {
        // combined short flags like -am "msg": expand, last one may take value
        for (let k = 0; k < name.length; k++) {
          const f = name[k];
          if (valueFlags.includes(f) && k === name.length - 1 && i + 1 < argv.length) flags[f] = argv[++i];
          else flags[f] = true;
        }
        continue;
      }
      flags[name] = true;
      continue;
    }
    args.push(a);
  }
  return { flags, args };
}

export function relTime(minutesAgo) {
  if (minutesAgo < 1) return 'just now';
  if (minutesAgo < 60) { const m = Math.round(minutesAgo); return m <= 1 ? 'about 1 minute ago' : `${m} minutes ago`; }
  const h = Math.round(minutesAgo / 60);
  if (h < 24) return h === 1 ? 'about 1 hour ago' : `about ${h} hours ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `about ${d} days ago`;
}

export function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
