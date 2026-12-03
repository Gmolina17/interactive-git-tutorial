// Editor tours: a VS Code Source Control view and a PyCharm Commit window.
// Every button runs the same git command the learner would type, through the
// shared world, and the bottom console shows that command (as both IDEs do).
import { h, clear, icon, append } from './dom.js';
import { computeStatus } from '../sim/git.js';
import { activeRepo } from './places.js';

const LETTER = { modified: 'M', 'new file': 'A', deleted: 'D', untracked: 'U', conflict: '!' };
const quote = (s) => '"' + s.replace(/\s*\n\s*/g, ' ').replace(/"/g, "'").trim() + '"';

export class Ide {
  constructor({ act, onOpenFile }) {
    this.act = act;
    this.onOpenFile = onOpenFile;
    this.el = h('section.ide', { 'aria-label': 'Code editor' });
    this.kind = 'vscode';
    this.reset();
  }
  reset() {
    this.msg = '';
    this.log = [];
    this.checked = new Map();
    this.ui = { branchMenu: false, newBranch: null, commitMenu: false, push: false, toast: null, scmMenu: false };
  }
  attach(world, kind) { this.w = world; this.kind = kind || 'vscode'; this.reset(); this.render(); }
  setKind(kind) { if (kind && kind !== this.kind) { this.kind = kind; this.render(); } }

  /** Run a git command the way the IDE does, and record it in the console. */
  run(cmd) {
    const r = this.act('ide.run', { command: cmd });
    this.log.push({ cmd, code: r.code, lines: r.lines || [] });
    if (this.log.length > 30) this.log.shift();
    return r.code === 0;
  }

  state() {
    const w = this.w;
    const repo = activeRepo(w);
    if (!repo) return null;
    const st = computeStatus(w, repo);
    const b = repo.branch;
    const up = b && repo.upstream[b] ? repo.remoteRefs[repo.upstream[b]] : null;
    const ab = repo.head && up ? w.aheadBehind(repo.head, up) : { ahead: 0, behind: 0 };
    const changes = [
      ...st.unstaged.map((s) => ({ path: s.path, type: s.type })),
      ...st.untracked.map((p) => ({ path: p, type: 'untracked' })),
    ];
    const staged = st.staged.map((s) => ({ path: s.path, type: s.type }));
    const merge = st.unmerged.map((p) => ({ path: p, type: 'conflict' }));
    return { repo, st, branch: b, upstream: up, hasUpstream: !!(b && repo.upstream[b]), ahead: ab.ahead, behind: ab.behind, changes, staged, merge, dirty: changes.length + staged.length + merge.length > 0 };
  }

  render() {
    clear(this.el);
    if (!this.w) return;
    this.el.dataset.kind = this.kind;
    const s = this.state();
    this.el.append(this.kind === 'pycharm' ? this.pycharm(s) : this.vscode(s));
  }

  // ------------------------------------------------------------------ VS Code
  vscode(s) {
    const mod = this.w.os === 'mac' ? '⌘' : 'Ctrl+';
    const count = s ? s.changes.length + s.staged.length + s.merge.length : 0;
    const side = h('div.vs-side');
    const fileRow = (f, actions) => h('div.vs-file', { title: f.path },
      h('button.vs-file-open', { type: 'button', on: { click: () => this.openFile(f.path) } },
        icon('file', 14), h('span.vs-fname', f.path.split('/').pop()), h('span.vs-fdir', f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '')),
      h('span.vs-actions', actions),
      h('span.vs-letter.l-' + LETTER[f.type], LETTER[f.type]),
    );
    const act = (ic, label, fn) => h('button.vs-act', { type: 'button', title: label, 'aria-label': label, on: { click: (e) => { e.stopPropagation(); fn(); } } }, icon(ic, 14));
    const group = (title, list, headActs, rowActs) => list.length ? h('div.vs-group',
      h('div.vs-group-head', icon('caret', 12), h('span', title), h('span.vs-actions', headActs), h('span.vs-badge', String(list.length))),
      list.map((f) => fileRow(f, rowActs(f))),
    ) : null;

    if (!s) {
      side.append(h('div.vs-view-title', 'SOURCE CONTROL'), h('p.vs-empty', 'The folder currently open doesn\'t have a Git repository.'));
    } else {
      const commitLabel = this.scmPrimary(s);
      append(side, [
        h('div.vs-view-title', 'SOURCE CONTROL', h('span.vs-fill'),
          h('span.vs-menu-wrap',
            act('menu', 'More Actions…', () => { this.ui.scmMenu = !this.ui.scmMenu; this.render(); }),
            this.ui.scmMenu ? h('div.vs-menu', [
              ['Pull', 'git pull'], ['Push', 'git push'], ['Fetch', 'git fetch'],
            ].map(([t, cmd]) => h('button', { type: 'button', on: { click: () => { this.ui.scmMenu = false; this.run(cmd); } } }, t))) : null)),
        h('div.vs-msg',
          this.msgBox(`Message (${mod}Enter to commit on "${s.branch || 'HEAD'}")`, () => this.vsCommit(s)),
        ),
        h('div.vs-commit',
          h('button.vs-primary', { type: 'button', 'data-act': 'ide-primary', on: { click: () => commitLabel.fn() } }, icon(commitLabel.icon, 14), commitLabel.text),
          commitLabel.menu ? h('button.vs-primary.vs-caret', { type: 'button', 'aria-label': 'More commit actions', on: { click: () => { this.ui.commitMenu = !this.ui.commitMenu; this.render(); } } }, icon('caret', 14)) : null,
          this.ui.commitMenu ? h('div.vs-menu.down', [
            ['Commit', () => this.vsCommit(s)],
            ['Commit & Push', () => { if (this.vsCommit(s)) this.vsPush(this.state()); }],
            ['Commit & Sync', () => { if (this.vsCommit(s)) this.vsSync(this.state()); }],
          ].map(([t, fn]) => h('button', { type: 'button', on: { click: () => { this.ui.commitMenu = false; fn(); this.render(); } } }, t))) : null,
        ),
        group('Merge Changes', s.merge, [], (f) => [act('plus', 'Stage Changes', () => this.run(`git add ${f.path}`))]),
        group('Staged Changes', s.staged, [act('minus', 'Unstage All Changes', () => this.run('git restore --staged .'))], (f) => [act('minus', 'Unstage Changes', () => this.run(`git restore --staged ${f.path}`))]),
        group('Changes', s.changes, [
          act('undo', 'Discard All Changes', () => { const tracked = s.changes.filter((f) => f.type !== 'untracked'); if (tracked.length) this.run('git restore .'); }),
          act('plus', 'Stage All Changes', () => this.run('git add .')),
        ], (f) => [
          f.type !== 'untracked' ? act('undo', 'Discard Changes', () => this.run(`git restore ${f.path}`)) : null,
          act('plus', 'Stage Changes', () => this.run(`git add ${f.path}`)),
        ]),
        !s.dirty && !s.ahead && !s.behind && s.hasUpstream ? h('p.vs-empty', 'No changes. Everything is committed and in sync.') : null,
      ]);
    }
    const branchBtn = h('button.vs-status-item', { type: 'button', 'data-act': 'ide-branch', title: 'Checkout Branch/Tag…', on: { click: () => { this.ui.branchMenu = !this.ui.branchMenu; this.ui.newBranch = null; this.render(); } } },
      icon('branch', 14), (s?.branch || 'main') + (s?.dirty ? '*' : ''));
    const syncBtn = s && s.hasUpstream
      ? h('button.vs-status-item', { type: 'button', title: 'Synchronize Changes', on: { click: () => this.vsSync(s) } }, icon('sync', 14), `${s.behind}`, icon('arrowdown', 12), `${s.ahead}`, h('span.flip', icon('arrowdown', 12)))
      : s ? h('button.vs-status-item', { type: 'button', title: 'Publish Branch', on: { click: () => this.vsPush(s) } }, icon('upload', 14)) : null;
    return h('div.vs',
      h('div.vs-title', h('span', 'sales-reports'), h('span.vs-title-dim', ' — Visual Studio Code')),
      h('div.vs-main',
        h('nav.vs-activity',
          h('span.vs-ab', { title: 'Explorer' }, icon('files', 22)),
          h('span.vs-ab', { title: 'Search' }, icon('search', 22)),
          h('span.vs-ab.on', { title: 'Source Control' }, icon('branch', 22), count ? h('span.vs-ab-badge', String(count)) : null),
        ),
        side,
        h('div.vs-editor',
          this.ui.branchMenu ? this.quickPick(s) : null,
          h('div.vs-editor-empty', icon('code', 40), h('p', 'Click a file in Source Control to open it.'), h('p.vs-keys', h('span', 'Show All Commands'), h('kbd', this.w.os === 'mac' ? '⇧⌘P' : 'Ctrl+Shift+P'))),
          this.consolePanel('OUTPUT', 'Git'),
        ),
      ),
      h('footer.vs-status', branchBtn, syncBtn, h('span.vs-fill'), h('span.vs-status-item.dim', 'Ln 1, Col 1'), h('span.vs-status-item.dim', 'UTF-8'), h('span.vs-status-item.dim', 'SQL')),
    );
  }

  scmPrimary(s) {
    if (s.dirty || this.msg.trim()) return { text: 'Commit', icon: 'check', menu: true, fn: () => this.vsCommit(s) };
    if (!s.hasUpstream && s.branch) return { text: 'Publish Branch', icon: 'upload', menu: false, fn: () => this.vsPush(s) };
    if (s.ahead || s.behind) return { text: `Sync Changes ${s.behind ? s.behind + '↓ ' : ''}${s.ahead ? s.ahead + '↑' : ''}`.trim(), icon: 'sync', menu: false, fn: () => this.vsSync(s) };
    return { text: 'Commit', icon: 'check', menu: true, fn: () => this.vsCommit(s) };
  }

  vsCommit(s) {
    if (!s) return false;
    const msg = this.msg.trim();
    if (!msg) { this.flagMsg(); return false; }
    if (!s.staged.length) {
      // VS Code's smart commit: offers to stage everything when nothing is staged
      if (!s.changes.length && !s.merge.length) return false;
      this.run('git add -A');
    }
    const ok = this.run(`git commit -m ${quote(msg)}`);
    if (ok) this.msg = '';
    this.render();
    return ok;
  }
  vsPush(s) {
    if (!s) return;
    if (!s.hasUpstream) this.run(`git push -u origin ${s.branch}`);
    else this.run('git push');
    this.render();
  }
  vsSync(s) {
    if (!s) return;
    if (!s.hasUpstream) return this.vsPush(s);
    // Sync = pull (which fetches) then push, like VS Code
    if (!this.run('git pull')) { this.render(); return; }
    const after = this.state();
    if (after && after.ahead && !after.merge.length) this.run('git push');
    this.render();
  }

  quickPick(s) {
    if (this.ui.newBranch !== null) {
      const inp = h('input.vs-qp-input', {
        value: this.ui.newBranch, placeholder: 'Branch name', 'aria-label': 'New branch name',
        on: {
          input: (e) => { this.ui.newBranch = e.target.value; },
          keydown: (e) => {
            if (e.key === 'Enter' && this.ui.newBranch.trim()) { const n = this.ui.newBranch.trim().replace(/\s+/g, '-'); this.ui.branchMenu = false; this.ui.newBranch = null; this.run(`git switch -c ${n}`); this.render(); }
            if (e.key === 'Escape') { this.ui.branchMenu = false; this.ui.newBranch = null; this.render(); }
          },
        },
      });
      setTimeout(() => inp.focus(), 0);
      return h('div.vs-qp', inp, h('p.vs-qp-note', 'Please provide a new branch name (Press \'Enter\' to confirm or \'Escape\' to cancel)'));
    }
    const repo = s?.repo;
    const locals = repo ? Object.keys(repo.branches) : [];
    const remotes = repo ? Object.keys(repo.remoteRefs).filter((r) => !r.endsWith('/HEAD')) : [];
    const item = (ic, label, desc, fn) => h('button.vs-qp-item', { type: 'button', on: { click: fn } }, icon(ic, 14), h('span', label), desc ? h('span.vs-qp-desc', desc) : null);
    return h('div.vs-qp',
      h('input.vs-qp-input', { placeholder: 'Select a branch or tag to checkout', 'aria-label': 'Select a branch', readOnly: true }),
      item('plus', 'Create new branch…', '', () => { this.ui.newBranch = ''; this.render(); }),
      h('div.vs-qp-sep', 'branches'),
      locals.map((b) => item('branch', b, b === s.branch ? 'current' : '', () => { this.ui.branchMenu = false; if (b !== s.branch) this.run(`git switch ${b}`); this.render(); })),
      remotes.length ? h('div.vs-qp-sep', 'remote branches') : null,
      remotes.filter((r) => !locals.includes(r.replace(/^origin\//, ''))).map((r) => item('globe', r, 'Remote branch', () => { this.ui.branchMenu = false; this.run(`git switch ${r.replace(/^origin\//, '')}`); this.render(); })),
    );
  }

  // ------------------------------------------------------------------ PyCharm
  pycharm(s) {
    const mod = this.w.os === 'mac' ? '⌘' : 'Ctrl+';
    const isChecked = (f) => (this.checked.has(f.path) ? this.checked.get(f.path) : f.type !== 'untracked');
    const all = s ? [...s.staged, ...s.changes.filter((f) => !s.staged.some((x) => x.path === f.path)), ...s.merge] : [];
    const tracked = all.filter((f) => f.type !== 'untracked');
    const unversioned = all.filter((f) => f.type === 'untracked');
    const row = (f) => h('label.pc-file.t-' + (f.type === 'new file' ? 'new' : f.type === 'untracked' ? 'unv' : f.type === 'deleted' ? 'del' : f.type === 'conflict' ? 'conf' : 'mod'),
      h('input', { type: 'checkbox', checked: isChecked(f), on: { change: (e) => { this.checked.set(f.path, e.target.checked); this.render(); } } }),
      icon('file', 14),
      h('button.pc-fname', { type: 'button', on: { click: (e) => { e.preventDefault(); this.openFile(f.path); } } }, f.path.split('/').pop()),
      h('span.pc-fdir', f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''),
    );
    const groupHead = (title, list) => {
      const on = list.length && list.every(isChecked);
      return h('label.pc-group',
        h('input', { type: 'checkbox', checked: on, on: { change: (e) => { list.forEach((f) => this.checked.set(f.path, e.target.checked)); this.render(); } } }),
        icon('caret', 12), h('strong', title), h('span.pc-dim', `${list.length} file${list.length === 1 ? '' : 's'}`));
    };
    const commitWin = h('div.pc-commit',
      h('div.pc-tw-title', 'Commit', h('span.pc-fill'), h('button.pc-icon', { type: 'button', title: 'Refresh', 'aria-label': 'Refresh', on: { click: () => this.render() } }, icon('sync', 14)), h('button.pc-icon', { type: 'button', title: 'Rollback', 'aria-label': 'Rollback', on: { click: () => { const t = tracked.filter(isChecked).filter((f) => f.type === 'modified'); t.forEach((f) => this.run(`git restore --staged --worktree ${f.path}`)); this.render(); } } }, icon('undo', 14))),
      !s ? h('p.pc-empty', 'No version control is configured for this project.')
        : !all.length ? h('p.pc-empty', 'No changes. Use ' + (this.w.os === 'mac' ? '⌘K' : 'Ctrl+K') + ' after you edit a file.')
          : h('div.pc-tree',
            tracked.length ? [groupHead('Changes', tracked), tracked.map(row)] : null,
            unversioned.length ? [groupHead('Unversioned Files', unversioned), unversioned.map(row)] : null),
      h('div.pc-msg', this.msgBox('Commit Message', () => this.pcCommit(s, false))),
      h('div.pc-buttons',
        h('button.pc-btn.primary', { type: 'button', 'data-act': 'ide-commit', on: { click: () => this.pcCommit(s, false) } }, 'Commit'),
        h('button.pc-btn', { type: 'button', 'data-act': 'ide-commit-push', on: { click: () => this.pcCommit(s, true) } }, 'Commit and Push…'),
      ),
    );
    return h('div.pc',
      h('div.pc-toolbar',
        h('span.pc-proj', h('span.pc-proj-badge', 'SR'), 'sales-reports', icon('caret', 12)),
        h('button.pc-vcs', { type: 'button', 'data-act': 'ide-branch', on: { click: () => { this.ui.branchMenu = !this.ui.branchMenu; this.ui.newBranch = null; this.render(); } } }, icon('branch', 14), s?.branch || 'main', icon('caret', 12)),
        h('span.pc-fill'),
        h('span.pc-run', icon('play', 14), 'export'),
      ),
      h('div.pc-main',
        h('nav.pc-stripe',
          h('span.pc-sb', { title: 'Project' }, icon('folder', 18)),
          h('span.pc-sb.on', { title: `Commit (${mod}K)` }, icon('check', 18), all.length ? h('span.pc-sb-dot') : null),
          h('span.pc-sb', { title: 'Pull Requests' }, icon('pr', 18)),
        ),
        commitWin,
        h('div.pc-editor',
          h('div.pc-editor-empty', h('p', h('span', 'Commit'), h('kbd', `${mod}K`)), h('p', h('span', 'Push'), h('kbd', this.w.os === 'mac' ? '⇧⌘K' : 'Ctrl+Shift+K')), h('p', h('span', 'Update Project'), h('kbd', this.w.os === 'mac' ? '⌘T' : 'Ctrl+T'))),
          this.consolePanel('Git', 'Console'),
          this.ui.toast ? h('div.pc-toast', h('strong', this.ui.toast.title), h('span', this.ui.toast.body)) : null,
        ),
      ),
      this.ui.branchMenu ? this.pcBranchPopup(s) : null,
      this.ui.push ? this.pcPushDialog(this.state()) : null,
    );
  }

  pcCommit(s, andPush) {
    if (!s) return;
    const msg = this.msg.trim();
    if (!msg) { this.flagMsg(); return; }
    const isChecked = (f) => (this.checked.has(f.path) ? this.checked.get(f.path) : f.type !== 'untracked');
    const want = [...s.staged, ...s.changes, ...s.merge].filter(isChecked);
    if (!want.length) { this.ui.toast = { title: 'Nothing to commit', body: 'Select at least one file.' }; this.render(); return; }
    // unstage anything staged from the terminal that is unchecked, then add the checked files
    const uncheckedStaged = s.staged.filter((f) => !isChecked(f));
    if (uncheckedStaged.length) this.run(`git restore --staged ${uncheckedStaged.map((f) => f.path).join(' ')}`);
    const toAdd = [...new Set(want.filter((f) => !s.staged.some((x) => x.path === f.path) || s.changes.some((x) => x.path === f.path)).map((f) => f.path))];
    if (toAdd.length) this.run(`git add ${toAdd.join(' ')}`);
    const ok = this.run(`git commit -m ${quote(msg)}`);
    if (ok) {
      this.ui.toast = { title: `${want.length} file${want.length === 1 ? '' : 's'} committed`, body: msg.split('\n')[0] };
      this.msg = '';
      this.checked.clear();
      if (andPush) this.ui.push = true;
    }
    this.render();
  }

  pcPushDialog(s) {
    const repo = s?.repo;
    const target = s?.hasUpstream ? repo.upstream[s.branch].replace(/^origin\//, '') : s?.branch;
    const commits = s && repo.head ? (s.upstream ? this.w.range(s.upstream, repo.head) : this.w.range(this.w.server.repo(repo.remoteKey())?.branches.main, repo.head)) : [];
    return h('div.pc-dialog', { role: 'dialog', 'aria-label': 'Push Commits' },
      h('div.pc-dialog-title', 'Push Commits to sales-reports'),
      h('div.pc-push-row', icon('branch', 14), h('strong', s?.branch || ''), h('span', '→ origin :'), h('strong', target || ''), s?.hasUpstream ? null : h('span.pc-new', 'New')),
      h('ul.pc-push-list', commits.slice(0, 6).map((c) => h('li', c.message.split('\n')[0]))),
      h('div.pc-buttons.right',
        h('button.pc-btn', { type: 'button', on: { click: () => { this.ui.push = false; this.render(); } } }, 'Cancel'),
        h('button.pc-btn.primary', { type: 'button', 'data-act': 'ide-push', on: { click: () => { this.ui.push = false; this.run(s?.hasUpstream ? 'git push' : `git push -u origin ${s.branch}`); this.ui.toast = { title: 'Pushed', body: `${commits.length} commit${commits.length === 1 ? '' : 's'} to origin/${target}` }; this.render(); } } }, 'Push'),
      ),
    );
  }

  pcBranchPopup(s) {
    const close = () => { this.ui.branchMenu = false; this.ui.newBranch = null; };
    if (this.ui.newBranch !== null) {
      const inp = h('input.pc-input', { value: this.ui.newBranch, 'aria-label': 'New branch name', on: { input: (e) => { this.ui.newBranch = e.target.value; }, keydown: (e) => { if (e.key === 'Enter') create(); if (e.key === 'Escape') { close(); this.render(); } } } });
      const create = () => { const n = this.ui.newBranch.trim().replace(/\s+/g, '-'); if (!n) return; close(); this.run(`git switch -c ${n}`); this.render(); };
      setTimeout(() => inp.focus(), 0);
      return h('div.pc-dialog', { role: 'dialog', 'aria-label': 'Create New Branch' },
        h('div.pc-dialog-title', 'Create New Branch'),
        h('label.pc-field', h('span', 'New branch name:'), inp),
        h('label.pc-check', h('input', { type: 'checkbox', checked: true, disabled: true }), 'Checkout branch'),
        h('div.pc-buttons.right', h('button.pc-btn', { type: 'button', on: { click: () => { close(); this.render(); } } }, 'Cancel'), h('button.pc-btn.primary', { type: 'button', on: { click: create } }, 'Create')),
      );
    }
    const repo = s?.repo;
    const locals = repo ? Object.keys(repo.branches) : [];
    const remotes = repo ? Object.keys(repo.remoteRefs).filter((r) => !r.endsWith('/HEAD')) : [];
    const item = (ic, label, kbd, fn, cls = '') => h('button.pc-pop-item' + cls, { type: 'button', on: { click: fn } }, icon(ic, 14), h('span', label), kbd ? h('kbd', kbd) : null);
    const mac = this.w.os === 'mac';
    return h('div.pc-pop',
      item('arrowdown', 'Update Project…', mac ? '⌘T' : 'Ctrl+T', () => { close(); this.run('git pull'); this.render(); }),
      item('check', 'Commit…', mac ? '⌘K' : 'Ctrl+K', () => { close(); this.render(); }),
      item('upload', 'Push…', mac ? '⇧⌘K' : 'Ctrl+Shift+K', () => { close(); this.ui.push = true; this.render(); }),
      item('plus', 'New Branch…', mac ? '⌥⌘N' : 'Ctrl+Alt+N', () => { this.ui.newBranch = ''; this.render(); }),
      h('div.pc-pop-sep', 'Local'),
      locals.map((b) => item('branch', b, b === s.branch ? '' : null, () => { close(); if (b !== s.branch) this.run(`git switch ${b}`); this.render(); }, b === s.branch ? '.current' : '')),
      remotes.length ? h('div.pc-pop-sep', 'Remote') : null,
      remotes.map((r) => item('globe', r, null, () => { close(); const n = r.replace(/^origin\//, ''); if (!locals.includes(n)) this.run(`git switch ${n}`); this.render(); })),
    );
  }

  // ------------------------------------------------------------------ shared
  msgBox(placeholder, submit) {
    const ta = h('textarea.ide-msg', {
      placeholder, 'aria-label': 'Commit message', rows: 2, value: this.msg,
      on: {
        input: (e) => { this.msg = e.target.value; ta.classList.remove('need'); },
        keydown: (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); submit(); } },
      },
    });
    ta.value = this.msg;
    this.msgEl = ta;
    return ta;
  }
  flagMsg() {
    this.render();
    const ta = this.el.querySelector('.ide-msg');
    if (ta) { ta.classList.add('need'); ta.focus(); }
  }
  openFile(rel) {
    const repo = activeRepo(this.w);
    if (repo) this.onOpenFile(repo.root + '/' + rel);
  }
  consolePanel(tab, sub) {
    const box = h('div.ide-console-body', this.log.length
      ? this.log.slice(-8).map((e) => h('div.ide-console-row' + (e.code ? '.fail' : ''), h('span.ide-console-cmd', e.cmd), e.code ? h('span.ide-console-err', ' — ' + (plainLine(e.lines.find((l) => /error|fatal|rejected/i.test(plainLine(l)))) || 'failed')) : null))
      : h('div.ide-console-row.dim', 'Commands the buttons run appear here.'));
    setTimeout(() => { box.scrollTop = box.scrollHeight; }, 0);
    return h('div.ide-console', h('div.ide-console-head', h('span.on', tab), h('span', sub)), box);
  }
}

function plainLine(l) {
  if (l == null) return '';
  if (typeof l === 'string') return l;
  if (Array.isArray(l)) return l.map(plainLine).join('');
  return l.text || '';
}
