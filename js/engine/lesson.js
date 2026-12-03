// Lesson engine: no DOM. Runs a lesson's steps against the shared world.
import { buildWorld } from '../sim/fixtures.js';
import { run } from '../sim/shell.js';
import { act } from '../sim/actions.js';
import { computeStatus } from '../sim/git.js';

/** Resolve localized / per-OS / function text. */
export function t(v, ctx) {
  if (v == null) return '';
  if (typeof v === 'function') return t(v(ctx), ctx);
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((x) => t(x, ctx));
  if (v.en !== undefined || v.es !== undefined) return t(v[ctx.lang] ?? v.en, ctx);
  if (v.mac !== undefined || v.win !== undefined || v.linux !== undefined) return t(v[ctx.os] ?? v.mac, ctx);
  return '';
}

/** Helpers handed to lesson check functions. */
export function helpers(w) {
  const repo = () => w.repoAt();
  return {
    w,
    repo,
    branch: () => repo()?.branch ?? null,
    inRepo: () => !!repo(),
    cwdIs: (rel) => w.cwd === w.resolve(rel, w.home),
    file: (rel) => { const r = repo(); return r ? w.readFile(r.root + '/' + rel) : undefined; },
    status: () => (repo() ? computeStatus(w, repo()) : null),
    isStaged: (rel) => !!repo() && computeStatus(w, repo()).staged.some((s) => s.path === rel),
    isUntracked: (rel) => !!repo() && computeStatus(w, repo()).untracked.includes(rel),
    clean: () => { const s = repo() && computeStatus(w, repo()); return !!s && !s.staged.length && !s.unstaged.length && !s.untracked.length && !s.unmerged.length; },
    headMessage: () => { const r = repo(); return r?.head ? w.commits.get(r.head).message : null; },
    headCommit: () => { const r = repo(); return r?.head ? w.commits.get(r.head) : null; },
    commitCount: () => { const r = repo(); return r?.head ? w.ancestors(r.head).size : 0; },
    remoteBranch: (b, key = 'acme/sales-reports') => w.server.repo(key)?.branches[b],
    pushedHead: (b) => { const r = repo(); const name = b || r?.branch; return !!r && w.server.repo(r.remoteKey())?.branches[name] === r.branches[name]; },
    upstream: (b) => { const r = repo(); return r?.upstream[b || r?.branch]; },
    pr: (n, key = 'acme/sales-reports') => (n ? w.server.pull(key, n) : w.server.repo(key)?.pulls.at(-1)),
    issue: (n, key = 'acme/sales-reports') => w.server.issue(key, n),
    merging: () => !!repo()?.merging,
    url: () => w.browser.url,
  };
}

/** Does a cmd event match "git status" / "git commit" / "gh pr create"? */
export function ran(ev, pattern, { ok = true } = {}) {
  if (!ev || ev.kind !== 'cmd') return false;
  if (ok && ev.code !== 0) return false;
  const want = pattern.split(/\s+/);
  const have = ev.argv.map((a) => a.toLowerCase());
  if (want[0] !== (ev.tool || have[0])) return false;
  const rest = have.slice(1).filter((a) => !a.startsWith('-') || want.includes(a));
  return want.slice(1).every((wd, i) => (wd.startsWith('-') ? have.includes(wd) : rest[i] === wd));
}

export class LessonRun {
  constructor(lesson, { os = 'mac', lang = 'en' } = {}) {
    this.lesson = lesson;
    this.ctx = { os, lang };
    this.listeners = new Set();
    this.reset();
  }
  reset() {
    if (this.unsub) this.unsub();
    const L = this.lesson;
    this.w = L.setup ? L.setup({ os: this.ctx.os }) : buildWorld(L.stage || 'configured', { os: this.ctx.os });
    this.w.os = this.ctx.os;
    this.index = 0;
    this.done = false;
    this.feedback = null;
    this.unsub = this.w.on((ev) => this.onEvent(ev));
    this.emit({ type: 'reset' });
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(e) { for (const fn of this.listeners) fn(e, this); }
  get step() { return this.lesson.steps[this.index]; }
  setLang(lang) { this.ctx.lang = lang; }

  onEvent(ev) {
    if (this.done) return;
    if (ev.kind !== 'cmd' && ev.kind !== 'action') return;
    const step = this.step;
    if (!step) return;
    const c = { ...helpers(this.w), ev, os: this.ctx.os };
    let ok = false;
    try { ok = !!step.check(c); } catch (e) { ok = false; }
    if (ok) {
      this.feedback = null;
      const completed = this.index;
      if (step.after) step.after(this.w, c);
      this.index++;
      if (this.index >= this.lesson.steps.length) this.done = true;
      this.emit({ type: 'step', completed, done: this.done });
    } else if (step.wrong) {
      const msg = step.wrong(c);
      if (msg) { this.feedback = msg; this.emit({ type: 'feedback', msg }); }
    }
  }

  /** Run one terminal line against this lesson's world. */
  exec(line, io) { return run(this.w, line, io); }
  act(name, args) { return act(this.w, name, args); }

  /** Apply a solution item (string command, {edit}, {action}). Used by tests and "show me". */
  apply(item, io = { out() {}, err() {}, clear() {} }) {
    if (typeof item === 'string') return this.exec(item, io);
    if (item.edit) {
      const repo = this.w.repoAt();
      const abs = item.edit.abs || (repo ? repo.root : this.w.cwd) + '/' + item.edit.path;
      let content = this.w.readFile(abs) ?? '';
      if (item.edit.content !== undefined) content = item.edit.content;
      if (item.edit.append) content += item.edit.append;
      if (item.edit.replace) { const [a, b] = item.edit.replace; content = content.replace(a, b); }
      return this.act('editor.save', { path: abs, content });
    }
    if (item.action) {
      const args = typeof item.args === 'function' ? item.args(helpers(this.w)) : item.args;
      return this.act(item.action, args);
    }
    throw new Error('bad solution item ' + JSON.stringify(item));
  }
}
