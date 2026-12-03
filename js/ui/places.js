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
    this.prev = null;
  }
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
    const sig = JSON.stringify(data);
    const changed = this.prev && this.prev !== sig ? diffKeys(JSON.parse(this.prev), data) : new Set();
    this.prev = sig;
    clear(this.el);
    this.el.append(h('h3.sect', T.places));
    if (!repo) { this.el.append(h('p.places-empty', T.noRepo)); return; }
    const drawer = (id, title, ic, count, body, cmd) => h('div.drawer-label' + (changed.has(id) ? '.lit' : ''), { 'data-place': id },
      h('div.drawer-frame', h('span.drawer-title', icon(ic, 14), title), h('span.drawer-count', String(count))),
      h('div.drawer-body', body),
      cmd ? h('span.drawer-cmd', cmd) : null,
    );
    const chips = (list) => (list.length ? list.slice(0, 4).map((p) => h('span.chip', p.split('/').pop())).concat(list.length > 4 ? [h('span.chip.more', `+${list.length - 4}`)] : []) : [h('span.empty', T.nothing)]);
    this.el.append(h('div.drawers',
      drawer('working', T.working, 'folder', data.working.length, chips(data.working), 'git add →'),
      drawer('staging', T.staging, 'check', data.staging.length, chips(data.staging), 'git commit →'),
      drawer('local', T.local, 'book', data.local.n, h('span.place-line', data.local.head ? h('code', short(data.local.head)) : null, ' ', data.local.text), 'git push →'),
      drawer('remote', T.remote, 'upload', data.remote.n || 0, h('span.place-line' + (data.remote.warn ? '.warn' : ''), data.remote.tip ? h('code', short(data.remote.tip)) : null, ' ', data.remote.text), null),
    ));
  }
}

function diffKeys(a, b) {
  const out = new Set();
  for (const k of ['working', 'staging', 'local', 'remote']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.add(k);
  return out;
}
