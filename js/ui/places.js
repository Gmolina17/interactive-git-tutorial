// The four places your work can be, as brass-framed drawer labels.
import { h, clear, icon } from './dom.js';
import { ui } from './i18n.js';
import { computeStatus } from '../sim/git.js';
import { short } from '../sim/util.js';

export function activeRepo(w) {
  return w.repoAt() || [...w.repos.values()].pop() || null;
}

export class Places {
  constructor() {
    this.el = h('section.places', { 'aria-label': 'Where your work is' });
    this.reset();
  }
  reset() { this.prev = null; this.lang = null; this.lit = new Set(); this.note = null; }
  render(w, lang) {
    const T = ui(lang);
    const repo = activeRepo(w);
    const data = { working: [], staging: [], local: { n: 0, text: '' }, remote: { text: '' } };
    if (repo) {
      const st = computeStatus(w, repo);
      data.working = [...st.unstaged.map((s) => s.path), ...st.untracked, ...st.unmerged];
      data.staging = st.staged.map((s) => s.path);
      const b = repo.branch;
      const key = repo.remoteKey();
      const srv = key && w.server.repo(key);
      const remoteTip = srv && b ? srv.branches[b] : undefined;
      const up = b && repo.upstream[b] ? repo.remoteRefs[repo.upstream[b]] : remoteTip;
      const { ahead, behind } = repo.head ? w.aheadBehind(repo.head, up ?? (srv ? srv.branches[srv.defaultBranch] : null)) : { ahead: 0, behind: 0 };
      data.local = { n: ahead, text: !repo.head ? T.nothing : ahead ? T.unpushed(ahead) : remoteTip === undefined ? T.noNew : T.upToDate, branch: b, head: repo.head };
      const remoteBehind = remoteTip && repo.head ? w.range(repo.head, remoteTip).length : 0;
      data.remote = { n: remoteBehind, text: !srv ? T.nothing : remoteTip === undefined ? (repo.upstream[b] ? T.goneRemote : T.notPushed) : remoteBehind ? T.behind(remoteBehind) : T.upToDate, branch: b, tip: remoteTip, warn: (remoteTip === undefined && !repo.upstream[b]) || remoteBehind > 0 };
      void behind;
    }
    const sig = JSON.stringify(data) + (repo ? '' : '-');
    if (sig === this.prev && lang === this.lang) return; // unchanged: keep the DOM so a running highlight is not cut short
    const fresh = this.prev && this.prev !== sig;
    if (fresh) {
      const prev = JSON.parse(this.prev.replace(/-$/, ''));
      this.lit = diffKeys(prev, data);
      this.note = describe(prev, data);
    }
    this.prev = sig;
    this.lang = lang;
    const names = { working: T.working, staging: T.staging, local: T.local, remote: T.remote };
    clear(this.el);
    this.el.append(h('div.places-head',
      h('h3.sect', T.places),
      h('p.places-note' + (this.note ? '.on' : ''), { 'aria-live': 'polite' },
        this.note ? [h('strong', T.lastChange + ': '), this.note.keys.map((k) => names[k]).join(this.note.moved ? ' → ' : ', ')] : T.placesFlow)));
    if (!repo) { this.el.append(h('p.places-empty', T.noRepo)); return; }
    const drawer = (id, title, ic, count, body, cmd, cap) => h('div.drawer-label' + (this.lit.has(id) ? '.lit' + (fresh ? '.flash' : '') : ''), { 'data-place': id },
      h('div.drawer-frame', h('span.drawer-title', icon(ic, 14), title), h('span.drawer-count', String(count))),
      this.lit.has(id) ? h('span.drawer-flag', T.placeChanged) : null,
      h('div.drawer-body', body),
      h('div.drawer-foot', h('span.drawer-cap', cap), cmd ? h('span.drawer-cmd', cmd) : null),
    );
    const chips = (list) => (list.length ? list.slice(0, 4).map((p) => h('span.chip', p.split('/').pop())).concat(list.length > 4 ? [h('span.chip.more', `+${list.length - 4}`)] : []) : [h('span.empty', T.nothing)]);
    this.el.append(h('div.drawers',
      drawer('working', T.working, 'folder', data.working.length, chips(data.working), 'git add →', T.workingCap),
      drawer('staging', T.staging, 'check', data.staging.length, chips(data.staging), 'git commit →', T.stagingCap),
      drawer('local', T.local, 'book', data.local.n, h('span.place-line', data.local.head ? h('code', short(data.local.head)) : null, ' ', data.local.text), 'git push →', T.localCap),
      drawer('remote', T.remote, 'upload', data.remote.n || 0, h('span.place-line' + (data.remote.warn ? '.warn' : ''), data.remote.tip ? h('code', short(data.remote.tip)) : null, ' ', data.remote.text), null, T.remoteCap),
    ));
  }
}

function diffKeys(a, b) {
  const out = new Set();
  for (const k of ['working', 'staging', 'local', 'remote']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.add(k);
  return out;
}

// Which places a change touched. When work clearly moved from one place to the next, say it as a move.
function describe(a, b) {
  const gained = (k) => b[k].filter((f) => !a[k].includes(f));
  if (gained('staging').some((f) => a.working.includes(f))) return { moved: true, keys: ['working', 'staging'] };
  if (gained('working').some((f) => a.staging.includes(f))) return { moved: true, keys: ['staging', 'working'] };
  if (a.staging.length && !b.staging.length && b.local.head !== a.local.head) return { moved: true, keys: ['staging', 'local'] };
  if (b.remote.tip && b.remote.tip !== a.remote.tip && b.remote.tip === b.local.head) return { moved: true, keys: ['local', 'remote'] };
  const keys = diffKeys(a, b);
  return { moved: false, keys: ['working', 'staging', 'local', 'remote'].filter((k) => keys.has(k)) };
}
