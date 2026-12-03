// Simulated GitHub web UI. Reads the shared world; clicks go through act().
import { h, clear, icon, append } from './dom.js';
import { short, relTime } from '../sim/util.js';
import { hunks, diffStat } from '../sim/diff.js';
import { ui } from './i18n.js';

const KEY = 'acme/sales-reports';

export class GitHubPanel {
  constructor({ act }) {
    this.act = act;
    this.el = h('section.ghp', { 'aria-label': 'GitHub (simulated)' });
    this.urlEl = h('span.ghp-url-text');
    this.back = h('button.ghp-nav', { type: 'button', title: 'Back', 'aria-label': 'Back', on: { click: () => this.goBack() } }, '‹');
    this.page = h('div.ghp-page');
    this.el.append(
      h('div.ghp-chrome',
        h('div.ghp-dots', h('i'), h('i'), h('i')),
        this.back,
        h('div.ghp-url', h('span.ghp-lock', icon('eye', 12)), this.urlEl),
        this.simBadge = h('span.ghp-sim'),
      ),
      h('div.ghp-scroll', this.page),
    );
    this.ui = { mergeMenu: false, method: 'squash', confirming: false, reviewOpen: false, prDraftMenu: false };
    this.form = {};
  }

  attach(world, lang) { this.w = world; this.lang = lang; this.form = {}; this.render(); }
  setLang(lang) { this.lang = lang; this.render(); }

  go(url) { this.act('gh.navigate', { url }); }
  goBack() { const prev = this.w.browser.history.pop(); if (prev) { this.w.browser.url = prev; this.render(); } }

  render() {
    if (!this.w) return;
    const w = this.w;
    const T = ui(this.lang);
    this.simBadge.textContent = T.simulation;
    this.simBadge.title = T.simulationNote;
    const url = w.browser.url || `https://github.com/${KEY}`;
    this.urlEl.textContent = url.replace(/^https:\/\//, '');
    this.back.disabled = !w.browser.history.length;
    const path = url.replace(/^https:\/\/github\.com\/?/, '').replace(/\?.*$/, '');
    const scrollBox = this.el.querySelector('.ghp-scroll');
    const keepScroll = this.lastPath === path ? scrollBox.scrollTop : 0;
    const prevPath = this.lastPath;
    this.lastPath = path;
    if (prevPath !== path) this.ui = { ...this.ui, mergeMenu: false, confirming: false, reviewOpen: false, prDraftMenu: false, editing: null, cloneOpen: false };
    clear(this.page);
    let m;
    const srv = w.server.repo(KEY);
    if (!srv) { this.page.append(this.notFound()); return; }
    const parts = path.split('/');
    const isRepo = parts[0] === 'acme' && parts[1] === 'sales-reports';
    let body;
    let tab = 'code';
    if (!isRepo) body = this.notFound();
    else if ((m = /^acme\/sales-reports\/?(?:tree\/(.+))?$/.exec(path))) body = this.code(m[1]);
    else if (/\/issues\/?$/.test(path)) { tab = 'issues'; body = this.issues(); }
    else if ((m = /\/issues\/(\d+)$/.exec(path))) { tab = 'issues'; body = this.issue(Number(m[1])); }
    else if (/\/pulls\/?$/.test(path)) { tab = 'pulls'; body = this.pulls(); }
    else if ((m = /\/pull\/new\/(.+)$/.exec(path))) { tab = 'pulls'; body = this.compare(srv.defaultBranch, m[1]); }
    else if ((m = /\/compare\/([^.]+)\.\.\.(.+)$/.exec(path))) { tab = 'pulls'; body = this.compare(m[1], m[2]); }
    else if ((m = /\/pull\/(\d+)(?:\/(files|commits))?$/.exec(path))) { tab = 'pulls'; body = this.pull(Number(m[1]), m[2] || 'conversation'); }
    else body = this.notFound();
    append(this.page, [this.header(), isRepo ? this.repoHead(tab) : null, h('div.ghp-body', body)]);
    scrollBox.scrollTop = keepScroll;
    if (prevPath !== path) this.page.classList.add('enter'), requestAnimationFrame(() => this.page.classList.remove('enter'));
  }

  // ---------- chrome ----------
  header() {
    return h('header.gh-top',
      h('span.gh-mark', { 'aria-hidden': 'true', html: '<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="15" fill="currentColor"/><path fill="#fff" d="M9 9.5 11.6 12a8.4 8.4 0 0 1 6.8 0L21 9.5l.6 4.3a6.6 6.6 0 0 1 .9 3.3c0 3.5-2.9 5.4-7.5 5.4s-7.5-1.9-7.5-5.4c0-1.2.3-2.3.9-3.3Z"/><circle cx="12.4" cy="17" r="1.1" fill="currentColor"/><circle cx="17.6" cy="17" r="1.1" fill="currentColor"/></svg>' }),
      h('a.gh-top-crumb', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}`); } } }, h('span', 'acme'), h('span.sep', '/'), h('strong', 'sales-reports')),
      h('span.gh-top-fill'),
      h('span.gh-search', 'Type / to search'),
      h('span.gh-avatar', { title: this.w.me.login }, 'AR'),
    );
  }
  repoHead(tab) {
    const srv = this.w.server.repo(KEY);
    const openIssues = srv.issues.filter((i) => i.state === 'open').length;
    const openPRs = srv.pulls.filter((p) => p.state === 'open').length;
    const t = (id, label, ic, n, url) => h('a.gh-tab' + (tab === id ? '.on' : ''), { href: '#', on: { click: (e) => { e.preventDefault(); this.go(url); } } }, icon(ic), label, n ? h('span.gh-count', String(n)) : null);
    return h('div.gh-repohead',
      h('div.gh-reponame', icon('repo'), h('a', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}`); } } }, 'acme'), h('span.sep', '/'), h('strong', 'sales-reports'), h('span.gh-label-outline', 'Private')),
      h('nav.gh-tabs', t('code', 'Code', 'code', 0, `https://github.com/${KEY}`), t('issues', 'Issues', 'issue', openIssues, `https://github.com/${KEY}/issues`), t('pulls', 'Pull requests', 'pr', openPRs, `https://github.com/${KEY}/pulls`)),
    );
  }
  notFound() {
    return h('div.gh-404', h('h2', 'Page not found'), h('p', 'This practice GitHub only hosts acme/sales-reports.'), h('button.gh-btn', { type: 'button', on: { click: () => this.go(`https://github.com/${KEY}`) } }, 'Go to acme/sales-reports'));
  }

  ago(t) { return relTime((this.w.clock - t) / 60000); }
  avatar(login, size = 20) { return h('span.gh-av', { style: { width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.42) + 'px' }, 'data-who': login }, login.split('-').map((x) => x[0].toUpperCase()).join('')); }

  // ---------- Code ----------
  code(branchArg) {
    const w = this.w;
    const srv = w.server.repo(KEY);
    const branch = branchArg && branchArg in srv.branches ? branchArg : srv.defaultBranch;
    const head = w.commits.get(srv.branches[branch]);
    const out = h('div.gh-code');
    // recent pushes banners
    const recent = Object.entries(srv.pushedAt).filter(([b, t]) => b !== srv.defaultBranch && b in srv.branches && !srv.pulls.some((p) => p.head === b && p.state === 'open') && w.clock - t < 60 * 60000 && w.range(srv.branches[srv.defaultBranch], srv.branches[b]).length > 0);
    for (const [b, t] of recent) {
      out.append(h('div.gh-banner',
        icon('branch'), h('span', h('strong', b), ` had recent pushes ${this.ago(t)}`),
        h('button.gh-btn.primary', { type: 'button', 'data-act': 'compare', on: { click: () => this.go(`https://github.com/${KEY}/compare/${srv.defaultBranch}...${b}?expand=1`) } }, 'Compare & pull request'),
      ));
    }
    const sel = h('select.gh-branchsel', { 'aria-label': 'Switch branches', on: { change: (e) => this.go(`https://github.com/${KEY}${e.target.value === srv.defaultBranch ? '' : '/tree/' + e.target.value}`) } },
      Object.keys(srv.branches).sort((a, b) => (a === srv.defaultBranch ? -1 : b === srv.defaultBranch ? 1 : a.localeCompare(b))).map((b) => h('option', { value: b, selected: b === branch }, b)));
    const nBranches = Object.keys(srv.branches).length;
    const count = w.ancestors(head.hash).size;
    out.append(h('div.gh-toolbar',
      h('label.gh-branchpick', icon('branch'), sel, icon('caret')),
      h('span.gh-meta', icon('branch', 14), `${nBranches} Branch${nBranches > 1 ? 'es' : ''}`),
      h('span.gh-toolbar-fill'),
      h('button.gh-btn.primary.code', { type: 'button', on: { click: () => { this.ui.cloneOpen = !this.ui.cloneOpen; this.render(); } } }, icon('code'), 'Code', icon('caret')),
    ));
    if (this.ui.cloneOpen) {
      out.append(h('div.gh-clonebox',
        h('div.gh-clonetitle', icon('code'), 'Clone'),
        h('div.gh-clonetabs', h('span.on', 'HTTPS'), h('span', 'SSH'), h('span', 'GitHub CLI')),
        h('div.gh-cloneurl', h('code', `https://github.com/${KEY}.git`)),
        h('p.gh-muted', 'Clone using the web URL. Copy it into your terminal after ', h('code', 'git clone'), '.'),
      ));
    }
    const files = new Map();
    for (const p of Object.keys(head.tree)) { const top = p.split('/')[0]; files.set(top, p.includes('/') ? 'dir' : 'file'); }
    const lastFor = (top) => {
      for (let c = head; c; c = c.parents[0] && w.commits.get(c.parents[0])) {
        const parent = c.parents[0] ? w.commits.get(c.parents[0]).tree : {};
        if (Object.keys({ ...c.tree, ...parent }).some((p) => (p === top || p.startsWith(top + '/')) && c.tree[p] !== parent[p])) return c;
      }
      return head;
    };
    const rows = [...files].sort((a, b) => (a[1] !== b[1] ? (a[1] === 'dir' ? -1 : 1) : a[0].localeCompare(b[0])));
    out.append(h('div.gh-filebox',
      h('div.gh-filebox-head', this.avatar(head.author.login || 'ana-rojas'), h('strong', head.author.login || head.author.name), h('span.gh-commitmsg', head.message.split('\n')[0]), h('span.gh-fill'), h('code.gh-sha', short(head.hash)), h('span.gh-muted', ' · ' + this.ago(head.date)), h('span.gh-commits', icon('book', 14), `${count} Commits`)),
      rows.map(([name, type]) => { const c = lastFor(name); return h('div.gh-filerow', h('span.gh-ficon' + (type === 'dir' ? '.dir' : ''), icon(type === 'dir' ? 'folder' : 'file')), h('span.gh-fname', name), h('span.gh-fmsg', c.message.split('\n')[0]), h('span.gh-fwhen', this.ago(c.date))); }),
    ));
    if (head.tree['README.md']) out.append(h('div.gh-readme', h('div.gh-readme-head', icon('book'), 'README'), h('div.gh-markdown', mdLite(head.tree['README.md']))));
    return out;
  }

  // ---------- Issues ----------
  issues() {
    const srv = this.w.server.repo(KEY);
    const open = srv.issues.filter((i) => i.state === 'open');
    const closed = srv.issues.filter((i) => i.state === 'closed');
    return h('div.gh-list',
      h('div.gh-list-head', h('span.on', icon('issue'), `${open.length} Open`), h('span', icon('check'), `${closed.length} Closed`)),
      [...srv.issues].sort((a, b) => b.number - a.number).map((i) => h('a.gh-list-row', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}/issues/${i.number}`); } } },
        h('span.gh-state-ic' + (i.state === 'open' ? '.open' : '.done'), icon(i.state === 'open' ? 'issue' : 'closed')),
        h('span.gh-list-main', h('strong', i.title), i.labels.map((l) => h('span.gh-lbl', { 'data-l': l }, l)), h('span.gh-sub', `#${i.number} opened ${this.ago(i.createdAt)} by ${i.author}`)),
      )),
    );
  }
  issue(n) {
    const w = this.w;
    const iss = w.server.issue(KEY, n);
    if (!iss) return this.notFound();
    const srv = w.server.repo(KEY);
    const prs = srv.pulls.filter((p) => p.linkedIssues.includes(n) || iss.linkedBranches.includes(p.head));
    const dev = h('div.gh-side-sec', h('h4', 'Development'));
    if (iss.linkedBranches.length || prs.length) {
      for (const b of iss.linkedBranches) dev.append(h('div.gh-side-item', icon('branch', 14), h('code', b), b in srv.branches ? null : h('span.gh-muted', ' (deleted)')));
      for (const p of prs) dev.append(h('div.gh-side-item', icon(p.state === 'merged' ? 'merged' : 'pr', 14), h('a', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}/pull/${p.number}`); } } }, `${p.title} #${p.number}`)));
    }
    if (iss.state === 'open') {
      dev.append(h('button.gh-linkbtn', { type: 'button', 'data-act': 'create-branch', on: { click: () => { this.act('gh.createBranchFromIssue', { number: n }); this.ui.branchMade = n; } } }, 'Create a branch'), h('p.gh-muted.small', 'for this issue or link a pull request.'));
    }
    if (this.ui.branchMade === n && iss.linkedBranches.length) {
      const b = iss.linkedBranches[iss.linkedBranches.length - 1];
      dev.append(h('div.gh-tip', h('strong', 'Branch created. Run locally:'), h('pre', `git fetch origin\ngit switch ${b}`)));
    }
    return h('div.gh-issue',
      h('h1.gh-title', iss.title, h('span.gh-num', ` #${iss.number}`)),
      h('div.gh-titlemeta', h('span.gh-state' + (iss.state === 'open' ? '.open' : '.done'), icon(iss.state === 'open' ? 'issue' : 'closed', 14), iss.state === 'open' ? 'Open' : 'Closed'), h('span.gh-muted', `${iss.author} opened this issue ${this.ago(iss.createdAt)}`)),
      h('div.gh-split',
        h('div.gh-main',
          this.comment(iss.author, iss.createdAt, iss.body),
          iss.comments.map((c) => this.comment(c.by, c.at, c.body)),
          iss.state === 'closed' && iss.closedBy ? h('div.gh-event', h('span.gh-event-ic.merged', icon('closed', 14)), h('span', h('strong', 'ana-rojas'), ` closed this as completed in #${iss.closedBy}`)) : null,
        ),
        h('aside.gh-side',
          h('div.gh-side-sec', h('h4', 'Assignees'), iss.assignees.length ? iss.assignees.map((a) => h('div.gh-side-item', this.avatar(a, 18), a)) : h('span.gh-muted', 'No one assigned')),
          h('div.gh-side-sec', h('h4', 'Labels'), iss.labels.length ? iss.labels.map((l) => h('span.gh-lbl', { 'data-l': l }, l)) : h('span.gh-muted', 'None yet')),
          dev,
        ),
      ),
    );
  }
  comment(by, at, body, extra = null) {
    return h('div.gh-comment', this.avatar(by, 32), h('div.gh-comment-box', h('div.gh-comment-head', h('strong', by), h('span.gh-muted', ` commented ${this.ago(at)}`), extra), h('div.gh-markdown', body ? mdLite(body) : h('em.gh-muted', 'No description provided.'))));
  }

  // ---------- Pull requests ----------
  pulls() {
    const srv = this.w.server.repo(KEY);
    const open = srv.pulls.filter((p) => p.state === 'open');
    const closed = srv.pulls.filter((p) => p.state !== 'open');
    if (!srv.pulls.length) return h('div.gh-list', h('div.gh-list-head', h('span.on', icon('pr'), '0 Open'), h('span', icon('check'), '0 Closed')), h('div.gh-blank', h('h3', 'Welcome to pull requests!'), h('p.gh-muted', 'Pull requests help you collaborate on code with other people. Push a branch, then open one here.')));
    return h('div.gh-list',
      h('div.gh-list-head', h('span.on', icon('pr'), `${open.length} Open`), h('span', icon('check'), `${closed.length} Closed`)),
      [...srv.pulls].sort((a, b) => b.number - a.number).map((p) => h('a.gh-list-row', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}/pull/${p.number}`); } } },
        h('span.gh-state-ic.' + (p.state === 'merged' ? 'merged' : p.state === 'closed' ? 'closedpr' : p.draft ? 'draft' : 'open'), icon(p.state === 'merged' ? 'merged' : 'pr')),
        h('span.gh-list-main', h('strong', p.title), h('span.gh-sub', `#${p.number} ${p.state === 'merged' ? 'merged' : 'opened'} ${this.ago(p.state === 'merged' ? p.mergedAt : p.createdAt)} by ${p.author}`), p.state === 'open' ? h('span.gh-sub', ' · ' + reviewWord(this.w.server.reviewState(p))) : null),
      )),
    );
  }

  compare(base, head) {
    const w = this.w;
    const srv = w.server.repo(KEY);
    if (!(head in srv.branches)) return h('div.gh-blank', h('h3', 'There isn’t anything to compare.'), h('p.gh-muted', `${head} is not on GitHub yet. Push it first: `, h('code', `git push -u origin ${head}`)));
    const existing = srv.pulls.find((p) => p.head === head && p.state === 'open');
    const commits = w.range(srv.branches[base], srv.branches[head]).reverse();
    const files = (() => { const mb = w.mergeBase(srv.branches[base], srv.branches[head]); const a = mb ? w.commits.get(mb).tree : {}; const b = w.commits.get(srv.branches[head]).tree; return Object.keys({ ...a, ...b }).sort().filter((p) => a[p] !== b[p]).map((p) => ({ path: p, before: a[p], after: b[p] })); })();
    const mergeable = w.server.prMergeable(KEY, { head, base });
    const f = (this.form[head] ||= { title: commits.length === 1 ? commits[0].message.split('\n')[0] : head.replace(/^\d+-/, '').replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase()), body: '', reviewers: [] });
    const titleIn = h('input.gh-input', { value: f.title, 'aria-label': 'Title', on: { input: (e) => (f.title = e.target.value) } });
    const bodyIn = h('textarea.gh-textarea', { placeholder: 'Add a description. Tip: write "Closes #42" to link the issue.', 'aria-label': 'Description', rows: 6, on: { input: (e) => (f.body = e.target.value) } });
    bodyIn.value = f.body;
    const users = ['luis-mora'];
    const create = (draft) => this.act('gh.createPR', { head, base, title: f.title.trim(), body: f.body, reviewers: f.reviewers, draft });
    return h('div.gh-compare',
      h('h1.gh-title.small', existing ? 'Comparing changes' : 'Open a pull request'),
      h('p.gh-muted', 'Create a new pull request by comparing changes across two branches.'),
      h('div.gh-range', icon('pr'), h('span.gh-refsel', 'base: ', h('strong', base)), h('span.gh-arrow', '←'), h('span.gh-refsel', 'compare: ', h('strong', head)), mergeable.ok ? h('span.gh-ok', icon('check', 14), ' Able to merge.') : h('span.gh-bad', icon('x', 14), ' Can’t automatically merge.'), h('span.gh-muted', mergeable.ok ? ' These branches can be automatically merged.' : ' You can still create the pull request.')),
      existing ? h('div.gh-flash', 'A pull request already exists for this branch: ', h('a', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}/pull/${existing.number}`); } } }, `${existing.title} #${existing.number}`)) :
      h('div.gh-split',
        h('div.gh-main',
          h('div.gh-composer', this.avatar(w.me.login, 32), h('div.gh-composer-box',
            h('label.gh-field', h('span', 'Add a title'), titleIn),
            h('label.gh-field', h('span', 'Add a description'), bodyIn),
            h('div.gh-composer-foot',
              h('span.gh-muted.small', 'Markdown is supported'),
              h('span.gh-fill'),
              h('div.gh-splitbtn',
                h('button.gh-btn.primary', { type: 'button', 'data-act': 'create-pr', on: { click: () => create(false) } }, 'Create pull request'),
                h('button.gh-btn.primary.caret', { type: 'button', 'aria-label': 'More options', on: { click: () => { this.ui.prDraftMenu = !this.ui.prDraftMenu; this.render(); } } }, icon('caret')),
                this.ui.prDraftMenu ? h('div.gh-menu', h('button', { type: 'button', on: { click: () => create(true) } }, h('strong', 'Create draft pull request'), h('span', 'Cannot be merged until marked ready for review'))) : null,
              ),
            ),
          )),
        ),
        h('aside.gh-side',
          h('div.gh-side-sec', h('h4', 'Reviewers'), users.map((u) => h('label.gh-check', h('input', { type: 'checkbox', 'aria-label': u, checked: f.reviewers.includes(u), on: { change: (e) => { f.reviewers = e.target.checked ? [...f.reviewers, u] : f.reviewers.filter((x) => x !== u); } } }), this.avatar(u, 18), u))),
          h('div.gh-side-sec', h('h4', 'Assignees'), h('span.gh-muted', 'No one—assign yourself')),
          h('div.gh-side-sec', h('h4', 'Labels'), h('span.gh-muted', 'None yet')),
        ),
      ),
      h('div.gh-summary', h('span', icon('book', 14), `${commits.length} commit${commits.length === 1 ? '' : 's'}`), h('span', icon('file', 14), `${files.length} file${files.length === 1 ? '' : 's'} changed`), h('span', this.avatar(w.me.login, 16), '1 contributor')),
      this.diffs(files),
    );
  }

  pull(n, tab) {
    const w = this.w;
    const srv = w.server.repo(KEY);
    const pr = w.server.pull(KEY, n);
    if (!pr) return this.notFound();
    const commits = w.server.prCommits(KEY, pr);
    const files = w.server.prFiles(KEY, pr);
    let add = 0;
    let del = 0;
    for (const f of files) { const s = diffStat(f.before ?? '', f.after ?? ''); add += s.add; del += s.del; }
    const stateCls = pr.state === 'merged' ? 'merged' : pr.state === 'closed' ? 'closedpr' : pr.draft ? 'draft' : 'open';
    const stateTxt = pr.state === 'merged' ? 'Merged' : pr.state === 'closed' ? 'Closed' : pr.draft ? 'Draft' : 'Open';
    const tabBtn = (id, label, ic, count) => h('a.gh-prtab' + (tab === id ? '.on' : ''), { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}/pull/${n}${id === 'conversation' ? '' : '/' + id}`); } } }, icon(ic, 14), label, h('span.gh-count', String(count)));
    const head = h('div.gh-prhead',
      h('h1.gh-title', pr.title, h('span.gh-num', ` #${pr.number}`)),
      h('div.gh-titlemeta',
        h('span.gh-state.' + stateCls, icon(pr.state === 'merged' ? 'merged' : 'pr', 14), stateTxt),
        h('span.gh-muted', h('strong', pr.state === 'merged' ? pr.mergedBy : pr.author), pr.state === 'merged' ? ` merged ${commits.length} commit${commits.length === 1 ? '' : 's'} into ` : ` wants to merge ${commits.length} commit${commits.length === 1 ? '' : 's'} into `, h('code.gh-ref', pr.base), ' from ', h('code.gh-ref', pr.head)),
      ),
      h('nav.gh-prtabs', tabBtn('conversation', 'Conversation', 'issue', 1 + pr.comments.length + pr.reviews.length), tabBtn('commits', 'Commits', 'book', commits.length), tabBtn('files', 'Files changed', 'file', files.length), h('span.gh-fill'), h('span.gh-diffstat', h('span.add', `+${add}`), ' ', h('span.del', `−${del}`))),
    );
    let body;
    if (tab === 'files') body = h('div', h('div.gh-files-bar', h('span.gh-muted', `${files.length} file${files.length === 1 ? '' : 's'}`), h('span.gh-fill'), pr.state === 'open' ? this.reviewButton(pr) : null), this.diffs(files));
    else if (tab === 'commits') body = h('div.gh-commitlist', commits.map((c) => h('div.gh-commitrow', this.avatar(c.author.login || 'ana-rojas', 20), h('span.gh-commitmsg', c.message.split('\n')[0]), h('span.gh-muted', `${c.author.login || c.author.name} committed ${this.ago(c.date)}`), h('span.gh-fill'), h('code.gh-sha', short(c.hash)))));
    else body = this.conversation(pr, commits);
    return h('div.gh-pr', head, body);
  }

  reviewButton(pr) {
    const own = pr.author === this.w.me.login;
    const f = (this.form['review' + pr.number] ||= { body: '', state: 'COMMENTED' });
    const wrap = h('div.gh-reviewwrap');
    wrap.append(h('button.gh-btn.primary', { type: 'button', 'data-act': 'review', on: { click: () => { this.ui.reviewOpen = !this.ui.reviewOpen; this.render(); } } }, 'Review changes', icon('caret')));
    if (this.ui.reviewOpen) {
      const ta = h('textarea.gh-textarea', { rows: 4, placeholder: 'Leave a comment', 'aria-label': 'Review summary', on: { input: (e) => (f.body = e.target.value) } });
      ta.value = f.body;
      const opt = (state, label, desc) => h('label.gh-radio' + (own && state !== 'COMMENTED' ? '.off' : ''), h('input', { type: 'radio', name: 'rv', disabled: own && state !== 'COMMENTED', checked: f.state === state, on: { change: () => (f.state = state) } }), h('span', h('strong', label), h('span.gh-muted', desc)));
      wrap.append(h('div.gh-pop',
        h('h4', 'Finish your review'), ta,
        opt('COMMENTED', 'Comment', 'Submit general feedback without explicit approval.'),
        opt('APPROVED', 'Approve', own ? 'Pull request authors can’t approve their own pull request.' : 'Submit feedback and approve merging these changes.'),
        opt('CHANGES_REQUESTED', 'Request changes', own ? 'Pull request authors can’t request changes on their own pull request.' : 'Submit feedback that must be addressed before merging.'),
        h('div.gh-pop-foot', h('button.gh-btn.primary', { type: 'button', on: { click: () => { if (f.state !== 'APPROVED' && !f.body.trim()) { ta.focus(); ta.classList.add('need'); return; } this.ui.reviewOpen = false; this.act('gh.review', { number: pr.number, state: f.state, body: f.body }); f.body = ''; } } }, 'Submit review')),
      ));
    }
    return wrap;
  }

  conversation(pr, commits) {
    const w = this.w;
    const srv = w.server.repo(KEY);
    const timeline = [];
    const mine = pr.author === w.me.login && pr.state === 'open';
    const editBtn = mine && this.ui.editing !== pr.number ? h('button.gh-linkbtn.small', { type: 'button', 'data-act': 'edit-pr', on: { click: () => { this.ui.editing = pr.number; this.form['e' + pr.number] = { body: pr.body }; this.render(); } } }, 'Edit') : null;
    let first = this.comment(pr.author, pr.createdAt, pr.body, [h('span.gh-chip', 'Author'), editBtn]);
    if (this.ui.editing === pr.number) {
      const f = this.form['e' + pr.number] ||= { body: pr.body };
      const ta = h('textarea.gh-textarea', { rows: 6, 'aria-label': 'Pull request description', on: { input: (e) => (f.body = e.target.value) } });
      ta.value = f.body;
      setTimeout(() => ta.focus(), 0);
      first = h('div.gh-comment', this.avatar(pr.author, 32), h('div.gh-composer-box', h('label.gh-field', h('span', 'Edit description'), ta), h('div.gh-composer-foot', h('span.gh-muted.small', 'Tip: "Closes #42" links the issue.'), h('span.gh-fill'),
        h('button.gh-btn', { type: 'button', on: { click: () => { this.ui.editing = null; this.render(); } } }, 'Cancel'),
        h('button.gh-btn.primary', { type: 'button', 'data-act': 'save-pr', on: { click: () => { this.ui.editing = null; this.act('gh.editPR', { number: pr.number, body: f.body }); } } }, 'Update comment'))));
    }
    timeline.push({ at: pr.createdAt, el: first });
    for (const c of commits) timeline.push({ at: c.date + 1, el: h('div.gh-event', h('span.gh-event-ic', icon('book', 14)), this.avatar(c.author.login || 'ana-rojas', 18), h('span.gh-commitmsg', c.message.split('\n')[0]), h('span.gh-fill'), h('code.gh-sha', short(c.hash))) });
    for (const r of pr.reviews) {
      const cls = r.state === 'APPROVED' ? 'ok' : r.state === 'CHANGES_REQUESTED' ? 'bad' : '';
      const verb = r.state === 'APPROVED' ? 'approved these changes' : r.state === 'CHANGES_REQUESTED' ? 'requested changes' : 'reviewed';
      timeline.push({ at: r.at, el: h('div.gh-review.' + (cls || 'plain'), h('div.gh-event', h('span.gh-event-ic.' + cls, icon(r.state === 'APPROVED' ? 'check' : r.state === 'CHANGES_REQUESTED' ? 'x' : 'eye', 14)), this.avatar(r.by, 18), h('span', h('strong', r.by), ` ${verb} ${this.ago(r.at)}`)), r.body ? h('div.gh-review-body', mdLite(r.body)) : null) });
    }
    for (const c of pr.comments) timeline.push({ at: c.at, el: this.comment(c.by, c.at, c.body) });
    if (pr.state === 'merged') timeline.push({ at: pr.mergedAt, el: h('div.gh-event', h('span.gh-event-ic.merged', icon('merged', 14)), h('span', h('strong', pr.mergedBy), ` merged commit `, h('code', short(pr.mergeCommit)), ` into `, h('code.gh-ref', pr.base), ` ${this.ago(pr.mergedAt)}`)) });
    if (pr.headDeleted) timeline.push({ at: pr.mergedAt + 1, el: h('div.gh-event', h('span.gh-event-ic', icon('branch', 14)), h('span', h('strong', 'ana-rojas'), ' deleted the ', h('code.gh-ref', pr.head), ' branch')) });
    timeline.sort((a, b) => a.at - b.at);
    const linked = [...new Set([...pr.linkedIssues, ...srv.issues.filter((i) => i.linkedBranches.includes(pr.head)).map((i) => i.number)])];
    const reviewers = [...new Set([...pr.reviewers, ...pr.reviews.map((r) => r.by)])];
    return h('div.gh-split',
      h('div.gh-main', timeline.map((x) => x.el), this.mergeBox(pr),
        pr.state === 'open' ? this.commentBox(pr) : null),
      h('aside.gh-side',
        h('div.gh-side-sec', h('h4', 'Reviewers'), reviewers.length ? reviewers.map((r) => { const last = pr.reviews.filter((x) => x.by === r).pop(); return h('div.gh-side-item', this.avatar(r, 18), r, h('span.gh-fill'), last ? h('span.gh-rvstate.' + (last.state === 'APPROVED' ? 'ok' : last.state === 'CHANGES_REQUESTED' ? 'bad' : 'plain'), icon(last.state === 'APPROVED' ? 'check' : last.state === 'CHANGES_REQUESTED' ? 'x' : 'eye', 14)) : h('span.gh-rvstate.wait', icon('dot', 14))); }) : h('span.gh-muted', 'No reviews')),
        h('div.gh-side-sec', h('h4', 'Development'), linked.length ? [h('p.gh-muted.small', pr.state === 'merged' ? 'Successfully merging this pull request closed these issues.' : 'Successfully merging this pull request may close these issues.'), linked.map((i) => { const iss = w.server.issue(KEY, i); return h('div.gh-side-item', icon(iss?.state === 'closed' ? 'closed' : 'issue', 14), h('a', { href: '#', on: { click: (e) => { e.preventDefault(); this.go(`https://github.com/${KEY}/issues/${i}`); } } }, `${iss?.title || ''} #${i}`)); })] : h('span.gh-muted.small', 'No linked issues. Write "Closes #42" in the description to link one.')),
      ),
    );
  }

  commentBox(pr) {
    const f = (this.form['c' + pr.number] ||= { body: '' });
    const ta = h('textarea.gh-textarea', { rows: 3, placeholder: 'Add your comment here…', 'aria-label': 'Comment', on: { input: (e) => (f.body = e.target.value) } });
    ta.value = f.body;
    return h('div.gh-composer', this.avatar(this.w.me.login, 32), h('div.gh-composer-box', h('label.gh-field', h('span', 'Add a comment'), ta), h('div.gh-composer-foot', h('span.gh-fill'), h('button.gh-btn', { type: 'button', on: { click: () => { if (!f.body.trim()) return; this.act('gh.comment', { number: pr.number, body: f.body }); f.body = ''; } } }, 'Comment'))));
  }

  mergeBox(pr) {
    const w = this.w;
    const srv = w.server.repo(KEY);
    if (pr.state === 'merged') {
      return h('div.gh-mergebox.merged',
        h('span.gh-mergebox-ic.merged', icon('merged', 20)),
        h('div.gh-mergebox-main',
          h('strong', 'Pull request successfully merged and closed'),
          pr.headDeleted ? h('p.gh-muted', 'The ', h('code.gh-ref', pr.head), ' branch has been deleted.') : h('p.gh-muted', 'You’re all set — the ', h('code.gh-ref', pr.head), ' branch can be safely deleted.'),
        ),
        pr.headDeleted ? h('button.gh-btn', { type: 'button', on: { click: () => this.act('gh.restoreBranch', { number: pr.number }) } }, 'Restore branch') : h('button.gh-btn', { type: 'button', 'data-act': 'delete-branch', on: { click: () => this.act('gh.deleteBranch', { number: pr.number }) } }, 'Delete branch'),
      );
    }
    if (pr.state === 'closed') return h('div.gh-mergebox', h('strong', 'Closed with unmerged commits'));
    const rs = w.server.reviewState(pr);
    const mg = w.server.prMergeable(KEY, pr);
    const can = w.server.canMerge(KEY, pr);
    const rows = [];
    rows.push(h('div.gh-mrow', h('span.gh-mrow-ic.' + (rs === 'APPROVED' ? 'ok' : rs === 'CHANGES_REQUESTED' ? 'bad' : 'warn'), icon(rs === 'APPROVED' ? 'check' : rs === 'CHANGES_REQUESTED' ? 'x' : 'dot', 16)),
      h('div', h('strong', rs === 'APPROVED' ? 'Changes approved' : rs === 'CHANGES_REQUESTED' ? 'Changes requested' : 'Review required'), h('p.gh-muted.small', rs === 'APPROVED' ? `${pr.reviews.filter((r) => r.state === 'APPROVED').length} approving review` : rs === 'CHANGES_REQUESTED' ? 'A reviewer asked for changes. Push new commits to this branch, then ask for another look.' : srv.requireApproval ? 'At least 1 approving review is required to merge.' : 'Reviews are recommended before merging.'))));
    if (mg.ok && mg.behind > 0) rows.push(h('div.gh-mrow', h('span.gh-mrow-ic.warn', icon('branch', 16)), h('div', h('strong', 'This branch is out-of-date with the base branch'), h('p.gh-muted.small', `Merge the latest changes from ${pr.base} into this branch.`)), h('button.gh-btn', { type: 'button', on: { click: () => this.act('gh.updateBranch', { number: pr.number }) } }, 'Update branch')));
    rows.push(mg.ok
      ? h('div.gh-mrow', h('span.gh-mrow-ic.ok', icon('check', 16)), h('div', h('strong', 'This branch has no conflicts with the base branch'), h('p.gh-muted.small', 'Merging can be performed automatically.')))
      : h('div.gh-mrow', h('span.gh-mrow-ic.bad', icon('x', 16)), h('div', h('strong', 'This branch has conflicts that must be resolved'), h('p.gh-muted.small', 'Use the command line to resolve conflicts before continuing. Conflicting files: '), mg.conflicts.map((p) => h('code', p))), h('button.gh-btn', { type: 'button', disabled: true, title: 'Resolve them in your terminal for this practice' }, 'Resolve conflicts')));
    if (pr.draft) rows.push(h('div.gh-mrow', h('span.gh-mrow-ic', icon('pr', 16)), h('div', h('strong', 'This pull request is still a work in progress'), h('p.gh-muted.small', 'Draft pull requests cannot be merged.')), h('button.gh-btn', { type: 'button', on: { click: () => this.act('gh.markReady', { number: pr.number }) } }, 'Ready for review')));
    const METHODS = { merge: ['Create a merge commit', 'All commits from this branch will be added to the base branch via a merge commit.'], squash: ['Squash and merge', 'The 1 commit from this branch will be added to the base branch.'], rebase: ['Rebase and merge', 'The commits from this branch will be rebased and added to the base branch.'] };
    const label = { merge: 'Merge pull request', squash: 'Squash and merge', rebase: 'Rebase and merge' }[this.ui.method];
    let action;
    if (this.ui.confirming && can.ok) {
      const f = (this.form['m' + pr.number] ||= { title: `${pr.title} (#${pr.number})` });
      action = h('div.gh-confirm',
        h('input.gh-input', { value: f.title, 'aria-label': 'Commit message', on: { input: (e) => (f.title = e.target.value) } }),
        h('div.gh-confirm-btns', h('button.gh-btn.primary', { type: 'button', 'data-act': 'confirm-merge', on: { click: () => { this.ui.confirming = false; this.act('gh.merge', { number: pr.number, method: this.ui.method }); } } }, `Confirm ${label.toLowerCase().replace('merge pull request', 'merge')}`), h('button.gh-btn', { type: 'button', on: { click: () => { this.ui.confirming = false; this.render(); } } }, 'Cancel')),
      );
    } else {
      action = h('div.gh-splitbtn',
        h('button.gh-btn.primary', { type: 'button', 'data-act': 'merge', disabled: !can.ok, on: { click: () => { this.ui.confirming = true; this.render(); } } }, label),
        h('button.gh-btn.primary.caret', { type: 'button', 'aria-label': 'Select merge method', disabled: !can.ok, on: { click: () => { this.ui.mergeMenu = !this.ui.mergeMenu; this.render(); } } }, icon('caret')),
        this.ui.mergeMenu ? h('div.gh-menu.up', Object.entries(METHODS).map(([k, [t, d]]) => h('button', { type: 'button', class: k === this.ui.method ? 'on' : '', on: { click: () => { this.ui.method = k; this.ui.mergeMenu = false; this.render(); } } }, h('strong', t), h('span', d)))) : null,
      );
    }
    const reason = !can.ok ? { 'changes-requested': 'Merging is blocked: changes were requested.', 'approval-required': 'Merging is blocked: an approving review is required.', conflicts: 'Merging is blocked: resolve the conflicts first.', draft: 'Merging is blocked: this is a draft.' }[can.reason] : null;
    return h('div.gh-mergebox' + (can.ok ? '.ready' : '.blocked'),
      h('span.gh-mergebox-ic.' + (can.ok ? 'ok' : 'blocked'), icon('pr', 20)),
      h('div.gh-mergebox-main', rows, h('div.gh-mrow.last', action, reason ? h('span.gh-muted.small', reason) : null)),
    );
  }

  diffs(files) {
    return h('div.gh-diffs', files.map((f) => {
      const s = diffStat(f.before ?? '', f.after ?? '');
      const table = h('table.gh-diff');
      for (const hk of hunks(f.before ?? '', f.after ?? '', 3)) {
        table.append(h('tr.hunk', h('td.ln'), h('td.ln'), h('td.code', `@@ -${hk.oldStart},${hk.oldLen} +${hk.newStart},${hk.newLen} @@`)));
        for (const l of hk.lines) table.append(h('tr.' + (l.op === '+' ? 'add' : l.op === '-' ? 'del' : 'ctx'), h('td.ln', l.oldNo && l.op !== '+' ? String(l.oldNo) : ''), h('td.ln', l.newNo && l.op !== '-' ? String(l.newNo) : ''), h('td.code', h('span.sign', l.op === ' ' ? ' ' : l.op === '-' ? '−' : '+'), l.text)));
      }
      return h('div.gh-difffile', h('div.gh-difffile-head', h('span.gh-diffstat', h('span.add', `+${s.add}`), ' ', h('span.del', `−${s.del}`)), h('code', f.path), f.before === undefined ? h('span.gh-chip', 'new') : f.after === undefined ? h('span.gh-chip', 'deleted') : null), h('div.gh-diffscroll', table));
    }));
  }
}

function reviewWord(s) { return s === 'APPROVED' ? 'Approved' : s === 'CHANGES_REQUESTED' ? 'Changes requested' : 'Review required'; }

/** Minimal markdown for README / comments. */
function mdLite(text) {
  const box = h('div');
  const lines = String(text).split('\n');
  let list = null;
  for (const l of lines) {
    if (/^#\s/.test(l)) { list = null; box.append(h('h2', l.replace(/^#\s/, ''))); continue; }
    if (/^##\s/.test(l)) { list = null; box.append(h('h3', l.replace(/^##\s/, ''))); continue; }
    if (/^[-*]\s/.test(l)) { if (!list) { list = h('ul'); box.append(list); } list.append(h('li', { html: inlineMd(l.replace(/^[-*]\s/, '')) })); continue; }
    list = null;
    if (!l.trim()) continue;
    box.append(h('p', { html: inlineMd(l) }));
  }
  return box;
}
function inlineMd(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|\s)#(\d+)/g, '$1<span class="gh-issue-ref">#$2</span>');
}
