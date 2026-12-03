// Simulated GitHub CLI (`gh`). Output modelled on gh 2.8x.
import { c, short, parseArgs, relTime } from './util.js';
import { git, suggest } from './git.js';
import { hunks } from './diff.js';

const quiet = { out() {}, err() {} };
const ago = (w, t) => relTime((w.clock - t) / 60000);

function repoKey(w, io, flags) {
  if (flags && (flags.R || flags.repo)) return flags.R || flags.repo;
  const repo = w.repoAt();
  const key = repo?.remoteKey();
  if (!key) {
    io.err('failed to run git: fatal: not a git repository (or any of the parent directories): .git');
    return null;
  }
  return key;
}
function needAuth(w, io) {
  if (w.gh.authed) return true;
  io.err('To get started with GitHub CLI, please run:  gh auth login');
  io.err('Alternatively, populate the GH_TOKEN environment variable with a GitHub API authentication token.');
  w.emit({ kind: 'gh', what: 'not-authed' });
  return false;
}
function prFor(w, key, arg, io) {
  const srv = w.server.repo(key);
  if (arg) {
    const n = Number(String(arg).replace(/^#/, '').replace(/.*\/pull\//, ''));
    const pr = srv.pulls.find((p) => p.number === n) || srv.pulls.find((p) => p.head === arg);
    if (!pr) { io.err(`GraphQL: Could not resolve to a PullRequest with the number of ${arg}. (repository.pullRequest)`); return null; }
    return pr;
  }
  const branch = w.repoAt()?.branch;
  const pr = [...srv.pulls].reverse().find((p) => p.head === branch);
  if (!pr) { io.err(`no pull requests found for branch "${branch}"`); return null; }
  return pr;
}
const stateWord = (pr) => (pr.state === 'merged' ? c.magenta('Merged') : pr.state === 'closed' ? c.red('Closed') : pr.draft ? c.dim('Draft') : c.green('Open'));

function table(io, headers, rows) {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => (typeof r[i] === 'string' ? r[i] : r[i].text).length)));
  io.out(headers.map((h, i) => c.dim(h.padEnd(widths[i] + 2))));
  for (const r of rows) io.out(r.map((cell, i) => (typeof cell === 'string' ? cell.padEnd(widths[i] + 2) : { ...cell, text: cell.text.padEnd(widths[i] + 2) })));
}

export function gh(w, argv, io) {
  if (!w.gh.installed) { io.err(w.os === 'win' ? "gh : The term 'gh' is not recognized as the name of a cmdlet, function, script file, or operable program." : `${w.os === 'mac' ? 'zsh' : 'bash'}: command not found: gh`); return 127; }
  let [group, action, ...rest] = argv;
  if (group && w.gh.aliases[group]) return gh(w, [...w.gh.aliases[group].split(' '), ...argv.slice(1)], io);
  if (!group || group === '--help' || group === 'help') {
    io.out('Work seamlessly with GitHub from the command line.');
    io.out('');
    io.out(c.bold('USAGE'));
    io.out('  gh <command> <subcommand> [flags]');
    io.out('');
    io.out(c.bold('CORE COMMANDS'));
    io.out('  auth:        Authenticate gh and git with GitHub');
    io.out('  browse:      Open repositories, issues, pull requests, and more in the browser');
    io.out('  issue:       Manage issues');
    io.out('  pr:          Manage pull requests');
    io.out('  repo:        Manage repositories');
    return 0;
  }
  if (group === '--version' || group === 'version') { io.out('gh version 2.83.1 (2026-11-18)'); io.out('https://github.com/cli/cli/releases/tag/v2.83.1'); return 0; }
  const g = GROUPS[group];
  if (!g) {
    io.err(`unknown command "${group}" for "gh"`);
    const s = suggest(group, Object.keys(GROUPS));
    if (s) { io.err(''); io.err('Did you mean this?'); io.err('        ' + s); }
    io.err('');
    io.err("Usage:  gh <command> <subcommand> [flags]");
    return 1;
  }
  return g(w, action, rest, io);
}

const GROUPS = {
  auth(w, action, argv, io) {
    const { flags } = parseArgs(argv, ['hostname', 'h', 'git-protocol', 'p', 'web']);
    if (action === 'login') {
      const host = flags.hostname || 'GitHub.com';
      io.out([c.green('? '), c.bold('Where do you use GitHub? '), c.cyan(host === 'GitHub.com' ? 'GitHub.com' : 'Other')]);
      io.out([c.green('? '), c.bold('What is your preferred protocol for Git operations on this host? '), c.cyan('HTTPS')]);
      io.out([c.green('? '), c.bold('Authenticate Git with your GitHub credentials? '), c.cyan('Yes')]);
      io.out([c.green('? '), c.bold('How would you like to authenticate GitHub CLI? '), c.cyan('Login with a web browser')]);
      io.out('');
      io.out([c.yellow('! '), 'First copy your one-time code: ', c.bold('51E6-B724')]);
      io.out('Press Enter to open https://github.com/login/device in your browser...');
      io.out([c.green('✓ '), 'Authentication complete.']);
      io.out(['- gh config set -h github.com git_protocol https']);
      io.out([c.green('✓ '), 'Configured git protocol']);
      io.out([c.green('✓ '), `Logged in as ${c.bold(w.me.login).text}`]);
      w.gh.authed = true;
      w.flags.credentialManager = true;
      w.emit({ kind: 'gh', what: 'auth-login' });
      return 0;
    }
    if (action === 'status') {
      if (!w.gh.authed) { io.err('You are not logged into any GitHub hosts. To log in, run: gh auth login'); return 1; }
      io.out('github.com');
      io.out(['  ', c.green('✓'), ` Logged in to github.com account ${c.bold(w.me.login).text} (keyring)`]);
      io.out('  - Active account: true');
      io.out(`  - Git operations protocol: ${w.gh.config.git_protocol}`);
      io.out("  - Token: gho_************************************");
      io.out("  - Token scopes: 'gist', 'read:org', 'repo', 'workflow'");
      w.emit({ kind: 'gh', what: 'auth-status' });
      return 0;
    }
    if (action === 'logout') { w.gh.authed = false; io.out([c.green('✓'), ` Logged out of github.com account ${w.me.login}`]); return 0; }
    if (action === 'setup-git') { w.flags.credentialManager = true; return 0; }
    io.err(`unknown command "${action}" for "gh auth"`);
    return 1;
  },

  config(w, action, argv, io) {
    if (action === 'set') { w.gh.config[argv[0]] = argv.slice(1).join(' '); w.emit({ kind: 'gh', what: 'config-set', key: argv[0] }); return 0; }
    if (action === 'get') { io.out(w.gh.config[argv[0]] ?? ''); return 0; }
    if (action === 'list') {
      const cfg = { git_protocol: 'https', editor: '', prompt: 'enabled', pager: '', http_unix_socket: '', browser: '', ...w.gh.config };
      for (const [k, v] of Object.entries(cfg)) io.out(`${k}=${v}`);
      w.emit({ kind: 'gh', what: 'config-list' });
      return 0;
    }
    io.err(`unknown command "${action}" for "gh config"`);
    return 1;
  },

  alias(w, action, argv, io) {
    if (action === 'set') {
      w.gh.aliases[argv[0]] = argv[1];
      io.out([c.dim('- '), `Creating alias for ${c.bold(argv[0]).text}: ${argv[1]}`]);
      io.out([c.green('✓ '), `Added alias ${argv[0]}`]);
      w.emit({ kind: 'gh', what: 'alias-set', name: argv[0] });
      return 0;
    }
    if (action === 'list') { for (const [k, v] of Object.entries(w.gh.aliases)) io.out(`${k}: ${v}`); return 0; }
    return 1;
  },

  browse(w, action, argv, io) {
    const key = repoKey(w, io);
    if (!key) return 1;
    const url = `https://github.com/${key}`;
    io.out(`Opening ${url.replace('https://', '')} in your browser.`);
    w.navigate(url);
    w.emit({ kind: 'gh', what: 'browse' });
    return 0;
  },

  repo(w, action, argv, io) {
    if (!needAuth(w, io)) return 4;
    const { flags, args } = parseArgs(argv);
    if (action === 'clone') {
      const key = args[0];
      if (!key) { io.err('cannot clone: repository argument required'); return 1; }
      const fullKey = key.includes('/') ? key.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '') : `${w.me.login}/${key}`;
      return git(w, ['clone', `https://github.com/${fullKey}.git`, ...(args[1] ? [args[1]] : [])], io);
    }
    if (action === 'view') {
      const key = args[0] || repoKey(w, io);
      if (!key) return 1;
      const srv = w.server.repo(key);
      if (!srv) { io.err(`GraphQL: Could not resolve to a Repository with the name '${key}'. (repository)`); return 1; }
      if (flags.web || flags.w) { io.out(`Opening github.com/${key} in your browser.`); w.navigate(`https://github.com/${key}`); return 0; }
      io.out(c.bold(key));
      io.out(srv.description);
      io.out('');
      const readme = w.commits.get(srv.branches[srv.defaultBranch])?.tree['README.md'] || '';
      readme.split('\n').forEach((l) => io.out('  ' + l));
      io.out(c.dim(`View this repository on GitHub: https://github.com/${key}`));
      w.emit({ kind: 'gh', what: 'repo-view' });
      return 0;
    }
    if (action === 'create') {
      io.err('This practice world only has the acme/sales-reports repository. In real life, `gh repo create` walks you through creating a new one.');
      return 1;
    }
    io.err(`unknown command "${action}" for "gh repo"`);
    return 1;
  },

  issue(w, action, argv, io) {
    if (!needAuth(w, io)) return 4;
    const { flags, args } = parseArgs(argv, ['title', 't', 'body', 'b', 'assignee', 'a', 'label', 'l', 'name', 'n', 'state', 's', 'R', 'repo', 'base']);
    const key = repoKey(w, io, flags);
    if (!key) return 1;
    const srv = w.server.repo(key);
    if (action === 'list') {
      const st = flags.state || flags.s || 'open';
      let list = srv.issues.filter((i) => i.state === st || st === 'all');
      const who = flags.assignee || flags.a;
      if (who) list = list.filter((i) => i.assignees.includes(who === '@me' ? w.me.login : who));
      list = [...list].sort((a, b) => b.number - a.number);
      if (!list.length) { io.out(''); io.out(`No issues match your search in ${key}`); io.out(''); w.emit({ kind: 'gh', what: 'issue-list' }); return 0; }
      io.out('');
      io.out(`Showing ${list.length} of ${list.length} ${st === 'all' ? '' : st + ' '}issue${list.length > 1 ? 's' : ''} in ${key}`);
      io.out('');
      table(io, ['ID', 'TITLE', 'LABELS', 'UPDATED'], list.map((i) => [i.state === 'open' ? c.green('#' + i.number) : c.magenta('#' + i.number), i.title, i.labels.join(', '), c.dim(ago(w, i.createdAt))]));
      w.emit({ kind: 'gh', what: 'issue-list' });
      return 0;
    }
    if (action === 'view') {
      const iss = w.server.issue(key, String(args[0] || '').replace('#', ''));
      if (!iss) { io.err(`GraphQL: Could not resolve to an issue or pull request with the number of ${args[0]}. (repository.issue)`); return 1; }
      if (flags.web || flags.w) { io.out(`Opening github.com/${key}/issues/${iss.number} in your browser.`); w.navigate(`https://github.com/${key}/issues/${iss.number}`); w.emit({ kind: 'gh', what: 'issue-view', number: iss.number, web: true }); return 0; }
      io.out(c.bold(`${iss.title} ${c.dim('#' + iss.number).text}`));
      io.out([iss.state === 'open' ? c.green('Open') : c.magenta('Closed'), ` • ${iss.author} opened ${ago(w, iss.createdAt)} • ${iss.comments.length} comments`]);
      if (iss.labels.length) io.out(`Labels: ${iss.labels.join(', ')}`);
      if (iss.assignees.length) io.out(`Assignees: ${iss.assignees.join(', ')}`);
      io.out('');
      iss.body.split('\n').forEach((l) => io.out('  ' + l));
      io.out('');
      io.out(c.dim(`View this issue on GitHub: https://github.com/${key}/issues/${iss.number}`));
      w.emit({ kind: 'gh', what: 'issue-view', number: iss.number });
      return 0;
    }
    if (action === 'create') {
      const title = flags.title || flags.t;
      const body = flags.body || flags.b || '';
      if (!title) { io.err('must provide `--title` and `--body` when not running interactively'); return 1; }
      io.out('');
      io.out(`Creating issue in ${key}`);
      io.out('');
      const iss = w.server.addIssue(key, { title, body, author: w.me.login, assignees: flags.assignee === '@me' ? [w.me.login] : [] });
      io.out(`https://github.com/${key}/issues/${iss.number}`);
      w.emit({ kind: 'gh', what: 'issue-create', number: iss.number });
      return 0;
    }
    if (action === 'develop') {
      const n = Number(String(args[0] || '').replace('#', ''));
      const iss = w.server.issue(key, n);
      if (!iss) { io.err(`GraphQL: Could not resolve to an issue or pull request with the number of ${args[0]}.`); return 1; }
      const name = flags.name || flags.n || w.server.developBranchName(key, n);
      const base = flags.base || srv.defaultBranch;
      if (!(name in srv.branches)) w.server.pushBranch(key, name, srv.branches[base]);
      if (!iss.linkedBranches.includes(name)) iss.linkedBranches.push(name);
      io.out(`github.com/${key}/tree/${name}`);
      w.emit({ kind: 'gh', what: 'issue-develop', number: n, branch: name });
      if (flags.checkout || flags.c) {
        const repo = w.repoAt();
        git(w, ['fetch', 'origin'], quiet);
        if (name in repo.branches) return git(w, ['switch', name], io);
        return git(w, ['switch', name], io);
      }
      return 0;
    }
    if (action === 'comment') {
      const n = Number(String(args[0] || '').replace('#', ''));
      w.server.addComment(key, n, { by: w.me.login, body: flags.body || flags.b || '' });
      io.out(`https://github.com/${key}/issues/${n}#issuecomment-${2100000 + w.log.length}`);
      w.emit({ kind: 'gh', what: 'issue-comment', number: n });
      return 0;
    }
    if (action === 'close' || action === 'reopen') {
      const iss = w.server.issue(key, String(args[0]).replace('#', ''));
      if (!iss) return 1;
      iss.state = action === 'close' ? 'closed' : 'open';
      io.out([c.magenta('✓'), ` ${action === 'close' ? 'Closed' : 'Reopened'} issue ${key}#${iss.number} (${iss.title})`]);
      w.emit({ kind: 'gh', what: `issue-${action}`, number: iss.number });
      return 0;
    }
    io.err(`unknown command "${action}" for "gh issue"`);
    return 1;
  },

  pr(w, action, argv, io) {
    if (!needAuth(w, io)) return 4;
    const { flags, args } = parseArgs(argv, ['title', 't', 'body', 'b', 'reviewer', 'r', 'base', 'B', 'head', 'H', 'R', 'repo', 'author', 'state', 's', 'add-reviewer']);
    const key = repoKey(w, io, flags);
    if (!key) return 1;
    const srv = w.server.repo(key);
    const repo = w.repoAt();
    if (action === 'create') {
      const head = flags.head || flags.H || repo.branch;
      const base = flags.base || flags.B || srv.defaultBranch;
      if (head === base) { io.err(`could not create pull request: head branch "${head}" is the same as base branch "${base}", cannot create a pull request`); return 1; }
      if (!(head in srv.branches)) {
        io.err('aborted: you must first push the current branch to a remote, or use the --head flag');
        w.emit({ kind: 'gh', what: 'pr-create-unpushed' });
        return 1;
      }
      if (repo.branches[head] && repo.branches[head] !== srv.branches[head] && !w.isAncestor(repo.branches[head], srv.branches[head])) {
        io.err([c.yellow('Warning: '), `${w.range(srv.branches[head], repo.branches[head]).length} uncommitted change`].map((x) => (typeof x === 'string' ? x : x.text)).join(''));
      }
      let title = flags.title || flags.t;
      let body = flags.body ?? flags.b;
      if (flags.fill || flags.f) {
        const commits = w.range(srv.branches[base], srv.branches[head]).reverse();
        if (commits.length === 1) { title = title || commits[0].message.split('\n')[0]; body = body ?? commits[0].message.split('\n').slice(2).join('\n'); }
        else { title = title || head.replace(/^\d+-/, '').replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase()); body = body ?? commits.map((cm) => `- ${cm.message.split('\n')[0]}`).join('\n'); }
      }
      if (!title || body === undefined) {
        if (flags.web || flags.w) { w.navigate(`https://github.com/${key}/compare/${base}...${head}?expand=1`); io.out(`Opening github.com/${key}/compare/${base}...${head} in your browser.`); return 0; }
        io.err('must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively');
        w.emit({ kind: 'gh', what: 'pr-create-missing' });
        return 1;
      }
      const reviewers = String(flags.reviewer || flags.r || '').split(',').filter(Boolean);
      const res = w.server.createPull(key, { head, base, title, body, draft: !!(flags.draft || flags.d), reviewers });
      if (res.error === 'exists') { io.err(`a pull request for branch "${head}" into branch "${base}" already exists:`); io.err(`https://github.com/${key}/pull/${res.pr.number}`); return 1; }
      io.out('');
      io.out(`Creating ${flags.draft ? 'draft ' : ''}pull request for ${c.cyan(head).text} into ${c.cyan(base).text} in ${key}`);
      io.out('');
      io.out(`https://github.com/${key}/pull/${res.pr.number}`);
      w.emit({ kind: 'gh', what: 'pr-create', number: res.pr.number });
      return 0;
    }
    if (action === 'list') {
      const st = flags.state || flags.s || 'open';
      let list = srv.pulls.filter((p) => st === 'all' || p.state === st);
      if (flags.author) list = list.filter((p) => p.author === (flags.author === '@me' ? w.me.login : flags.author));
      list = [...list].sort((a, b) => b.number - a.number);
      if (!list.length) { io.out(''); io.out(flags.author ? `no pull requests match your search in ${key}` : `no ${st} pull requests in ${key}`); io.out(''); w.emit({ kind: 'gh', what: 'pr-list' }); return 0; }
      io.out('');
      io.out(`Showing ${list.length} of ${list.length} ${st} pull request${list.length > 1 ? 's' : ''} in ${key}`);
      io.out('');
      table(io, ['ID', 'TITLE', 'BRANCH', 'CREATED AT'], list.map((p) => [c.green('#' + p.number), p.title, c.cyan(p.head), c.dim(ago(w, p.createdAt))]));
      w.emit({ kind: 'gh', what: 'pr-list' });
      return 0;
    }
    if (action === 'status') {
      io.out('');
      io.out(`Relevant pull requests in ${key}`);
      io.out('');
      io.out(c.bold('Current branch'));
      const cur = [...srv.pulls].reverse().find((p) => p.head === repo?.branch);
      if (cur) { io.out(['  ', c.green('#' + cur.number), `  ${cur.title} [${cur.head}]`]); io.out(['    ', c.yellow(reviewWord(w, cur))]); }
      else io.out(`  There is no pull request associated with [${repo?.branch}]`);
      io.out('');
      io.out(c.bold('Created by you'));
      const mine = srv.pulls.filter((p) => p.author === w.me.login && p.state === 'open');
      if (mine.length) mine.forEach((p) => io.out(['  ', c.green('#' + p.number), `  ${p.title} [${p.head}]`]));
      else io.out('  You have no open pull requests');
      io.out('');
      io.out(c.bold('Requesting a code review from you'));
      const asked = srv.pulls.filter((p) => p.state === 'open' && p.reviewers.includes(w.me.login));
      if (asked.length) asked.forEach((p) => io.out(['  ', c.green('#' + p.number), `  ${p.title} [${p.head}]`]));
      else io.out('  You have no pull requests to review');
      io.out('');
      w.emit({ kind: 'gh', what: 'pr-status' });
      return 0;
    }
    const pr = prFor(w, key, args[0], io);
    if (!pr) return 1;
    if (action === 'view') {
      if (flags.web || flags.w) { io.out(`Opening github.com/${key}/pull/${pr.number} in your browser.`); w.navigate(`https://github.com/${key}/pull/${pr.number}`); w.emit({ kind: 'gh', what: 'pr-view', number: pr.number, web: true }); return 0; }
      io.out(c.bold(`${pr.title} ${c.dim('#' + pr.number).text}`));
      const commits = w.server.prCommits(key, pr);
      io.out([stateWord(pr), ` • ${pr.author} wants to merge ${commits.length} commit${commits.length === 1 ? '' : 's'} into ${pr.base} from ${pr.head} • ${ago(w, pr.createdAt)}`]);
      if (pr.reviewers.length) io.out(`Reviewers: ${pr.reviewers.map((r) => `${r} (${(pr.reviews.filter((x) => x.by === r).pop()?.state || 'Requested').replace('_', ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase())})`).join(', ')}`);
      io.out('');
      (pr.body || c.dim('No description provided').text).split('\n').forEach((l) => io.out('  ' + l));
      for (const rv of pr.reviews) { io.out(''); io.out([c.bold(rv.by), ` ${rv.state === 'APPROVED' ? 'approved' : rv.state === 'CHANGES_REQUESTED' ? 'requested changes' : 'reviewed'} • `, rv.body]); }
      io.out('');
      io.out(c.dim(`View this pull request on GitHub: https://github.com/${key}/pull/${pr.number}`));
      w.emit({ kind: 'gh', what: 'pr-view', number: pr.number });
      return 0;
    }
    if (action === 'checkout') {
      git(w, ['fetch', 'origin'], quiet);
      const r = w.repoAt();
      if (pr.head in r.branches) {
        const code = git(w, ['switch', pr.head], io);
        if (code === 0 && r.remoteRefs['origin/' + pr.head] && r.branches[pr.head] !== r.remoteRefs['origin/' + pr.head]) git(w, ['merge', 'origin/' + pr.head], io);
        w.emit({ kind: 'gh', what: 'pr-checkout', number: pr.number });
        return code;
      }
      io.out('From https://github.com/' + key);
      io.out(` * [new branch]      ${pr.head} -> origin/${pr.head}`);
      const code = git(w, ['switch', pr.head], io);
      w.emit({ kind: 'gh', what: 'pr-checkout', number: pr.number });
      return code;
    }
    if (action === 'diff') {
      for (const f of w.server.prFiles(key, pr)) {
        io.out([c.bold(`diff --git a/${f.path} b/${f.path}`)]);
        if (f.before === undefined) io.out([c.bold('new file mode 100644')]);
        io.out([c.bold(f.before === undefined ? '--- /dev/null' : `--- a/${f.path}`)]);
        io.out([c.bold(f.after === undefined ? '+++ /dev/null' : `+++ b/${f.path}`)]);
        for (const h of hunks(f.before ?? '', f.after ?? '')) {
          io.out([c.cyan(`@@ -${h.oldStart},${h.oldLen} +${h.newStart},${h.newLen} @@`)]);
          for (const l of h.lines) io.out(l.op === '+' ? [c.green('+' + l.text)] : l.op === '-' ? [c.red('-' + l.text)] : [' ' + l.text]);
        }
      }
      w.emit({ kind: 'gh', what: 'pr-diff', number: pr.number });
      return 0;
    }
    if (action === 'checks') {
      if (!srv.checks) { io.out(`no checks reported on the '${pr.head}' branch`); w.emit({ kind: 'gh', what: 'pr-checks' }); return 1; }
      io.out('All checks were successful');
      io.out('0 cancelled, 0 failing, 1 successful, 0 skipped, and 0 pending checks');
      io.out('');
      io.out(['   NAME       DESCRIPTION  ELAPSED  URL']);
      io.out([c.green('✓'), '  sql-lint   lint queries 14s      https://github.com/' + key + '/actions/runs/1']);
      w.emit({ kind: 'gh', what: 'pr-checks' });
      return 0;
    }
    if (action === 'review') {
      const state = flags.approve || flags.a ? 'APPROVED' : flags['request-changes'] || flags.r ? 'CHANGES_REQUESTED' : flags.comment || flags.c ? 'COMMENTED' : null;
      if (!state) { io.err('did not understand desired review action: --approve, --request-changes, or --comment required'); return 1; }
      if (pr.author === w.me.login && state !== 'COMMENTED') {
        io.err(`failed to create review: GraphQL: ${state === 'APPROVED' ? 'Can not approve your own pull request' : 'Can not request changes on your own pull request'} (addPullRequestReview)`);
        w.emit({ kind: 'gh', what: 'pr-review-own' });
        return 1;
      }
      if (state !== 'APPROVED' && !(flags.body || flags.b)) { io.err('body cannot be blank for comment review'); return 1; }
      w.server.addReview(key, pr.number, { by: w.me.login, state, body: flags.body || flags.b || '' });
      const word = state === 'APPROVED' ? 'Approved' : state === 'CHANGES_REQUESTED' ? 'Requested changes to' : 'Reviewed';
      io.out([state === 'APPROVED' ? c.green('✓') : c.red('+'), ` ${word} pull request ${key}#${pr.number}`]);
      w.emit({ kind: 'gh', what: 'pr-review', number: pr.number, state });
      return 0;
    }
    if (action === 'edit') {
      if (flags.title || flags.t) pr.title = flags.title || flags.t;
      if ((flags.body ?? flags.b) !== undefined) { pr.body = flags.body ?? flags.b; pr.linkedIssues = w.server.linkedIssues(pr.body); }
      const add = flags['add-reviewer'];
      if (add) for (const r of String(add).split(',')) if (!pr.reviewers.includes(r)) pr.reviewers.push(r);
      io.out(`https://github.com/${key}/pull/${pr.number}`);
      w.emit({ kind: 'server', what: 'pr.edit', key, number: pr.number });
      w.emit({ kind: 'gh', what: 'pr-edit', number: pr.number });
      return 0;
    }
    if (action === 'ready') { w.server.markReady(key, pr.number); io.out([c.green('✓'), ` Pull request ${key}#${pr.number} (${pr.title}) is marked as "ready for review"`]); w.emit({ kind: 'gh', what: 'pr-ready', number: pr.number }); return 0; }
    if (action === 'close') { w.server.closePull(key, pr.number); io.out([c.red('✓'), ` Closed pull request ${key}#${pr.number} (${pr.title})`]); return 0; }
    if (action === 'comment') { w.server.addComment(key, pr.number, { by: w.me.login, body: flags.body || flags.b || '' }); io.out(`https://github.com/${key}/pull/${pr.number}#issuecomment-${2200000 + w.log.length}`); w.emit({ kind: 'gh', what: 'pr-comment' }); return 0; }
    if (action === 'merge') {
      const method = flags.squash || flags.s ? 'squash' : flags.rebase || flags.r ? 'rebase' : flags.merge || flags.m ? 'merge' : null;
      if (!method) { io.err('--merge, --rebase, or --squash required when not running interactively'); return 1; }
      const del = !!(flags['delete-branch'] || flags.d);
      const res = w.server.mergePull(key, pr.number, { method, deleteBranch: false });
      if (res.error) {
        const msg = {
          'changes-requested': `Pull request ${key}#${pr.number} is not mergeable: the base branch policy prohibits the merge.\nA reviewer requested changes. Push new commits and ask for another review.`,
          'approval-required': `X Pull request ${key}#${pr.number} is not mergeable: the base branch policy prohibits the merge.\nAt least 1 approving review is required by reviewers with write access.`,
          conflicts: `X Pull request ${key}#${pr.number} is not mergeable: the merge commit cannot be cleanly created.\nTo have the pull request merged after all the requirements have been met, add the \`--auto\` flag.\nRun the following to resolve the merge conflicts locally:\n  gh pr checkout ${pr.number} && git fetch origin ${pr.base} && git merge origin/${pr.base}`,
          draft: `X Pull request ${key}#${pr.number} is still a draft. Run \`gh pr ready ${pr.number}\` first.`,
          'not-open': `X Pull request ${key}#${pr.number} was already merged or closed`,
        }[res.error] || 'X Pull request is not mergeable';
        msg.split('\n').forEach((l) => io.err(l));
        w.emit({ kind: 'gh', what: 'pr-merge-blocked', reason: res.error });
        return 1;
      }
      const verb = { squash: 'Squashed and merged', rebase: 'Rebased and merged', merge: 'Merged' }[method];
      io.out([c.magenta('✓'), ` ${verb} pull request ${key}#${pr.number} (${pr.title})`]);
      if (del) {
        const r = w.repoAt();
        if (r && pr.head in r.branches) {
          if (r.branch === pr.head) {
            git(w, ['switch', pr.base], quiet);
            git(w, ['pull'], quiet);
          }
          delete r.branches[pr.head];
          delete r.upstream[pr.head];
          io.out([c.red('✓'), ` Deleted local branch ${pr.head} and switched to branch ${r.branch}`]);
        }
        w.server.deleteBranch(key, pr.head);
        pr.headDeleted = true;
        if (r) delete r.remoteRefs['origin/' + pr.head];
        io.out([c.red('✓'), ` Deleted remote branch ${pr.head}`]);
      }
      w.emit({ kind: 'gh', what: 'pr-merge', number: pr.number, method, deleted: del });
      return 0;
    }
    io.err(`unknown command "${action}" for "gh pr"`);
    return 1;
  },
};

function reviewWord(w, pr) {
  const s = w.server.reviewState(pr);
  return s === 'APPROVED' ? '✓ Approved' : s === 'CHANGES_REQUESTED' ? '+ Changes requested' : '- Review required';
}

export { short };
