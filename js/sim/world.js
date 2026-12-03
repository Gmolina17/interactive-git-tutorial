// The single shared simulated world: file system, commit store, local repos,
// the fake GitHub server, and an event bus. Terminal, GitHub panel and editor
// tours all read and mutate this one object.

import { hash40, short, slugify } from './util.js';
import { merge3 } from './diff.js';

const START = Date.UTC(2026, 11, 1, 14, 0, 0); // 1 Dec 2026, 09:00 in UTC-5

export const OS_LIST = ['mac', 'win', 'linux'];

export class World {
  constructor({ os = 'mac' } = {}) {
    this.os = os;
    this.me = { name: 'Ana Rojas', login: 'ana-rojas', email: 'ana.rojas@acme.com' };
    this.home = '/home/ana';
    this.cwd = this.home;
    this.files = new Map(); // abs path -> content
    this.dirs = new Set(['/', '/home', this.home]);
    this.commits = new Map(); // hash -> commit
    this.repos = new Map(); // abs root -> LocalRepo
    this.config = {}; // global git config
    this.gh = { installed: true, authed: false, config: { git_protocol: 'https', editor: '' }, aliases: {} };
    this.gitInstalled = true;
    this.server = new Server(this);
    this.browser = { url: null, history: [] };
    this.editor = { open: null }; // {path}
    this.clock = START;
    this.counter = 0;
    this.listeners = new Set();
    this.log = []; // events
    this.flags = {}; // free-form lesson flags
  }

  // ---------- events ----------
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(ev) {
    ev.at = this.log.length;
    this.log.push(ev);
    for (const fn of this.listeners) fn(ev, this);
  }

  tick(min = 1) { this.clock += min * 60000; return this.clock; }

  // ---------- paths ----------
  resolve(p, from = this.cwd) {
    if (p == null || p === '') return from;
    let s = String(p).replace(/\\/g, '/');
    s = s.replace(/^[a-zA-Z]:\/Users\/ana/i, this.home).replace(/^\/Users\/ana/, this.home);
    if (s === '~' || s.startsWith('~/')) s = this.home + s.slice(1);
    if (s.startsWith('$HOME')) s = this.home + s.slice(5);
    const parts = (s.startsWith('/') ? s : from + '/' + s).split('/');
    const stack = [];
    for (const part of parts) {
      if (!part || part === '.') continue;
      if (part === '..') stack.pop();
      else stack.push(part);
    }
    return '/' + stack.join('/');
  }

  /** Path as the learner's OS would show it. */
  display(abs, { tilde = true } = {}) {
    if (this.os === 'win') {
      const p = abs.startsWith(this.home) ? 'C:\\Users\\ana' + abs.slice(this.home.length) : abs;
      return p.replace(/\//g, '\\');
    }
    const homeShown = this.os === 'mac' ? '/Users/ana' : '/home/ana';
    if (tilde && abs.startsWith(this.home)) return '~' + abs.slice(this.home.length);
    return abs.startsWith(this.home) ? homeShown + abs.slice(this.home.length) : abs;
  }

  // ---------- file system ----------
  mkdirp(abs) {
    const parts = abs.split('/').filter(Boolean);
    let cur = '';
    for (const p of parts) { cur += '/' + p; this.dirs.add(cur); }
  }
  writeFile(abs, content) {
    this.mkdirp(abs.slice(0, abs.lastIndexOf('/')) || '/');
    this.files.set(abs, content);
  }
  readFile(abs) { return this.files.get(abs); }
  exists(abs) { return this.files.has(abs) || this.dirs.has(abs); }
  isDir(abs) { return this.dirs.has(abs); }
  removeFile(abs) { this.files.delete(abs); }
  removeTree(abs) {
    for (const k of [...this.files.keys()]) if (k === abs || k.startsWith(abs + '/')) this.files.delete(k);
    for (const d of [...this.dirs]) if (d === abs || d.startsWith(abs + '/')) this.dirs.delete(d);
  }
  list(abs) {
    const names = new Map();
    const pre = abs === '/' ? '/' : abs + '/';
    for (const d of this.dirs) if (d.startsWith(pre) && d !== abs) { const n = d.slice(pre.length).split('/')[0]; names.set(n, 'dir'); }
    for (const f of this.files.keys()) if (f.startsWith(pre)) {
      const rest = f.slice(pre.length);
      const n = rest.split('/')[0];
      if (!names.has(n)) names.set(n, rest.includes('/') ? 'dir' : 'file');
    }
    return [...names.entries()].map(([name, type]) => ({ name, type })).sort((x, y) => x.name.localeCompare(y.name));
  }

  // ---------- repos ----------
  repoAt(abs = this.cwd) {
    let best = null;
    for (const root of this.repos.keys()) {
      if ((abs === root || abs.startsWith(root + '/')) && (!best || root.length > best.length)) best = root;
    }
    return best ? this.repos.get(best) : null;
  }

  /** Working tree of a repo as {relPath: content}. */
  workTree(repo) {
    const tree = {};
    const pre = repo.root + '/';
    for (const [k, v] of this.files) if (k.startsWith(pre)) tree[k.slice(pre.length)] = v;
    return tree;
  }
  setWorkTree(repo, tree) {
    const pre = repo.root + '/';
    for (const k of [...this.files.keys()]) if (k.startsWith(pre)) this.files.delete(k);
    for (const [p, v] of Object.entries(tree)) this.writeFile(pre + p, v);
  }

  // ---------- commit store ----------
  makeCommit({ tree, parents = [], message, author, committer, date, forceHash }) {
    const when = date ?? this.tick(1);
    const a = author || this.identity();
    const body = JSON.stringify({ tree, parents, message, a, when, n: this.counter++ });
    const hash = forceHash ? (forceHash + hash40(body)).slice(0, 40) : hash40(body);
    const commit = { hash, tree: { ...tree }, parents: [...parents], message, author: a, committer: committer || a, date: when };
    this.commits.set(hash, commit);
    return commit;
  }
  identity() {
    const cfg = this.config;
    return { name: cfg['user.name'] || this.me.name, email: cfg['user.email'] || this.me.email, login: this.me.login };
  }
  commit(h) { return this.commits.get(h); }

  /** All ancestors (inclusive) of a hash. */
  ancestors(h) {
    const seen = new Set();
    const stack = h ? [h] : [];
    while (stack.length) {
      const x = stack.pop();
      if (!x || seen.has(x)) continue;
      seen.add(x);
      const c = this.commits.get(x);
      if (c) stack.push(...c.parents);
    }
    return seen;
  }
  isAncestor(a, b) { return !a || this.ancestors(b).has(a); }
  mergeBase(a, b) {
    if (!a || !b) return null;
    const A = this.ancestors(a);
    // BFS from b by date desc to find the nearest common ancestor
    const order = [...this.ancestors(b)].filter((h) => A.has(h)).sort((x, y) => this.commits.get(y).date - this.commits.get(x).date);
    return order[0] || null;
  }
  /** Commits reachable from `to` but not from `from`, newest first. */
  range(from, to) {
    const exclude = this.ancestors(from);
    return [...this.ancestors(to)].filter((h) => !exclude.has(h)).map((h) => this.commits.get(h)).sort((x, y) => y.date - x.date);
  }
  aheadBehind(local, remote) {
    return { ahead: this.range(remote, local).length, behind: this.range(local, remote).length };
  }

  /** Three-way merge of two commits' trees. */
  mergeTrees(baseH, oursH, theirsH, labels) {
    const base = baseH ? this.commits.get(baseH).tree : {};
    const ours = this.commits.get(oursH).tree;
    const theirs = this.commits.get(theirsH).tree;
    const paths = new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)]);
    const tree = {};
    const conflicts = [];
    const kinds = {};
    for (const p of [...paths].sort()) {
      const b = base[p];
      const o = ours[p];
      const t = theirs[p];
      if (o === t) { if (o !== undefined) tree[p] = o; continue; }
      if (b === o) { if (t !== undefined) tree[p] = t; continue; }
      if (b === t) { if (o !== undefined) tree[p] = o; continue; }
      if (o === undefined || t === undefined) { conflicts.push(p); kinds[p] = 'modify/delete'; tree[p] = o ?? t; continue; }
      const m = merge3(b ?? '', o, t, labels);
      tree[p] = m.text;
      if (m.conflict) { conflicts.push(p); kinds[p] = b === undefined ? 'add/add' : 'content'; }
    }
    return { tree, conflicts, kinds };
  }

  // ---------- browser (GitHub panel) ----------
  navigate(url) {
    if (this.browser.url) this.browser.history.push(this.browser.url);
    this.browser.url = url;
    this.emit({ kind: 'nav', url });
  }
}

export class LocalRepo {
  constructor(world, root) {
    this.world = world;
    this.root = root;
    this.HEAD = { branch: 'main' };
    this.branches = {};
    this.upstream = {}; // branch -> 'origin/branch'
    this.remotes = {}; // origin -> {url, key}
    this.remoteRefs = {}; // 'origin/main' -> hash
    this.index = {};
    this.merging = null; // {theirs, label, conflicts:[]}
    this.stash = [];
    this.reflog = [];
    this.config = {};
  }
  get branch() { return this.HEAD.branch || null; }
  get head() { return this.HEAD.branch ? this.branches[this.HEAD.branch] || null : this.HEAD.detached; }
  headTree() { const h = this.head; return h ? this.world.commits.get(h).tree : {}; }
  remoteKey(name = 'origin') { return this.remotes[name]?.key; }
  logRef(hash, msg) { this.reflog.unshift({ hash, msg }); }

  /** Resolve a revision string to a hash. */
  rev(spec) {
    if (!spec) return null;
    const m = /^(.*?)((?:~\d*|\^)+)$/.exec(spec);
    let baseSpec = spec;
    let suffix = '';
    if (m && m[1]) { baseSpec = m[1]; suffix = m[2]; }
    let h = null;
    if (baseSpec === 'HEAD' || baseSpec === '@') h = this.head;
    else if (this.branches[baseSpec] !== undefined) h = this.branches[baseSpec];
    else if (this.remoteRefs[baseSpec] !== undefined) h = this.remoteRefs[baseSpec];
    else if (this.remoteRefs['origin/' + baseSpec.replace(/^remotes\//, '')] !== undefined && baseSpec.startsWith('remotes/')) h = this.remoteRefs['origin/' + baseSpec.slice(8)];
    else if (/^[0-9a-f]{4,40}$/.test(baseSpec)) {
      const reach = new Set();
      for (const v of [...Object.values(this.branches), ...Object.values(this.remoteRefs)]) for (const a of this.world.ancestors(v)) reach.add(a);
      for (const r of this.reflog) reach.add(r.hash);
      const hits = [...reach].filter((x) => x.startsWith(baseSpec));
      h = hits.length === 1 ? hits[0] : null;
    }
    if (!h) return null;
    for (const part of suffix.match(/~\d*|\^/g) || []) {
      const n = part === '^' ? 1 : part === '~' ? 1 : Number(part.slice(1));
      for (let k = 0; k < n; k++) { h = this.world.commits.get(h)?.parents[0]; if (!h) return null; }
    }
    return h;
  }
}

/** The fake GitHub. */
export class Server {
  constructor(world) {
    this.world = world;
    this.repos = {}; // 'owner/name' -> RemoteRepo
    this.users = {
      'ana-rojas': { login: 'ana-rojas', name: 'Ana Rojas' },
      'luis-mora': { login: 'luis-mora', name: 'Luis Mora' },
    };
  }

  createRepo(key, { description = '', defaultBranch = 'main', visibility = 'private' } = {}) {
    const [owner, name] = key.split('/');
    const repo = {
      key, owner, name, description, defaultBranch, visibility,
      branches: {}, issues: [], pulls: [], next: 1, requireApproval: false,
      pushedAt: {}, // branch -> clock
      deleted: [],
      activity: [],
    };
    this.repos[key] = repo;
    return repo;
  }
  repo(key) { return this.repos[key]; }
  urlFor(key) { return `https://github.com/${key}.git`; }
  keyFromUrl(url) {
    const m = /github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url || '');
    return m ? `${m[1]}/${m[2]}` : null;
  }

  // ----- issues -----
  addIssue(key, { title, body = '', labels = [], author = 'ana-rojas', minutesAgo = 0, number, assignees = [] }) {
    const r = this.repos[key];
    const n = number ?? r.next++;
    if (n >= r.next) r.next = n + 1;
    const issue = { number: n, title, body, labels, author, state: 'open', createdAt: this.world.clock - minutesAgo * 60000, comments: [], linkedBranches: [], assignees, closedBy: null };
    r.issues.push(issue);
    this.world.emit({ kind: 'server', what: 'issue.create', key, number: n });
    return issue;
  }
  issue(key, n) { return this.repos[key]?.issues.find((i) => i.number === Number(n)); }

  // ----- branches -----
  pushBranch(key, branch, hash) {
    const r = this.repos[key];
    const isNew = !(branch in r.branches);
    r.branches[branch] = hash;
    r.pushedAt[branch] = this.world.clock;
    for (const pr of r.pulls) if (pr.state === 'open' && pr.head === branch) this.world.emit({ kind: 'server', what: 'pr.updated', key, number: pr.number });
    this.world.emit({ kind: 'server', what: 'push', key, branch, hash, isNew });
    return isNew;
  }
  deleteBranch(key, branch) {
    const r = this.repos[key];
    if (!(branch in r.branches)) return false;
    delete r.branches[branch];
    delete r.pushedAt[branch];
    r.deleted.push(branch);
    this.world.emit({ kind: 'server', what: 'branch.delete', key, branch });
    return true;
  }

  /** A teammate commits straight to a remote branch (simulates their push or merged PR). */
  teammateCommit(key, branch, { author = 'luis-mora', message, changes = {}, remove = [] }) {
    const r = this.repos[key];
    const parent = r.branches[branch];
    const tree = { ...(parent ? this.world.commits.get(parent).tree : {}) };
    Object.assign(tree, changes);
    for (const p of remove) delete tree[p];
    const u = this.users[author] || { name: author, login: author };
    const commit = this.world.makeCommit({ tree, parents: parent ? [parent] : [], message, author: { name: u.name, email: `${u.login}@acme.com`, login: u.login } });
    r.branches[branch] = commit.hash;
    this.world.emit({ kind: 'server', what: 'teammate.commit', key, branch, hash: commit.hash, author });
    return commit;
  }

  // ----- pull requests -----
  createPull(key, { head, base, title, body = '', draft = false, reviewers = [], author = this.world.me.login }) {
    const r = this.repos[key];
    if (!(head in r.branches)) return { error: 'head-missing' };
    if (r.pulls.some((p) => p.state === 'open' && p.head === head && p.base === base)) return { error: 'exists', pr: r.pulls.find((p) => p.state === 'open' && p.head === head) };
    const number = r.next++;
    const pr = {
      number, title, body, head, base: base || r.defaultBranch, draft, author, reviewers: [...reviewers],
      reviews: [], comments: [], state: 'open', createdAt: this.world.clock, mergedAt: null, mergeMethod: null, mergeCommit: null,
      headDeleted: false, linkedIssues: this.linkedIssues(body),
    };
    r.pulls.push(pr);
    this.world.emit({ kind: 'server', what: 'pr.create', key, number });
    return { pr };
  }
  pull(key, n) { return this.repos[key]?.pulls.find((p) => p.number === Number(n)); }
  linkedIssues(body) {
    const out = [];
    const re = /\b(close[sd]?|fix(e[sd])?|resolve[sd]?)\s+#(\d+)/gi;
    let m;
    while ((m = re.exec(body || ''))) out.push(Number(m[3]));
    return out;
  }
  prCommits(key, pr) {
    const r = this.repos[key];
    if (pr.state === 'merged') return pr.commitsAtMerge || [];
    const headH = r.branches[pr.head];
    const baseH = r.branches[pr.base];
    return this.world.range(baseH, headH).reverse();
  }
  /** Files changed: [{path, before, after}] using merge-base diff (what GitHub shows). */
  prFiles(key, pr) {
    const r = this.repos[key];
    if (pr.state === 'merged' && pr.filesAtMerge) return pr.filesAtMerge;
    const headH = r.branches[pr.head];
    const baseH = r.branches[pr.base];
    if (!headH) return [];
    const mb = this.world.mergeBase(baseH, headH);
    const a = mb ? this.world.commits.get(mb).tree : {};
    const b = this.world.commits.get(headH).tree;
    const paths = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    return paths.filter((p) => a[p] !== b[p]).map((p) => ({ path: p, before: a[p], after: b[p] }));
  }
  prMergeable(key, pr) {
    const r = this.repos[key];
    const headH = r.branches[pr.head];
    const baseH = r.branches[pr.base];
    if (!headH || !baseH) return { ok: false, reason: 'missing' };
    const mb = this.world.mergeBase(baseH, headH);
    const { conflicts } = this.world.mergeTrees(mb, baseH, headH, { ours: pr.base, theirs: pr.head });
    return { ok: conflicts.length === 0, conflicts, behind: this.world.range(headH, baseH).length };
  }
  reviewState(pr) {
    const latest = {};
    for (const rv of pr.reviews) if (rv.state !== 'COMMENTED') latest[rv.by] = rv.state;
    const states = Object.values(latest);
    if (states.includes('CHANGES_REQUESTED')) return 'CHANGES_REQUESTED';
    if (states.includes('APPROVED')) return 'APPROVED';
    return 'REVIEW_REQUIRED';
  }
  addReview(key, n, { by, state, body = '', comments = [] }) {
    const pr = this.pull(key, n);
    const review = { by, state, body, comments, at: this.world.tick(1) };
    pr.reviews.push(review);
    this.world.emit({ kind: 'server', what: 'pr.review', key, number: pr.number, by, state });
    return review;
  }
  addComment(key, n, { by, body }) {
    const target = this.pull(key, n) || this.issue(key, n);
    target.comments.push({ by, body, at: this.world.tick(1) });
    this.world.emit({ kind: 'server', what: 'comment', key, number: Number(n), by });
  }
  canMerge(key, pr) {
    const r = this.repos[key];
    if (pr.state !== 'open') return { ok: false, reason: 'not-open' };
    if (pr.draft) return { ok: false, reason: 'draft' };
    const m = this.prMergeable(key, pr);
    if (!m.ok) return { ok: false, reason: 'conflicts', conflicts: m.conflicts };
    const rs = this.reviewState(pr);
    if (rs === 'CHANGES_REQUESTED') return { ok: false, reason: 'changes-requested' };
    if (r.requireApproval && rs !== 'APPROVED') return { ok: false, reason: 'approval-required' };
    return { ok: true };
  }
  mergePull(key, n, { method = 'merge', deleteBranch = false, by = this.world.me.login } = {}) {
    const r = this.repos[key];
    const pr = this.pull(key, n);
    const can = this.canMerge(key, pr);
    if (!can.ok) return { error: can.reason, conflicts: can.conflicts };
    const w = this.world;
    const headH = r.branches[pr.head];
    const baseH = r.branches[pr.base];
    const files = this.prFiles(key, pr);
    const commits = this.prCommits(key, pr);
    const mb = w.mergeBase(baseH, headH);
    const { tree } = w.mergeTrees(mb, baseH, headH, {});
    const u = this.users[by] || { name: by, login: by };
    const author = { name: u.name, email: `${u.login}@acme.com`, login: u.login };
    let newHead;
    if (method === 'squash') {
      const msg = `${pr.title} (#${pr.number})\n\n` + commits.map((c) => `* ${c.message.split('\n')[0]}`).join('\n');
      newHead = w.makeCommit({ tree, parents: [baseH], message: msg, author: commits[0]?.author || author, committer: author }).hash;
    } else if (method === 'rebase') {
      let parent = baseH;
      for (const c of commits) {
        const p0 = c.parents[0];
        const m = w.mergeTrees(p0, parent, c.hash, {});
        parent = w.makeCommit({ tree: m.tree, parents: [parent], message: c.message, author: c.author, committer: author }).hash;
      }
      newHead = parent;
    } else {
      newHead = w.makeCommit({ tree, parents: [baseH, headH], message: `Merge pull request #${pr.number} from ${r.owner}/${pr.head}\n\n${pr.title}`, author }).hash;
    }
    r.branches[pr.base] = newHead;
    pr.state = 'merged';
    pr.mergedAt = w.clock;
    pr.mergeMethod = method;
    pr.mergeCommit = newHead;
    pr.mergedBy = by;
    pr.commitsAtMerge = commits;
    pr.filesAtMerge = files;
    const closed = [];
    for (const num of [...pr.linkedIssues, ...r.issues.filter((i) => i.linkedBranches.includes(pr.head)).map((i) => i.number)]) {
      const iss = this.issue(key, num);
      if (iss && iss.state === 'open') { iss.state = 'closed'; iss.closedBy = pr.number; closed.push(num); }
    }
    this.world.emit({ kind: 'server', what: 'pr.merge', key, number: pr.number, method, closed });
    if (deleteBranch) { this.deleteBranch(key, pr.head); pr.headDeleted = true; }
    return { pr, newHead, closed };
  }
  closePull(key, n) {
    const pr = this.pull(key, n);
    pr.state = 'closed';
    this.world.emit({ kind: 'server', what: 'pr.close', key, number: pr.number });
  }
  markReady(key, n) {
    const pr = this.pull(key, n);
    pr.draft = false;
    this.world.emit({ kind: 'server', what: 'pr.ready', key, number: pr.number });
  }
  /** Suggested branch name for `gh issue develop`. */
  developBranchName(key, n) {
    const iss = this.issue(key, n);
    return `${n}-${slugify(iss.title)}`;
  }
}

export { short };
