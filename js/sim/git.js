// Simulated `git` command. Realistic output modelled on git 2.52.
import { c, short, parseArgs, plain } from './util.js';
import { diffLines, hunks, diffStat, hasConflictMarkers, lines as splitLines } from './diff.js';
import { LocalRepo } from './world.js';

const T = '        '; // git prints a tab before file names; shown as 8 spaces

const SUBCOMMANDS = ['add', 'blame', 'branch', 'checkout', 'clone', 'commit', 'config', 'diff', 'fetch', 'help', 'init', 'log', 'merge', 'mv', 'pull', 'push', 'reflog', 'remote', 'reset', 'restore', 'revert', 'rm', 'show', 'stash', 'status', 'switch'];

function lev(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
export function suggest(word, list) {
  let best = null;
  let bd = 3;
  for (const w of list) { const d = lev(word, w); if (d < bd) { bd = d; best = w; } }
  return best;
}

function fmtDate(ms) {
  const d = new Date(ms - 5 * 3600000);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const mons = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p = (n) => String(n).padStart(2, '0');
  return `${days[d.getUTCDay()]} ${mons[d.getUTCMonth()]} ${d.getUTCDate()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} ${d.getUTCFullYear()} -0500`;
}
function isoDate(ms) {
  const d = new Date(ms - 5 * 3600000);
  return d.toISOString().slice(0, 19).replace('T', ' ') + ' -0500';
}

// ---------- .gitignore ----------
function ignoreMatcher(tree) {
  const pats = splitLines(tree['.gitignore'] || '').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const res = pats.map((p) => {
    const dir = p.endsWith('/');
    const core = p.replace(/\/$/, '').replace(/^\//, '');
    const rx = core.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '.');
    return new RegExp(`(^|/)${rx}${dir ? '/' : '($|/)'}`);
  });
  return (path) => res.some((r) => r.test(path));
}

// ---------- status computation ----------
export function computeStatus(w, repo) {
  const head = repo.headTree();
  const index = repo.index;
  const work = w.workTree(repo);
  const ignored = ignoreMatcher(work);
  const staged = [];
  const unstaged = [];
  const untracked = [];
  const unmerged = repo.merging ? repo.merging.conflicts.filter((p) => !repo.merging.resolved.includes(p)) : [];
  for (const p of new Set([...Object.keys(head), ...Object.keys(index)])) {
    if (unmerged.includes(p)) continue;
    if (!(p in head) && p in index) staged.push({ path: p, type: 'new file' });
    else if (p in head && !(p in index)) staged.push({ path: p, type: 'deleted' });
    else if (head[p] !== index[p]) staged.push({ path: p, type: 'modified' });
  }
  for (const p of Object.keys(index)) {
    if (unmerged.includes(p)) continue;
    if (!(p in work)) unstaged.push({ path: p, type: 'deleted' });
    else if (work[p] !== index[p]) unstaged.push({ path: p, type: 'modified' });
  }
  for (const p of Object.keys(work)) if (!(p in index) && !unmerged.includes(p) && !ignored(p)) untracked.push(p);
  staged.sort((a, b) => a.path.localeCompare(b.path));
  unstaged.sort((a, b) => a.path.localeCompare(b.path));
  untracked.sort();
  return { staged, unstaged, untracked, unmerged };
}

/** Collapse untracked files into directories when nothing in that directory is tracked. */
function collapseUntracked(untracked, index) {
  const out = new Set();
  for (const p of untracked) {
    const parts = p.split('/');
    let shown = p;
    for (let k = 1; k < parts.length; k++) {
      const dir = parts.slice(0, k).join('/') + '/';
      if (!Object.keys(index).some((q) => q.startsWith(dir))) { shown = dir; break; }
    }
    out.add(shown);
  }
  return [...out].sort();
}

// ---------- helpers ----------
function needRepo(w, io) {
  const repo = w.repoAt();
  if (!repo) { io.err('fatal: not a git repository (or any of the parent directories): .git'); return null; }
  return repo;
}
function relPath(w, repo, p) {
  const abs = w.resolve(p);
  if (abs === repo.root) return '';
  if (!abs.startsWith(repo.root + '/')) return null;
  return abs.slice(repo.root.length + 1);
}
/** Expand pathspecs (files, dirs, '.', globs) against a set of candidate paths. */
function matchPaths(w, repo, specs, candidates) {
  const out = new Set();
  const missing = [];
  for (const s of specs) {
    if (s === '-A' || s === '--all') { candidates.forEach((p) => out.add(p)); continue; }
    const rel = relPath(w, repo, s);
    if (rel === null) { missing.push(s); continue; }
    let hit = false;
    if (s.includes('*')) {
      const rx = new RegExp('^' + rel.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$');
      for (const p of candidates) if (rx.test(p)) { out.add(p); hit = true; }
    } else {
      for (const p of candidates) if (rel === '' || p === rel || p.startsWith(rel + '/')) { out.add(p); hit = true; }
    }
    if (!hit) missing.push(s);
  }
  return { paths: [...out].sort(), missing };
}

function refsLabel(w, repo, hash, { color = true } = {}) {
  const labels = [];
  const headB = repo.HEAD.branch;
  if (!headB && repo.head === hash) labels.push(color ? c.cyan('HEAD') : 'HEAD');
  for (const [b, h] of Object.entries(repo.branches)) {
    if (h !== hash) continue;
    if (b === headB) labels.unshift(color ? [c.cyan('HEAD -> '), c.green(b)] : `HEAD -> ${b}`);
    else labels.push(color ? c.green(b) : b);
  }
  for (const [r, h] of Object.entries(repo.remoteRefs)) if (h === hash) labels.push(color ? c.red(r) : r);
  const def = repo.remotes.origin && w.server.repo(repo.remoteKey())?.defaultBranch;
  if (def && repo.remoteRefs['origin/' + def] === hash) {
    const i = labels.findIndex((l) => (l.text || l) === 'origin/' + def);
    if (i >= 0) labels.splice(i, 0, color ? c.red('origin/HEAD') : 'origin/HEAD');
  }
  if (!labels.length) return [];
  const flat = [];
  labels.forEach((l, i) => { if (i) flat.push(c.yellow(', ')); if (Array.isArray(l)) flat.push(...l); else flat.push(l); });
  return [c.yellow(' ('), ...flat, c.yellow(')')];
}

function statLines(w, before, after) {
  const paths = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((p) => before[p] !== after[p]).sort();
  let add = 0;
  let del = 0;
  const rows = [];
  const width = Math.max(0, ...paths.map((p) => p.length));
  for (const p of paths) {
    const s = diffStat(before[p] ?? '', after[p] ?? '');
    add += s.add;
    del += s.del;
    rows.push([' ' + p.padEnd(width) + ' | ' + String(s.add + s.del).padStart(2) + ' ', c.green('+'.repeat(Math.min(s.add, 40))), c.red('-'.repeat(Math.min(s.del, 40)))]);
  }
  return { rows, paths, add, del, summary: summaryLine(paths.length, add, del) };
}
function summaryLine(n, add, del) {
  let s = ` ${n} file${n === 1 ? '' : 's'} changed`;
  if (add || !del) s += `, ${add} insertion${add === 1 ? '' : 's'}(+)`;
  if (del) s += `, ${del} deletion${del === 1 ? '' : 's'}(-)`;
  return s;
}

function printDiff(io, path, before, after) {
  const isNew = before === undefined;
  const isDel = after === undefined;
  io.out([c.bold(`diff --git a/${path} b/${path}`)]);
  if (isNew) io.out([c.bold('new file mode 100644')]);
  if (isDel) io.out([c.bold('deleted file mode 100644')]);
  io.out([c.bold(`index ${isNew ? '0000000' : short(hashOf(before))}..${isDel ? '0000000' : short(hashOf(after))}${isNew || isDel ? '' : ' 100644'}`)]);
  io.out([c.bold(isNew ? '--- /dev/null' : `--- a/${path}`)]);
  io.out([c.bold(isDel ? '+++ /dev/null' : `+++ b/${path}`)]);
  for (const h of hunks(before ?? '', after ?? '')) {
    io.out([c.cyan(`@@ -${h.oldStart}${h.oldLen === 1 ? '' : ',' + h.oldLen} +${h.newStart}${h.newLen === 1 ? '' : ',' + h.newLen} @@`)]);
    for (const l of h.lines) {
      if (l.op === '+') io.out([c.green('+' + l.text)]);
      else if (l.op === '-') io.out([c.red('-' + l.text)]);
      else io.out([' ' + l.text]);
    }
  }
}
import { hash40 } from './util.js';
const hashOf = (s) => hash40('blob' + s);

/** Apply a target tree to work+index for a checkout, refusing to clobber local edits. */
function checkoutTree(w, repo, fromTree, toTree) {
  const work = w.workTree(repo);
  const paths = new Set([...Object.keys(fromTree), ...Object.keys(toTree)]);
  const clobber = [];
  for (const p of paths) {
    if (fromTree[p] === toTree[p]) continue;
    const dirtyIdx = repo.index[p] !== fromTree[p];
    const dirtyWork = work[p] !== fromTree[p];
    if (dirtyIdx || dirtyWork) {
      // untracked file that would be overwritten, or modified tracked file
      if (!(p in fromTree) && p in work && !(p in toTree)) continue;
      clobber.push(p);
    }
  }
  if (clobber.length) return { clobber };
  for (const p of paths) {
    if (fromTree[p] === toTree[p]) continue;
    if (p in toTree) { repo.index[p] = toTree[p]; w.writeFile(repo.root + '/' + p, toTree[p]); }
    else { delete repo.index[p]; w.removeFile(repo.root + '/' + p); }
  }
  return { clobber: [] };
}

function upstreamLine(w, repo, branch) {
  const up = repo.upstream[branch];
  if (!up) return null;
  const local = repo.branches[branch];
  const remote = repo.remoteRefs[up];
  if (remote === undefined) return [`Your branch is based on '${up}', but the upstream is gone.`, '  (use "git branch --unset-upstream" to fixup)'];
  const { ahead, behind } = w.aheadBehind(local, remote);
  if (!ahead && !behind) return [`Your branch is up to date with '${up}'.`];
  if (ahead && !behind) return [`Your branch is ahead of '${up}' by ${ahead} commit${ahead > 1 ? 's' : ''}.`, '  (use "git push" to publish your local commits)'];
  if (behind && !ahead) return [`Your branch is behind '${up}' by ${behind} commit${behind > 1 ? 's' : ''}, and can be fast-forwarded.`, '  (use "git pull" to update your local branch)'];
  return [`Your branch and '${up}' have diverged,`, `and have ${ahead} and ${behind} different commits each, respectively.`, '  (use "git pull" if you want to integrate the remote branch with yours)'];
}

// ---------- remote transport ----------
function remoteFor(w, repo, name, io) {
  const rem = repo.remotes[name];
  if (!rem) { io.err(`fatal: '${name}' does not appear to be a git repository`); io.err('fatal: Could not read from remote repository.'); io.err(''); io.err('Please make sure you have the correct access rights'); io.err('and the repository exists.'); return null; }
  const srv = w.server.repo(rem.key);
  if (!srv) { io.err('remote: Repository not found.'); io.err(`fatal: repository '${rem.url}' not found`); return null; }
  return { rem, srv };
}
function authOk(w, io, url) {
  if (w.gh.authed || w.flags.credentialManager) return true;
  io.err("remote: Support for password authentication was removed on August 13, 2021.");
  io.err(`fatal: Authentication failed for '${url}'`);
  w.emit({ kind: 'git', what: 'auth-failed' });
  return false;
}

function doFetch(w, repo, name, io, { prune = false, quiet = false } = {}) {
  const r = remoteFor(w, repo, name, io);
  if (!r) return false;
  const { rem, srv } = r;
  const changes = [];
  for (const [b, h] of Object.entries(srv.branches)) {
    const ref = `${name}/${b}`;
    const old = repo.remoteRefs[ref];
    if (old === h) continue;
    if (old === undefined) changes.push([' * [new branch]      ', b, ref]);
    else if (w.isAncestor(old, h)) changes.push([`   ${short(old)}..${short(h)}  `, b, ref]);
    else changes.push([` + ${short(old)}...${short(h)} `, b, ref, ' (forced update)']);
    repo.remoteRefs[ref] = h;
  }
  const pruned = [];
  if (prune) {
    for (const ref of Object.keys(repo.remoteRefs)) {
      if (!ref.startsWith(name + '/')) continue;
      const b = ref.slice(name.length + 1);
      if (!(b in srv.branches)) { delete repo.remoteRefs[ref]; pruned.push(ref); }
    }
  }
  if (!quiet && (changes.length || pruned.length)) {
    if (changes.length) {
      io.out('remote: Enumerating objects: 5, done.');
      io.out('remote: Counting objects: 100% (5/5), done.');
      io.out('remote: Total 3 (delta 1), reused 0 (delta 0), pack-reused 0');
      io.out('Unpacking objects: 100% (3/3), 1.02 KiB | 104.00 KiB/s, done.');
    }
    io.out(`From ${rem.url.replace(/\.git$/, '')}`);
    for (const [pre, b, ref, post = ''] of changes) io.out(`${pre}${b.padEnd(10)} -> ${ref}${post}`);
    for (const ref of pruned) io.out(` - [deleted]         (none)     -> ${ref}`);
  }
  w.emit({ kind: 'git', what: 'fetch', changes: changes.length, pruned: pruned.length });
  return true;
}

/** Merge `theirs` hash into current branch. Returns exit code. */
function doMerge(w, repo, theirs, label, io, { pullFrom = null } = {}) {
  const ours = repo.head;
  if (!theirs) { io.err(`merge: ${label} - not something we can merge`); return 1; }
  if (w.isAncestor(theirs, ours)) { io.out('Already up to date.'); return 0; }
  const st = computeStatus(w, repo);
  const incoming = w.commits.get(theirs).tree;
  const oursTree = repo.headTree();
  const touched = Object.keys({ ...incoming, ...oursTree }).filter((p) => incoming[p] !== oursTree[p]);
  const dirty = [...st.staged, ...st.unstaged].map((x) => x.path).filter((p) => touched.includes(p));
  if (dirty.length) {
    io.err(`error: Your local changes to the following files would be overwritten by merge:`);
    dirty.forEach((p) => io.err(T + p));
    io.err('Please commit your changes or stash them before you merge.');
    io.err('Aborting');
    w.emit({ kind: 'git', what: 'merge-blocked', paths: dirty });
    return 1;
  }
  if (!ours || w.isAncestor(ours, theirs)) {
    const before = repo.headTree();
    io.out(`Updating ${short(ours)}..${short(theirs)}`);
    io.out('Fast-forward');
    checkoutTree(w, repo, before, incoming);
    repo.branches[repo.branch] = theirs;
    repo.logRef(theirs, `${pullFrom ? 'pull' : 'merge ' + label}: Fast-forward`);
    const s = statLines(w, before, incoming);
    s.rows.forEach((r) => io.out(r));
    io.out(s.summary);
    for (const p of s.paths) if (!(p in before)) io.out(` create mode 100644 ${p}`);
    w.emit({ kind: 'git', what: 'merge', ff: true });
    return 0;
  }
  if (pullFrom) {
    const cfg = { ...w.config, ...repo.config };
    if (cfg['pull.rebase'] === undefined && cfg['pull.ff'] === undefined && !pullFrom.noRebase) {
      ['hint: You have divergent branches and need to specify how to reconcile them.',
        'hint: You can do so by running one of the following commands sometime before',
        'hint: your next pull:', 'hint:',
        'hint:   git config pull.rebase false  # merge',
        'hint:   git config pull.rebase true   # rebase',
        'hint:   git config pull.ff only       # fast-forward only', 'hint:',
        'hint: You can replace "git config" with "git config --global" to set a default',
        'hint: preference for all repositories. You can also pass --rebase, --no-rebase,',
        'hint: or --ff-only on the command line to override the configured default per',
        'hint: invocation.'].forEach((l) => io.err([c.yellow(l)]));
      io.err('fatal: Need to specify how to reconcile divergent branches.');
      w.emit({ kind: 'git', what: 'pull-divergent' });
      return 128;
    }
    if (cfg['pull.ff'] === 'only') { io.err('fatal: Not possible to fast-forward, aborting.'); return 128; }
  }
  const base = w.mergeBase(ours, theirs);
  const { tree, conflicts, kinds } = w.mergeTrees(base, ours, theirs, { ours: 'HEAD', theirs: label });
  const baseTree = base ? w.commits.get(base).tree : {};
  for (const p of Object.keys(tree)) if (oursTree[p] !== incoming[p] && baseTree[p] !== oursTree[p] && baseTree[p] !== incoming[p]) io.out(`Auto-merging ${p}`);
  const msg = pullFrom ? `Merge branch '${pullFrom.branch}' of ${pullFrom.url.replace(/^https:\/\//, '').replace(/\.git$/, '')}` : `Merge branch '${label}'${repo.branch && repo.branch !== 'main' ? ` into ${repo.branch}` : ''}`;
  if (conflicts.length) {
    // write merged (with markers) to work; index takes clean paths
    for (const p of Object.keys({ ...tree, ...oursTree })) {
      if (p in tree) w.writeFile(repo.root + '/' + p, tree[p]);
      else w.removeFile(repo.root + '/' + p);
      if (!conflicts.includes(p)) { if (p in tree) repo.index[p] = tree[p]; else delete repo.index[p]; }
    }
    for (const p of conflicts) io.out(kinds[p] === 'modify/delete' ? `CONFLICT (modify/delete): ${p} deleted in one branch and modified in the other.` : `CONFLICT (${kinds[p] || 'content'}): Merge conflict in ${p}`);
    io.out('Automatic merge failed; fix conflicts and then commit the result.');
    const how = Object.fromEntries(conflicts.map((p) => [p, kinds[p] === 'add/add' ? 'both added' : kinds[p] === 'modify/delete' ? (p in oursTree ? 'deleted by them' : 'deleted by us') : 'both modified']));
    repo.merging = { theirs, label, conflicts: [...conflicts], resolved: [], msg, origHead: ours, how };
    w.emit({ kind: 'git', what: 'conflict', paths: conflicts });
    return 1;
  }
  const commit = w.makeCommit({ tree, parents: [ours, theirs], message: msg, author: w.identity() });
  checkoutTree(w, repo, oursTree, tree);
  repo.branches[repo.branch] = commit.hash;
  repo.logRef(commit.hash, `${pullFrom ? 'pull' : 'merge ' + label}: Merge made by the 'ort' strategy.`);
  io.out("Merge made by the 'ort' strategy.");
  const s = statLines(w, oursTree, tree);
  s.rows.forEach((r) => io.out(r));
  io.out(s.summary);
  w.emit({ kind: 'git', what: 'merge', ff: false, hash: commit.hash });
  return 0;
}

// ---------- graph log ----------
function graphRows(w, heads) {
  const all = new Set();
  for (const h of heads) for (const a of w.ancestors(h)) all.add(a);
  const commits = [...all].map((h) => w.commits.get(h)).sort((a, b) => b.date - a.date);
  const rows = [];
  let cols = [];
  for (const cm of commits) {
    let col = cols.indexOf(cm.hash);
    if (col < 0) { cols.push(cm.hash); col = cols.length - 1; }
    // collapse duplicates of this hash
    const dups = cols.map((h, i) => (h === cm.hash && i !== col ? i : -1)).filter((i) => i >= 0);
    const marks = cols.map((h, i) => (i === col ? '*' : '|'));
    rows.push({ graph: marks.join(' ') + ' ', commit: cm });
    if (dups.length) {
      for (const d of dups.reverse()) cols.splice(d, 1);
    }
    const ps = cm.parents;
    if (ps.length === 0) cols.splice(col, 1);
    else {
      cols[col] = ps[0];
      if (ps.length > 1) {
        cols.splice(col + 1, 0, ...ps.slice(1));
        rows.push({ graph: cols.map((h, i) => (i === col + 1 ? '\\' : '|')).join(' ').replace(/\| \\/, '|\\') + ' ' });
      }
    }
    // a parent already present in another column: show merge-in line
    const seen = new Map();
    let joined = false;
    cols.forEach((h, i) => { if (seen.has(h)) joined = i; else seen.set(h, i); });
    if (joined !== false) {
      rows.push({ graph: cols.map((h, i) => (i === joined ? '/' : '|')).join(' ').replace(/\| \//, '|/') + ' ' });
      cols.splice(joined, 1);
    }
  }
  return rows;
}

// =========================================================================
export function git(w, argv, io) {
  if (!w.gitInstalled) { io.err(w.os === 'win' ? "git : The term 'git' is not recognized as the name of a cmdlet, function, script file, or operable program." : `${w.os === 'mac' ? 'zsh' : 'bash'}: command not found: git`); return 127; }
  const [sub, ...rest] = argv;
  if (!sub || sub === '--help' || sub === 'help') {
    io.out('usage: git [-v | --version] [-h | --help] <command> [<args>]');
    io.out('');
    io.out('These are common Git commands:');
    io.out('   clone     Clone a repository into a new directory');
    io.out('   add       Add file contents to the index');
    io.out('   status    Show the working tree status');
    io.out('   commit    Record changes to the repository');
    io.out('   switch    Switch branches');
    io.out('   pull      Fetch from and integrate with another repository or a local branch');
    io.out('   push      Update remote refs along with associated objects');
    io.out('   log       Show commit logs');
    return sub ? 0 : 1;
  }
  if (sub === '--version' || sub === '-v' || sub === 'version') { io.out(w.os === 'win' ? 'git version 2.52.0.windows.1' : 'git version 2.52.0'); return 0; }
  if (sub.startsWith('-')) {
    io.err(`unknown option: ${sub}`);
    io.err('usage: git [-v | --version] [-h | --help] [-C <path>] [-c <name>=<value>]');
    io.err('           <command> [<args>]');
    return 129;
  }
  const fn = CMDS[sub];
  if (!fn) {
    io.err(`git: '${sub}' is not a git command. See 'git --help'.`);
    const s = suggest(sub, SUBCOMMANDS);
    if (s) { io.err(''); io.err('The most similar command is'); io.err(T + s); }
    return 1;
  }
  return fn(w, rest, io);
}

const CMDS = {
  config(w, argv, io) {
    const { flags, args } = parseArgs(argv);
    const repo = w.repoAt();
    const scope = flags.global ? w.config : repo ? repo.config : w.config;
    if (flags.list || flags.l) {
      const merged = flags.global ? { ...w.config } : { ...w.config, ...(repo ? repo.config : {}) };
      const entries = Object.entries(merged);
      if (!entries.length && flags.global) { io.err(`fatal: unable to read config file '${w.display(w.home + '/.gitconfig', { tilde: false })}': No such file or directory`); return 128; }
      entries.forEach(([k, v]) => { const i = k.lastIndexOf('.'); io.out(`${k.slice(0, i).toLowerCase()}.${k.slice(i + 1).toLowerCase()}=${v}`); });
      return 0;
    }
    if (flags.unset) { delete scope[flags.unset === true ? args[0] : flags.unset]; return 0; }
    if (!args.length) { io.err('usage: git config [<options>]'); return 129; }
    const key = args[0];
    if (!key.includes('.')) { io.err(`error: key does not contain a section: ${key}`); return 2; }
    if (args.length === 1) {
      const find = (o) => o[Object.keys(o).find((k) => k.toLowerCase() === key.toLowerCase())];
      const v = (repo && !flags.global ? find(repo.config) : undefined) ?? find(w.config);
      if (v === undefined) return 1;
      io.out(v);
      return 0;
    }
    if (!repo && !flags.global && !flags.system) { io.err('fatal: not in a git directory'); return 128; }
    // canonical key spelling: section and name are case-insensitive
    const canon = Object.keys({ ...w.config, ...scope }).find((k) => k.toLowerCase() === key.toLowerCase()) || key;
    if (canon !== key) delete scope[canon];
    scope[key] = args[1];
    w.emit({ kind: 'git', what: 'config', key, value: scope[key], global: !!flags.global });
    return 0;
  },

  init(w, argv, io) {
    const { args } = parseArgs(argv);
    const dir = w.resolve(args[0] || '.');
    w.mkdirp(dir);
    if (w.repos.has(dir)) { io.out(`Reinitialized existing Git repository in ${w.display(dir, { tilde: false })}/.git/`); return 0; }
    const repo = new LocalRepo(w, dir);
    repo.HEAD = { branch: w.config['init.defaultBranch'] || 'master' };
    w.repos.set(dir, repo);
    if (!w.config['init.defaultBranch']) {
      io.out([c.yellow("hint: Using 'master' as the name for the initial branch. This default branch name")]);
      io.out([c.yellow("hint: will change to \"main\" in Git 3.0. To configure the initial branch name")]);
      io.out([c.yellow('hint: to use in all of your new repositories, call:')]);
      io.out([c.yellow('hint:')]);
      io.out([c.yellow('hint: \tgit config --global init.defaultBranch <name>')]);
    }
    io.out(`Initialized empty Git repository in ${w.display(dir, { tilde: false })}${w.os === 'win' ? '\\' : '/'}.git${w.os === 'win' ? '\\' : '/'}`);
    w.emit({ kind: 'git', what: 'init', root: dir });
    return 0;
  },

  clone(w, argv, io) {
    const { args } = parseArgs(argv);
    if (!args[0]) { io.err('fatal: You must specify a repository to clone.'); return 129; }
    const url = args[0];
    const key = w.server.keyFromUrl(url) || (/^[\w.-]+\/[\w.-]+$/.test(url) ? null : null);
    const srv = key && w.server.repo(key);
    const name = args[1] || (key ? key.split('/')[1] : url.split('/').pop().replace(/\.git$/, ''));
    const dest = w.resolve(name);
    if (w.exists(dest) && w.list(dest).length) { io.err(`fatal: destination path '${name}' already exists and is not an empty directory.`); return 128; }
    io.out(`Cloning into '${name}'...`);
    if (!srv) { io.err('remote: Repository not found.'); io.err(`fatal: repository '${url}' not found`); return 128; }
    const repo = new LocalRepo(w, dest);
    repo.remotes.origin = { url: w.server.urlFor(key), key };
    for (const [b, h] of Object.entries(srv.branches)) repo.remoteRefs['origin/' + b] = h;
    const def = srv.defaultBranch;
    repo.branches[def] = srv.branches[def];
    repo.upstream[def] = 'origin/' + def;
    repo.HEAD = { branch: def };
    const tree = w.commits.get(srv.branches[def]).tree;
    repo.index = { ...tree };
    w.mkdirp(dest);
    w.repos.set(dest, repo);
    w.setWorkTree(repo, tree);
    repo.logRef(srv.branches[def], `clone: from ${repo.remotes.origin.url}`);
    const n = 40 + w.ancestors(srv.branches[def]).size * 22;
    io.out(`remote: Enumerating objects: ${n}, done.`);
    io.out(`remote: Counting objects: 100% (${n}/${n}), done.`);
    io.out(`remote: Compressing objects: 100% (${Math.round(n * 0.58)}/${Math.round(n * 0.58)}), done.`);
    io.out(`remote: Total ${n} (delta 41), reused ${n - 8} (delta 37), pack-reused 0`);
    io.out(`Receiving objects: 100% (${n}/${n}), 42.10 KiB | 2.10 MiB/s, done.`);
    io.out('Resolving deltas: 100% (41/41), done.');
    w.emit({ kind: 'git', what: 'clone', key, root: dest });
    return 0;
  },

  status(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags } = parseArgs(argv);
    const st = computeStatus(w, repo);
    if (flags.s || flags.short) {
      for (const x of st.unmerged) io.out([c.red('UU'), ' ' + x]);
      const map = new Map();
      for (const s of st.staged) map.set(s.path, [s.type === 'new file' ? 'A' : s.type === 'deleted' ? 'D' : 'M', ' ']);
      for (const s of st.unstaged) { const e = map.get(s.path) || [' ', ' ']; e[1] = s.type === 'deleted' ? 'D' : 'M'; map.set(s.path, e); }
      for (const [p, [x, y]] of [...map].sort()) io.out([c.green(x), c.red(y), ' ' + p]);
      for (const p of collapseUntracked(st.untracked, repo.index)) io.out([c.red('??'), ' ' + p]);
      w.emit({ kind: 'git', what: 'status' });
      return 0;
    }
    if (repo.branch) io.out(`On branch ${repo.branch}`);
    else io.out([c.red(`HEAD detached at ${short(repo.head)}`)]);
    if (repo.branch) { const ul = upstreamLine(w, repo, repo.branch); if (ul) { ul.forEach((l) => io.out(l)); io.out(''); } }
    if (!repo.head) { if (!repo.branch || !repo.upstream[repo.branch]) io.out(''); io.out('No commits yet'); io.out(''); }
    if (repo.merging) {
      if (st.unmerged.length) {
        io.out('You have unmerged paths.');
        io.out('  (fix conflicts and run "git commit")');
        io.out('  (use "git merge --abort" to abort the merge)');
      } else {
        io.out('All conflicts fixed but you are still merging.');
        io.out('  (use "git commit" to conclude merge)');
      }
      io.out('');
    }
    let any = false;
    if (st.staged.length) {
      any = true;
      io.out('Changes to be committed:');
      io.out(repo.head ? '  (use "git restore --staged <file>..." to unstage)' : '  (use "git rm --cached <file>..." to unstage)');
      for (const s of st.staged) io.out([T, c.green(`${(s.type + ':').padEnd(12)}${s.path}`)]);
      io.out('');
    }
    if (st.unmerged.length) {
      any = true;
      io.out('Unmerged paths:');
      io.out('  (use "git add <file>..." to mark resolution)');
      for (const p of st.unmerged) io.out([T, c.red(`${((repo.merging?.how?.[p] || 'both modified') + ':').padEnd(16)}${p}`)]);
      io.out('');
    }
    if (st.unstaged.length) {
      any = true;
      io.out('Changes not staged for commit:');
      io.out('  (use "git add <file>..." to update what will be committed)');
      io.out('  (use "git restore <file>..." to discard changes in working directory)');
      for (const s of st.unstaged) io.out([T, c.red(`${(s.type + ':').padEnd(12)}${s.path}`)]);
      io.out('');
    }
    const ut = collapseUntracked(st.untracked, repo.index);
    if (ut.length) {
      any = true;
      io.out('Untracked files:');
      io.out('  (use "git add <file>..." to include in what will be committed)');
      for (const p of ut) io.out([T, c.red(p)]);
      io.out('');
    }
    if (!any) io.out(repo.head ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
    else if (!st.staged.length && !repo.merging) {
      if (st.unstaged.length) io.out('no changes added to commit (use "git add" and/or "git commit -a")');
      else io.out('nothing added to commit but untracked files present (use "git add" to track)');
    } else if (st.unmerged.length && !st.staged.length) io.out('no changes added to commit (use "git add" and/or "git commit -a")');
    w.emit({ kind: 'git', what: 'status' });
    return 0;
  },

  add(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    const specs = flags.A || flags.all ? ['.'] : args;
    if (!specs.length) { io.err('Nothing specified, nothing added.'); io.out([c.yellow("hint: Maybe you wanted to say 'git add .'?")]); return 0; }
    const work = w.workTree(repo);
    const ignored = ignoreMatcher(work);
    const candidates = [...new Set([...Object.keys(work), ...Object.keys(repo.index)])];
    const { paths, missing } = matchPaths(w, repo, specs, candidates);
    if (missing.length) { io.err(`fatal: pathspec '${missing[0]}' did not match any files`); return 128; }
    const added = [];
    for (const p of paths) {
      if (!(p in work)) { if (p in repo.index) { delete repo.index[p]; added.push(p); } continue; }
      if (!(p in repo.index) && ignored(p) && !specs.includes(p)) continue;
      if (repo.index[p] !== work[p]) added.push(p);
      repo.index[p] = work[p];
      if (repo.merging && repo.merging.conflicts.includes(p) && !repo.merging.resolved.includes(p)) {
        repo.merging.resolved.push(p);
        if (hasConflictMarkers(work[p])) w.emit({ kind: 'git', what: 'added-with-markers', path: p });
      }
    }
    w.emit({ kind: 'git', what: 'add', paths: added });
    return 0;
  },

  rm(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    const { paths, missing } = matchPaths(w, repo, args, Object.keys(repo.index));
    if (missing.length) { io.err(`fatal: pathspec '${missing[0]}' did not match any files`); return 128; }
    for (const p of paths) {
      delete repo.index[p];
      if (!flags.cached) w.removeFile(repo.root + '/' + p);
      io.out(`rm '${p}'`);
    }
    w.emit({ kind: 'git', what: 'rm', paths, cached: !!flags.cached });
    return 0;
  },

  mv(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const [a, b] = argv;
    const ra = relPath(w, repo, a);
    const rb = relPath(w, repo, b);
    if (!(ra in repo.index)) { io.err(`fatal: not under version control, source=${a}, destination=${b}`); return 128; }
    const content = w.readFile(repo.root + '/' + ra);
    w.removeFile(repo.root + '/' + ra);
    w.writeFile(repo.root + '/' + rb, content);
    delete repo.index[ra];
    repo.index[rb] = content;
    w.emit({ kind: 'git', what: 'mv' });
    return 0;
  },

  restore(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv, ['source', 's']);
    if (!args.length) { io.err('fatal: you must specify path(s) to restore'); return 128; }
    const src = flags.source || flags.s;
    let srcTree = null;
    if (src) { const h = repo.rev(src); if (!h) { io.err(`fatal: could not resolve ${src}`); return 128; } srcTree = w.commits.get(h).tree; }
    const head = repo.headTree();
    const work = w.workTree(repo);
    const staged = flags.staged || flags.S;
    const worktree = flags.worktree || flags.W || !staged;
    const candidates = [...new Set([...Object.keys(work), ...Object.keys(repo.index), ...Object.keys(head), ...Object.keys(srcTree || {})])];
    const { paths, missing } = matchPaths(w, repo, args, candidates);
    if (missing.length) { io.err(`error: pathspec '${missing[0]}' did not match any file(s) known to git`); return 1; }
    for (const p of paths) {
      if (staged) {
        const from = srcTree || head;
        if (p in from) repo.index[p] = from[p];
        else delete repo.index[p];
      }
      if (worktree) {
        const from = srcTree || repo.index;
        if (!(p in from) && !(p in repo.index) && !srcTree) continue; // untracked: leave alone
        if (p in from) w.writeFile(repo.root + '/' + p, from[p]);
        else w.removeFile(repo.root + '/' + p);
      }
    }
    w.emit({ kind: 'git', what: 'restore', paths, staged: !!staged, worktree: !!worktree });
    return 0;
  },

  commit(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags } = parseArgs(argv, ['m', 'message', 'F']);
    let msg = flags.m ?? flags.message;
    if (flags.a || flags.all) {
      const work = w.workTree(repo);
      for (const p of Object.keys(repo.index)) { if (p in work) repo.index[p] = work[p]; else delete repo.index[p]; }
    }
    if (!w.config['user.name'] && !repo.config['user.name']) {
      io.err('Author identity unknown');
      io.err('');
      io.err('*** Please tell me who you are.');
      io.err('');
      io.err('Run');
      io.err('');
      io.err('  git config --global user.email "you@example.com"');
      io.err('  git config --global user.name "Your Name"');
      io.err('');
      io.err('to set your account\'s default identity.');
      io.err('Omit --global to set the identity only in this repository.');
      io.err('');
      io.err('fatal: unable to auto-detect email address');
      return 128;
    }
    const st = computeStatus(w, repo);
    if (repo.merging && st.unmerged.length) {
      io.err('error: Committing is not possible because you have unmerged files.');
      io.err([c.yellow('hint: Fix them up in the work tree, and then use \'git add/rm <file>\'')]);
      io.err([c.yellow('hint: as appropriate to mark resolution and make a commit.')]);
      io.err('fatal: Exiting because of an unresolved conflict.');
      return 128;
    }
    if (flags.amend) {
      if (!repo.head) { io.err('fatal: You have nothing to amend.'); return 128; }
      const old = w.commits.get(repo.head);
      const commit = w.makeCommit({ tree: { ...repo.index }, parents: old.parents, message: msg ?? old.message, author: old.author, committer: w.identity() });
      repo.branches[repo.branch] = commit.hash;
      repo.logRef(commit.hash, `commit (amend): ${commit.message.split('\n')[0]}`);
      const s = statLines(w, old.parents[0] ? w.commits.get(old.parents[0]).tree : {}, commit.tree);
      io.out(`[${repo.branch} ${short(commit.hash)}] ${commit.message.split('\n')[0]}`);
      io.out(` Date: ${fmtDate(old.date)}`);
      io.out(s.summary);
      w.emit({ kind: 'git', what: 'commit', amend: true, hash: commit.hash, replaced: old.hash });
      return 0;
    }
    if (msg === undefined && !repo.merging) {
      io.err('hint: Waiting for your editor to close the file...');
      io.err('error: There was a problem with the editor. This practice terminal has no editor for commit messages.');
      io.err('Please supply the message using the -m option, for example:');
      io.err('    git commit -m "Add monthly revenue query"');
      w.emit({ kind: 'git', what: 'commit-no-message' });
      return 1;
    }
    if (msg === '' ) { io.err('Aborting commit due to empty commit message.'); return 1; }
    if (!st.staged.length && !repo.merging) {
      if (repo.branch) io.out(`On branch ${repo.branch}`);
      if (st.unstaged.length) {
        io.out('Changes not staged for commit:');
        io.out('  (use "git add <file>..." to update what will be committed)');
        for (const s of st.unstaged) io.out([T, c.red(`${(s.type + ':').padEnd(12)}${s.path}`)]);
        io.out('');
        io.out('no changes added to commit (use "git add" and/or "git commit -a")');
      } else if (st.untracked.length) {
        io.out('Untracked files:');
        for (const p of collapseUntracked(st.untracked, repo.index)) io.out([T, c.red(p)]);
        io.out('');
        io.out('nothing added to commit but untracked files present (use "git add" to track)');
      } else io.out('nothing to commit, working tree clean');
      w.emit({ kind: 'git', what: 'commit-nothing' });
      return 1;
    }
    const parents = repo.head ? [repo.head] : [];
    if (repo.merging) parents.push(repo.merging.theirs);
    const before = repo.headTree();
    const commit = w.makeCommit({ tree: { ...repo.index }, parents, message: msg ?? repo.merging.msg, author: w.identity() });
    if (repo.branch) repo.branches[repo.branch] = commit.hash;
    else repo.HEAD = { detached: commit.hash };
    const wasMerge = !!repo.merging;
    repo.merging = null;
    repo.logRef(commit.hash, `commit${parents.length === 0 ? ' (initial)' : wasMerge ? ' (merge)' : ''}: ${commit.message.split('\n')[0]}`);
    const s = statLines(w, before, commit.tree);
    io.out(`[${repo.branch || 'detached HEAD'}${parents.length === 0 ? ' (root-commit)' : ''} ${short(commit.hash)}] ${commit.message.split('\n')[0]}`);
    if (!wasMerge) {
      io.out(s.summary);
      for (const p of s.paths) {
        if (!(p in before)) io.out(` create mode 100644 ${p}`);
        else if (!(p in commit.tree)) io.out(` delete mode 100644 ${p}`);
      }
    }
    w.emit({ kind: 'git', what: 'commit', hash: commit.hash, merge: wasMerge, branch: repo.branch });
    return 0;
  },

  log(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv, ['n', 'max-count', 'author', 'grep']);
    let n = Number(flags.n ?? flags['max-count'] ?? Infinity);
    const num = argv.find((a) => /^-\d+$/.test(a));
    if (num) n = Number(num.slice(1));
    let pathFilter = null;
    let revs = [];
    for (const a of args) {
      const h = repo.rev(a.replace(/^.*\.\./, ''));
      if (h && !a.includes('/') && !(relPath(w, repo, a) in repo.index)) revs.push(h);
      else if (h && a.startsWith('origin/')) revs.push(h);
      else pathFilter = relPath(w, repo, a);
    }
    const rangeArg = args.find((a) => a.includes('..'));
    if (!repo.head && !flags.all) { io.err(`fatal: your current branch '${repo.branch}' does not have any commits yet`); return 128; }
    let heads = flags.all ? [...Object.values(repo.branches), ...Object.values(repo.remoteRefs)] : revs.length ? revs : [repo.head];
    let excluded = new Set();
    if (rangeArg) { const [from, to] = rangeArg.split('..'); excluded = w.ancestors(repo.rev(from)); heads = [repo.rev(to || 'HEAD')]; }
    let list;
    let rows = null;
    if (flags.graph) {
      rows = graphRows(w, heads.filter(Boolean)).filter((r) => !r.commit || !excluded.has(r.commit.hash));
      list = null;
    } else {
      const all = new Set();
      for (const h of heads) if (h) for (const a of w.ancestors(h)) if (!excluded.has(a)) all.add(a);
      list = [...all].map((h) => w.commits.get(h)).sort((a, b) => b.date - a.date);
      if (pathFilter) list = list.filter((cm) => { const p0 = cm.parents[0] ? w.commits.get(cm.parents[0]).tree : {}; return p0[pathFilter] !== cm.tree[pathFilter]; });
      if (flags.author) list = list.filter((cm) => cm.author.name.toLowerCase().includes(String(flags.author).toLowerCase()));
      if (flags.grep) list = list.filter((cm) => cm.message.toLowerCase().includes(String(flags.grep).toLowerCase()));
    }
    const one = flags.oneline;
    const show = (cm, prefix = '') => {
      if (one) { io.out([prefix, c.yellow(short(cm.hash)), ...refsLabel(w, repo, cm.hash), ' ' + cm.message.split('\n')[0]]); return; }
      io.out([prefix, c.yellow(`commit ${cm.hash}`), ...refsLabel(w, repo, cm.hash)]);
      const pad = prefix ? prefix.replace(/\*/, '|') : '';
      if (cm.parents.length > 1) io.out(pad + `Merge: ${cm.parents.map(short).join(' ')}`);
      io.out(pad + `Author: ${cm.author.name} <${cm.author.email}>`);
      io.out(pad + `Date:   ${fmtDate(cm.date)}`);
      io.out(pad);
      cm.message.split('\n').forEach((l) => io.out(pad + '    ' + l));
      if (flags.p || flags.patch) {
        const before = cm.parents[0] ? w.commits.get(cm.parents[0]).tree : {};
        io.out(pad);
        for (const p of Object.keys({ ...before, ...cm.tree }).sort()) if (before[p] !== cm.tree[p] && (!pathFilter || p === pathFilter)) printDiff(io, p, before[p], cm.tree[p]);
      }
      io.out(pad);
    };
    let count = 0;
    if (rows) {
      for (const r of rows) {
        if (count >= n) break;
        if (r.commit) { show(r.commit, r.graph); count++; } else io.out([c.red(r.graph)]);
      }
    } else {
      for (const cm of list) { if (count++ >= n) break; show(cm); }
    }
    w.emit({ kind: 'git', what: 'log' });
    return 0;
  },

  show(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const h = repo.rev(argv[0] || 'HEAD');
    if (!h) { io.err(`fatal: ambiguous argument '${argv[0]}': unknown revision or path not in the working tree.`); return 128; }
    return CMDS.log(w, ['-1', '-p', h], io);
  },

  diff(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    const staged = flags.staged || flags.cached;
    let a;
    let b;
    const revs = args.filter((x) => repo.rev(x.split('..')[0]) && !(relPath(w, repo, x) in repo.index));
    const paths = args.filter((x) => !revs.includes(x)).map((x) => relPath(w, repo, x));
    if (revs.length === 1 && revs[0].includes('..')) { const [x, y] = revs[0].split('..'); a = w.commits.get(repo.rev(x)).tree; b = w.commits.get(repo.rev(y || 'HEAD')).tree; }
    else if (revs.length >= 2) { a = w.commits.get(repo.rev(revs[0])).tree; b = w.commits.get(repo.rev(revs[1])).tree; }
    else if (revs.length === 1) { a = w.commits.get(repo.rev(revs[0])).tree; b = staged ? repo.index : w.workTree(repo); }
    else if (staged) { a = repo.headTree(); b = repo.index; }
    else {
      a = repo.index;
      const work = w.workTree(repo);
      b = {};
      for (const p of Object.keys(repo.index)) if (p in work) b[p] = work[p];
      if (repo.merging) for (const p of repo.merging.conflicts) if (!repo.merging.resolved.includes(p)) { a = { ...a, [p]: repo.headTree()[p] }; b[p] = work[p]; }
    }
    const all = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    let shown = 0;
    for (const p of all) {
      if (paths.length && !paths.some((q) => q === '' || p === q || p.startsWith(q + '/'))) continue;
      if (a[p] === b[p]) continue;
      if (flags.stat) continue;
      printDiff(io, p, a[p], b[p]);
      shown++;
    }
    if (flags.stat) { const s = statLines(w, a, b); s.rows.forEach((r) => io.out(r)); if (s.paths.length) io.out(s.summary); }
    w.emit({ kind: 'git', what: 'diff', staged: !!staged, shown });
    return 0;
  },

  branch(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv, ['u', 'set-upstream-to']);
    const del = flags.d || flags.delete || flags.D;
    if (del) {
      if (!args.length) { io.err('fatal: branch name required'); return 128; }
      for (const b of args) {
        if (!(b in repo.branches)) { io.err(`error: branch '${b}' not found`); return 1; }
        if (b === repo.branch) { io.err(`error: cannot delete branch '${b}' used by worktree at '${w.display(repo.root, { tilde: false })}'`); return 1; }
        const h = repo.branches[b];
        const up = repo.upstream[b] && repo.remoteRefs[repo.upstream[b]];
        const merged = w.isAncestor(h, repo.head) || (up && w.isAncestor(h, up));
        if (!flags.D && !(flags.d && flags.f) && !merged) {
          io.err(`error: the branch '${b}' is not fully merged`);
          io.err([c.yellow(`hint: If you are sure you want to delete it, run 'git branch -D ${b}'`)]);
          io.err([c.yellow('hint: Disable this message with "git config set advice.forceDeleteBranch false"')]);
          w.emit({ kind: 'git', what: 'branch-not-merged', branch: b });
          return 1;
        }
        delete repo.branches[b];
        delete repo.upstream[b];
        if (!flags.D && !w.isAncestor(h, repo.head) && up) { io.err(`warning: deleting branch '${b}' that has been merged to`); io.err(`         'refs/remotes/${repo.upstream[b]}', but not yet merged to HEAD`); }
        io.out(`Deleted branch ${b} (was ${short(h)}).`);
        w.emit({ kind: 'git', what: 'branch-delete', branch: b });
      }
      return 0;
    }
    if (flags.m || flags.M) {
      const [from, to] = args.length === 2 ? args : [repo.branch, args[0]];
      repo.branches[to] = repo.branches[from];
      delete repo.branches[from];
      if (repo.HEAD.branch === from) repo.HEAD = { branch: to };
      w.emit({ kind: 'git', what: 'branch-rename', from, to });
      return 0;
    }
    if (flags['unset-upstream']) { delete repo.upstream[repo.branch]; return 0; }
    if (flags.u || flags['set-upstream-to']) { repo.upstream[repo.branch] = flags.u || flags['set-upstream-to']; io.out(`branch '${repo.branch}' set up to track '${repo.upstream[repo.branch]}'.`); return 0; }
    if (args.length && !flags.a && !flags.r && !flags.l && !flags.list) {
      const b = args[0];
      if (b in repo.branches) { io.err(`fatal: a branch named '${b}' already exists`); return 128; }
      const h = args[1] ? repo.rev(args[1]) : repo.head;
      if (!h) { io.err(`fatal: not a valid object name: '${args[1] || repo.branch}'`); return 128; }
      repo.branches[b] = h;
      w.emit({ kind: 'git', what: 'branch-create', branch: b });
      return 0;
    }
    const names = Object.keys(repo.branches).sort();
    if (!flags.r) {
      if (!repo.HEAD.branch) io.out(['* ', c.green(`(HEAD detached at ${short(repo.head)})`)]);
      for (const b of names) {
        const line = b === repo.branch ? ['* ', c.green(b)] : ['  ' + b];
        if (flags.v || flags.vv) {
          line.push(' '.repeat(Math.max(1, 28 - b.length)) + c.yellow(short(repo.branches[b])).text + ' ');
          if (flags.vv && repo.upstream[b]) line.push(c.blue(`[${repo.upstream[b]}]`), ' ');
          line.push(w.commits.get(repo.branches[b]).message.split('\n')[0]);
        }
        io.out(line);
      }
      if (!names.length && repo.branch) io.out(['* ', c.green(repo.branch)]);
    }
    if (flags.a || flags.r || flags.all) {
      const remotes = Object.keys(repo.remoteRefs).sort();
      const def = w.server.repo(repo.remoteKey())?.defaultBranch;
      if (def && remotes.length) io.out(['  ', c.red(`${flags.r ? '' : 'remotes/'}origin/HEAD`), ` -> origin/${def}`]);
      for (const r of remotes) io.out(['  ', c.red(`${flags.r ? '' : 'remotes/'}${r}`)]);
    }
    w.emit({ kind: 'git', what: 'branch-list', all: !!flags.a });
    return 0;
  },

  switch(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv, ['c', 'C', 'create']);
    const createName = flags.c || flags.C || flags.create;
    if (createName === true) { io.err("error: switch `c' requires a value"); return 129; }
    if (createName) return switchTo(w, repo, createName, io, { create: true, start: args[0] });
    if (flags.detach || flags.d) return switchTo(w, repo, args[0], io, { detach: true });
    if (args[0] === '-') { const prev = repo.reflog.find((r) => /^checkout: moving from /.test(r.msg)); const from = prev ? /moving from (\S+) to/.exec(prev.msg)[1] : null; if (!from) { io.err('fatal: invalid reference: @{-1}'); return 128; } return switchTo(w, repo, from, io, {}); }
    if (!args[0]) { io.err('fatal: missing branch or commit argument'); return 128; }
    return switchTo(w, repo, args[0], io, {});
  },

  checkout(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv, ['b', 'B']);
    if (argv.includes('--')) return CMDS.restore(w, argv.slice(argv.indexOf('--') + 1), io);
    if (flags.b || flags.B) return switchTo(w, repo, flags.b || flags.B, io, { create: true, start: args[0] });
    if (!args[0]) { io.out(`Your branch is up to date with '${repo.upstream[repo.branch] || 'origin/' + repo.branch}'.`); return 0; }
    const target = args[0];
    if (!(target in repo.branches) && !repo.remoteRefs['origin/' + target] && !repo.rev(target)) {
      if (relPath(w, repo, target) in repo.index) return CMDS.restore(w, args, io);
    }
    if (!(target in repo.branches) && !repo.remoteRefs['origin/' + target] && repo.rev(target)) return switchTo(w, repo, target, io, { detach: true });
    return switchTo(w, repo, target, io, {});
  },

  merge(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv, ['m']);
    if (flags.abort) {
      if (!repo.merging) { io.err('fatal: There is no merge to abort (MERGE_HEAD missing).'); return 128; }
      const tree = repo.headTree();
      repo.index = { ...tree };
      w.setWorkTree(repo, { ...tree, ...untrackedOnly(w, repo, tree) });
      repo.merging = null;
      w.emit({ kind: 'git', what: 'merge-abort' });
      return 0;
    }
    if (flags.continue) return CMDS.commit(w, [], io);
    if (repo.merging) { io.err('error: Merging is not possible because you have unmerged files.'); io.err('fatal: Exiting because of an unresolved conflict.'); return 128; }
    if (!args[0]) { io.err('fatal: No remote for the current branch.'); return 128; }
    const theirs = repo.rev(args[0]);
    return doMerge(w, repo, theirs, args[0], io);
  },

  remote(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    if (args[0] === 'add') {
      const [, name, url] = args;
      if (repo.remotes[name]) { io.err(`error: remote ${name} already exists.`); return 3; }
      repo.remotes[name] = { url, key: w.server.keyFromUrl(url) };
      w.emit({ kind: 'git', what: 'remote-add', name });
      return 0;
    }
    if (args[0] === 'set-url') { repo.remotes[args[1]] = { url: args[2], key: w.server.keyFromUrl(args[2]) }; return 0; }
    if (args[0] === 'remove' || args[0] === 'rm') { delete repo.remotes[args[1]]; return 0; }
    for (const [name, r] of Object.entries(repo.remotes)) {
      if (flags.v || flags.verbose) { io.out(`${name}\t${r.url} (fetch)`); io.out(`${name}\t${r.url} (push)`); }
      else io.out(name);
    }
    w.emit({ kind: 'git', what: 'remote-list' });
    return 0;
  },

  fetch(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    const name = args[0] || 'origin';
    if (!repo.remotes[name]) { io.err(`fatal: '${name}' does not appear to be a git repository`); return 128; }
    if (!authOk(w, io, repo.remotes[name].url)) return 128;
    return doFetch(w, repo, name, io, { prune: flags.prune || flags.p }) ? 0 : 128;
  },

  pull(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    if (repo.merging) { io.err('error: Pulling is not possible because you have unmerged files.'); io.err([c.yellow("hint: Fix them up in the work tree, and then use 'git add/rm <file>'")]); io.err('fatal: Exiting because of an unresolved conflict.'); return 128; }
    let remote = args[0];
    let branch = args[1];
    if (!remote) {
      const up = repo.upstream[repo.branch];
      if (!up) {
        io.err('There is no tracking information for the current branch.');
        io.err('Please specify which branch you want to merge with.');
        io.err('See git-pull(1) for details.');
        io.err('');
        io.err('    git pull <remote> <branch>');
        io.err('');
        io.err('If you wish to set tracking information for this branch you can do so with:');
        io.err('');
        io.err(`    git branch --set-upstream-to=origin/<branch> ${repo.branch}`);
        w.emit({ kind: 'git', what: 'pull-no-upstream' });
        return 1;
      }
      [remote, branch] = [up.split('/')[0], up.split('/').slice(1).join('/')];
    }
    if (!branch) branch = repo.branch;
    if (!repo.remotes[remote]) { io.err(`fatal: '${remote}' does not appear to be a git repository`); return 128; }
    if (!authOk(w, io, repo.remotes[remote].url)) return 128;
    const before = repo.remoteRefs[`${remote}/${branch}`];
    if (!doFetch(w, repo, remote, io, { quiet: true })) return 128;
    const after = repo.remoteRefs[`${remote}/${branch}`];
    const url = repo.remotes[remote].url;
    if (after === undefined) { io.err(`fatal: couldn't find remote ref ${branch}`); return 1; }
    if (before !== after) {
      io.out(`From ${url.replace(/\.git$/, '')}`);
      io.out(args[1] ? ` * branch            ${branch}       -> FETCH_HEAD` : `   ${short(before)}..${short(after)}  ${branch.padEnd(10)} -> ${remote}/${branch}`);
    } else if (args[1]) {
      io.out(`From ${url.replace(/\.git$/, '')}`);
      io.out(` * branch            ${branch}       -> FETCH_HEAD`);
    }
    const code = doMerge(w, repo, after, args[1] ? branch : `${remote}/${branch}`, io, { pullFrom: { branch, url, noRebase: !!flags['no-rebase'] } });
    w.emit({ kind: 'git', what: 'pull', code });
    return code;
  },

  push(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    const setUp = flags.u || flags['set-upstream'];
    const force = flags.force || flags.f || flags['force-with-lease'];
    let remote = args[0];
    let spec = args[1];
    if (flags.delete || flags.d) {
      const r = remoteFor(w, repo, remote || 'origin', io);
      if (!r) return 128;
      w.server.deleteBranch(r.rem.key, spec);
      delete repo.remoteRefs[`${remote || 'origin'}/${spec}`];
      io.out(`To ${r.rem.url}`);
      io.out(` - [deleted]         ${spec}`);
      return 0;
    }
    if (!remote) {
      const up = repo.upstream[repo.branch];
      if (!up) {
        io.err(`fatal: The current branch ${repo.branch} has no upstream branch.`);
        io.err('To push the current branch and set the remote as upstream, use');
        io.err('');
        io.err(`    git push --set-upstream origin ${repo.branch}`);
        io.err('');
        io.err("To have this happen automatically for branches without a tracking");
        io.err("upstream, see 'push.autoSetupRemote' in 'git help config'.");
        io.err('');
        w.emit({ kind: 'git', what: 'push-no-upstream' });
        return 128;
      }
      remote = up.split('/')[0];
      spec = up.split('/').slice(1).join('/');
      if (spec !== repo.branch) spec = `${repo.branch}:${spec}`;
    }
    if (!spec || spec === 'HEAD') spec = repo.branch;
    const [src, dst = src] = spec.split(':');
    const r = remoteFor(w, repo, remote, io);
    if (!r) return 128;
    if (!authOk(w, io, r.rem.url)) return 128;
    const local = repo.rev(src);
    if (!local) { io.err(`error: src refspec ${src} does not match any`); io.err(`error: failed to push some refs to '${r.rem.url}'`); return 1; }
    const remoteH = r.srv.branches[dst];
    if (remoteH === local) {
      io.out('Everything up-to-date');
      if (setUp) { repo.upstream[src] = `${remote}/${dst}`; io.out(`branch '${src}' set up to track '${remote}/${dst}'.`); }
      return 0;
    }
    if (remoteH && !w.isAncestor(remoteH, local) && !force) {
      const known = Object.values(repo.remoteRefs).some((h) => w.isAncestor(remoteH, h));
      io.out(`To ${r.rem.url}`);
      io.err([c.red(` ! [rejected]        ${src} -> ${dst} (${known ? 'non-fast-forward' : 'fetch first'})`)]);
      io.err(`error: failed to push some refs to '${r.rem.url}'`);
      if (known) {
        io.err([c.yellow('hint: Updates were rejected because the tip of your current branch is behind')]);
        io.err([c.yellow("hint: its remote counterpart. If you want to integrate the remote changes,")]);
        io.err([c.yellow("hint: use 'git pull' before pushing again.")]);
      } else {
        io.err([c.yellow('hint: Updates were rejected because the remote contains work that you do not')]);
        io.err([c.yellow('hint: have locally. This is usually caused by another repository pushing to')]);
        io.err([c.yellow("hint: the same ref. If you want to integrate the remote changes, use")]);
        io.err([c.yellow("hint: 'git pull' before pushing again.")]);
      }
      io.err([c.yellow("hint: See the 'Note about fast-forwards' in 'git push --help' for details.")]);
      w.emit({ kind: 'git', what: 'push-rejected', branch: dst });
      return 1;
    }
    const known = new Set();
    for (const h of Object.values(r.srv.branches)) for (const a of w.ancestors(h)) known.add(a);
    const newCommits = [...w.ancestors(local)].filter((h) => !known.has(h)).length;
    const objs = newCommits * 3 + 2;
    io.out(`Enumerating objects: ${objs + 2}, done.`);
    io.out(`Counting objects: 100% (${objs + 2}/${objs + 2}), done.`);
    io.out('Delta compression using up to 8 threads');
    io.out(`Compressing objects: 100% (${objs}/${objs}), done.`);
    io.out(`Writing objects: 100% (${objs}/${objs}), ${(0.4 + newCommits * 0.31).toFixed(2)} KiB | ${(0.4 + newCommits * 0.31).toFixed(2)} MiB/s, done.`);
    io.out(`Total ${objs} (delta ${newCommits}), reused 0 (delta 0), pack-reused 0`);
    const isNew = w.server.pushBranch(r.rem.key, dst, local);
    const srv = r.srv;
    if (isNew && dst !== srv.defaultBranch) {
      io.out('remote: ');
      io.out(`remote: Create a pull request for '${dst}' on GitHub by visiting:`);
      io.out(`remote:      https://github.com/${r.rem.key}/pull/new/${dst}`);
      io.out('remote: ');
    }
    io.out(`To ${r.rem.url}`);
    if (isNew) io.out(` * [new branch]      ${src} -> ${dst}`);
    else if (force && remoteH && !w.isAncestor(remoteH, local)) io.out(` + ${short(remoteH)}...${short(local)} ${src} -> ${dst} (forced update)`);
    else io.out(`   ${short(remoteH)}..${short(local)}  ${src} -> ${dst}`);
    repo.remoteRefs[`${remote}/${dst}`] = local;
    if (setUp) { repo.upstream[src] = `${remote}/${dst}`; io.out(`branch '${src}' set up to track '${remote}/${dst}'.`); }
    w.emit({ kind: 'git', what: 'push', branch: dst, isNew, commits: newCommits, key: r.rem.key });
    return 0;
  },

  stash(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const sub = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'push';
    const rest = sub === argv[0] ? argv.slice(1) : argv;
    const head = repo.headTree();
    const label = () => `WIP on ${repo.branch}: ${short(repo.head)} ${w.commits.get(repo.head).message.split('\n')[0]}`;
    if (sub === 'push' || sub === 'save') {
      const { flags } = parseArgs(rest, ['m', 'message']);
      const st = computeStatus(w, repo);
      if (!st.staged.length && !st.unstaged.length) { io.out('No local changes to save'); return 0; }
      const work = w.workTree(repo);
      const entry = { index: { ...repo.index }, work: {}, base: repo.head, msg: flags.m ? `On ${repo.branch}: ${flags.m}` : label() };
      for (const p of new Set([...Object.keys(repo.index), ...Object.keys(head)])) entry.work[p] = work[p];
      repo.stash.unshift(entry);
      repo.index = { ...head };
      for (const p of Object.keys(entry.work)) { if (p in head) w.writeFile(repo.root + '/' + p, head[p]); else w.removeFile(repo.root + '/' + p); }
      io.out(`Saved working directory and index state ${entry.msg}`);
      w.emit({ kind: 'git', what: 'stash' });
      return 0;
    }
    if (sub === 'list') { repo.stash.forEach((s, i) => io.out(`stash@{${i}}: ${s.msg}`)); return 0; }
    if (sub === 'pop' || sub === 'apply') {
      const entry = repo.stash[0];
      if (!entry) { io.err('No stash entries found.'); return 1; }
      for (const [p, v] of Object.entries(entry.work)) {
        if (v === undefined) w.removeFile(repo.root + '/' + p);
        else w.writeFile(repo.root + '/' + p, v);
        if (entry.index[p] !== undefined && !(p in repo.index)) repo.index[p] = entry.index[p];
      }
      if (sub === 'pop') repo.stash.shift();
      CMDS.status(w, [], io);
      if (sub === 'pop') io.out(`Dropped refs/stash@{0} (${hash40(entry.msg).slice(0, 40)})`);
      w.emit({ kind: 'git', what: 'stash-pop' });
      return 0;
    }
    if (sub === 'drop') { if (!repo.stash.length) { io.err('No stash entries found.'); return 1; } repo.stash.shift(); io.out('Dropped refs/stash@{0}'); return 0; }
    io.err(`error: unknown subcommand: ${sub}`);
    return 129;
  },

  reset(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { flags, args } = parseArgs(argv);
    const mode = flags.hard ? 'hard' : flags.soft ? 'soft' : 'mixed';
    const maybeRev = args[0] && repo.rev(args[0]);
    if (args.length && !maybeRev) {
      // git reset <file>: unstage
      return CMDS.restore(w, ['--staged', ...args], io);
    }
    const target = maybeRev || repo.head;
    const old = repo.head;
    const tree = w.commits.get(target).tree;
    if (repo.branch) repo.branches[repo.branch] = target;
    else repo.HEAD = { detached: target };
    if (mode !== 'soft') repo.index = { ...tree };
    if (mode === 'hard') { w.setWorkTree(repo, { ...tree, ...untrackedOnly(w, repo, tree) }); repo.merging = null; io.out(`HEAD is now at ${short(target)} ${w.commits.get(target).message.split('\n')[0]}`); }
    if (mode === 'mixed') {
      const st = computeStatus(w, repo);
      if (st.unstaged.length) { io.out('Unstaged changes after reset:'); st.unstaged.forEach((s) => io.out(`${s.type === 'deleted' ? 'D' : 'M'}\t${s.path}`)); }
    }
    repo.logRef(target, `reset: moving to ${args[0] || 'HEAD'}`);
    w.emit({ kind: 'git', what: 'reset', mode, from: old, to: target });
    return 0;
  },

  revert(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const { args, flags } = parseArgs(argv);
    const h = repo.rev(args[0]);
    if (!h) { io.err(`fatal: bad revision '${args[0]}'`); return 128; }
    const target = w.commits.get(h);
    const parent = target.parents[0];
    const before = repo.headTree();
    const { tree, conflicts } = w.mergeTrees(h, repo.head, parent, { ours: 'HEAD', theirs: `parent of ${short(h)} (${target.message.split('\n')[0]})` });
    if (conflicts.length) {
      w.setWorkTree(repo, tree);
      conflicts.forEach((p) => io.out(`CONFLICT (content): Merge conflict in ${p}`));
      io.err(`error: could not revert ${short(h)}... ${target.message.split('\n')[0]}`);
      repo.merging = { theirs: parent, label: 'revert', conflicts, resolved: [], msg: `Revert "${target.message.split('\n')[0]}"` };
      return 1;
    }
    const msg = `Revert "${target.message.split('\n')[0]}"\n\nThis reverts commit ${h}.`;
    const commit = w.makeCommit({ tree, parents: [repo.head], message: msg, author: w.identity() });
    checkoutTree(w, repo, before, tree);
    repo.branches[repo.branch] = commit.hash;
    repo.logRef(commit.hash, `revert: ${msg.split('\n')[0]}`);
    const s = statLines(w, before, tree);
    io.out(`[${repo.branch} ${short(commit.hash)}] ${msg.split('\n')[0]}`);
    io.out(s.summary);
    w.emit({ kind: 'git', what: 'revert', hash: commit.hash, reverted: h, noEdit: !!flags['no-edit'] });
    return 0;
  },

  reflog(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const seen = new Set();
    repo.reflog.forEach((r, i) => {
      const deco = seen.has(r.hash) ? [] : refsLabel(w, repo, r.hash);
      seen.add(r.hash);
      io.out([c.yellow(short(r.hash)), ...deco, ' ', `HEAD@{${i}}: ${r.msg}`]);
    });
    w.emit({ kind: 'git', what: 'reflog' });
    return 0;
  },

  blame(w, argv, io) {
    const repo = needRepo(w, io);
    if (!repo) return 128;
    const p = relPath(w, repo, argv[argv.length - 1]);
    if (!repo.head || !(p in repo.headTree())) { io.err(`fatal: no such path '${argv[argv.length - 1]}' in HEAD`); return 128; }
    // first-parent chain oldest -> newest, carry attributions through diffs
    const chain = [];
    for (let h = repo.head; h; h = w.commits.get(h).parents[0]) chain.unshift(w.commits.get(h));
    let attr = [];
    let prev = '';
    for (const cm of chain) {
      const cur = cm.tree[p];
      if (cur === undefined) { attr = []; prev = ''; continue; }
      if (cur === prev) continue;
      const next = [];
      let k = 0;
      for (const e of diffLines(prev, cur)) {
        if (e.op === ' ') next.push(attr[k++]);
        else if (e.op === '-') k++;
        else next.push(cm);
      }
      attr = next;
      prev = cur;
    }
    const ls = splitLines(prev);
    ls.forEach((l, i) => {
      const cm = attr[i];
      const root = !cm.parents.length;
      io.out([c.yellow(`${root ? '^' + short(cm.hash).slice(0, 7) : short(cm.hash)}`), ` (${cm.author.name.padEnd(10)} ${isoDate(cm.date)} ${String(i + 1).padStart(2)}) ${l}`]);
    });
    w.emit({ kind: 'git', what: 'blame', path: p });
    return 0;
  },
};

function untrackedOnly(w, repo, tree) {
  const work = w.workTree(repo);
  const out = {};
  for (const [p, v] of Object.entries(work)) if (!(p in repo.index) && !(p in tree)) out[p] = v;
  return out;
}

function switchTo(w, repo, name, io, { create = false, start = null, detach = false }) {
  if (repo.merging) { io.err('fatal: You are in the middle of a merge -- cannot switch branches.'); return 128; }
  const fromTree = repo.headTree();
  const prevName = repo.branch || short(repo.head);
  if (create) {
    if (name in repo.branches) { io.err(`fatal: a branch named '${name}' already exists`); return 128; }
    const h = start ? repo.rev(start) : repo.head;
    if (start && !h) { io.err(`fatal: invalid reference: ${start}`); return 128; }
    const res = checkoutTree(w, repo, fromTree, h ? w.commits.get(h).tree : {});
    if (res.clobber.length) return clobberErr(w, io, res.clobber);
    repo.branches[name] = h;
    if (start && start.startsWith('origin/')) { repo.upstream[name] = start; io.out(`branch '${name}' set up to track '${start}'.`); }
    repo.HEAD = { branch: name };
    repo.logRef(h, `checkout: moving from ${prevName} to ${name}`);
    io.out(`Switched to a new branch '${name}'`);
    w.emit({ kind: 'git', what: 'switch', branch: name, created: true });
    return 0;
  }
  if (detach) {
    const h = repo.rev(name);
    if (!h) { io.err(`fatal: invalid reference: ${name}`); return 128; }
    const res = checkoutTree(w, repo, fromTree, w.commits.get(h).tree);
    if (res.clobber.length) return clobberErr(w, io, res.clobber);
    repo.HEAD = { detached: h };
    repo.logRef(h, `checkout: moving from ${prevName} to ${name}`);
    io.out(`Note: switching to '${name}'.`);
    io.out('');
    io.out("You are in 'detached HEAD' state. You can look around, make experimental");
    io.out('changes and commit them, and you can discard any commits you make in this');
    io.out('state without impacting any branches by switching back to a branch.');
    io.out('');
    io.out(`HEAD is now at ${short(h)} ${w.commits.get(h).message.split('\n')[0]}`);
    w.emit({ kind: 'git', what: 'switch', detached: true });
    return 0;
  }
  if (repo.branch === name) { io.out(`Already on '${name}'`); const ul = upstreamLine(w, repo, name); if (ul) ul.forEach((l) => io.out(l)); return 0; }
  if (!(name in repo.branches)) {
    const rref = repo.remoteRefs['origin/' + name];
    if (rref === undefined) {
      io.err(`fatal: invalid reference: ${name}`);
      w.emit({ kind: 'git', what: 'switch-missing', branch: name });
      return 128;
    }
    const res = checkoutTree(w, repo, fromTree, w.commits.get(rref).tree);
    if (res.clobber.length) return clobberErr(w, io, res.clobber);
    repo.branches[name] = rref;
    repo.upstream[name] = 'origin/' + name;
    repo.HEAD = { branch: name };
    repo.logRef(rref, `checkout: moving from ${prevName} to ${name}`);
    io.out(`branch '${name}' set up to track 'origin/${name}'.`);
    io.out(`Switched to a new branch '${name}'`);
    w.emit({ kind: 'git', what: 'switch', branch: name, created: true, tracking: true });
    return 0;
  }
  const res = checkoutTree(w, repo, fromTree, w.commits.get(repo.branches[name]).tree);
  if (res.clobber.length) return clobberErr(w, io, res.clobber);
  repo.HEAD = { branch: name };
  repo.logRef(repo.branches[name], `checkout: moving from ${prevName} to ${name}`);
  const st = computeStatus(w, repo);
  for (const s of st.staged) io.out(`${s.type === 'new file' ? 'A' : s.type === 'deleted' ? 'D' : 'M'}\t${s.path}`);
  for (const s of st.unstaged) io.out(`${s.type === 'deleted' ? 'D' : 'M'}\t${s.path}`);
  io.out(`Switched to branch '${name}'`);
  const ul = upstreamLine(w, repo, name);
  if (ul) ul.forEach((l) => io.out(l));
  w.emit({ kind: 'git', what: 'switch', branch: name });
  return 0;
}
function clobberErr(w, io, paths) {
  io.err('error: Your local changes to the following files would be overwritten by checkout:');
  paths.forEach((p) => io.err(T + p));
  io.err('Please commit your changes or stash them before you switch branches.');
  io.err('Aborting');
  w.emit({ kind: 'git', what: 'switch-blocked', paths });
  return 1;
}

export { plain };
