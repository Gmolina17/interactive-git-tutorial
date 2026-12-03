// The simulated shell: zsh (macOS), PowerShell (Windows) or bash (Linux).
import { c, tokenize, splitChain, plain } from './util.js';
import { git } from './git.js';
import { gh } from './gh.js';

export const SHELLS = {
  mac: { name: 'zsh', host: 'MacBook-Pro', title: 'Terminal' },
  win: { name: 'PowerShell', host: 'DESKTOP-ACME', title: 'Windows PowerShell' },
  linux: { name: 'bash', host: 'ubuntu', title: 'Terminal' },
};

export function prompt(w) {
  const d = w.display(w.cwd);
  if (w.os === 'win') return [c.bold(`PS ${d}> `)];
  if (w.os === 'mac') {
    const base = w.cwd === w.home ? '~' : w.cwd.split('/').pop();
    return [`ana@MacBook-Pro ${base} % `];
  }
  return [c.green('ana@ubuntu'), ':', c.blue(d), '$ '];
}
export const promptText = (w) => plain(prompt(w));

function notFound(w, cmd, io) {
  if (w.os === 'win') {
    io.err([c.red(`${cmd} : The term '${cmd}' is not recognized as the name of a cmdlet, function, script file, or operable`)]);
    io.err([c.red('program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.')]);
  } else if (w.os === 'mac') io.err(`zsh: command not found: ${cmd}`);
  else io.err(`${cmd}: command not found`);
  return 127;
}
function noSuch(w, cmd, p, io) {
  if (w.os === 'win') io.err([c.red(`${cmd}: Cannot find path '${w.display(w.resolve(p), { tilde: false })}' because it does not exist.`)]);
  else if (w.os === 'mac') io.err(`${cmd}: no such file or directory: ${p}`);
  else io.err(`bash: ${cmd}: ${p}: No such file or directory`);
  return 1;
}

const BUILTINS = {
  cd(w, args, io) {
    const target = w.resolve(args[0] ?? '~');
    if (!w.isDir(target)) {
      if (w.files.has(target)) { io.err(w.os === 'mac' ? `cd: not a directory: ${args[0]}` : `bash: cd: ${args[0]}: Not a directory`); return 1; }
      return noSuch(w, w.os === 'win' ? 'Set-Location' : 'cd', args[0], io);
    }
    w.cwd = target;
    w.emit({ kind: 'shell', what: 'cd', cwd: target });
    return 0;
  },
  pwd(w, args, io) {
    if (w.os === 'win') { io.out(''); io.out('Path'); io.out('----'); io.out(w.display(w.cwd)); io.out(''); }
    else io.out(w.display(w.cwd, { tilde: false }));
    return 0;
  },
  ls(w, args, io, name) {
    const all = args.some((a) => /^-[a-zA-Z]*a/.test(a) || a === '-Force' || a === '-Hidden');
    const long = args.some((a) => /^-[a-zA-Z]*l/.test(a));
    const p = args.find((a) => !a.startsWith('-'));
    const dir = w.resolve(p);
    if (!w.exists(dir)) return noSuch(w, w.os === 'win' ? 'Get-ChildItem' : 'ls', p, io);
    let items = w.isDir(dir) ? w.list(dir) : [{ name: p, type: 'file' }];
    if (w.repos.has(dir)) items.push({ name: '.git', type: 'dir', hidden: true });
    items = w.os === 'win'
      ? items.sort((a, b) => (a.type !== b.type ? (a.type === 'dir' ? -1 : 1) : a.name.toLowerCase().localeCompare(b.name.toLowerCase())))
      : items.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    if (w.os === 'win') {
      const shown = items.filter((i) => all || i.name !== '.git');
      if (!shown.length) return 0;
      io.out('');
      io.out(`    Directory: ${w.display(dir)}`);
      io.out('');
      io.out([c.green('Mode                 LastWriteTime         Length Name')]);
      io.out([c.green('----                 -------------         ------ ----')]);
      for (const i of shown) {
        const size = i.type === 'file' ? String((w.readFile(dir + '/' + i.name) || '').length) : '';
        io.out(`${i.type === 'dir' ? (i.name === '.git' ? 'd--h-' : 'd----') : '-a---'}          12/1/2026   9:00 AM ${size.padStart(14)} ${i.type === 'dir' ? c.blue(i.name).text : i.name}`);
      }
      io.out('');
      return 0;
    }
    const shown = items.filter((i) => all || !i.name.startsWith('.'));
    if (all) shown.unshift({ name: '.', type: 'dir' }, { name: '..', type: 'dir' });
    const fmt = (i) => (i.type === 'dir' ? c.blue(i.name + (w.os === 'mac' && !long ? '' : '')) : i.name);
    if (long) {
      io.out(`total ${shown.length * 8}`);
      for (const i of shown) io.out([`${i.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'}  1 ana  staff  ${String(i.type === 'file' ? (w.readFile(dir + '/' + i.name) || '').length : 96).padStart(5)} Dec  1 09:00 `, fmt(i)]);
      return 0;
    }
    if (shown.length) {
      const line = [];
      shown.forEach((i, k) => { if (k) line.push('    '); line.push(fmt(i)); });
      io.out(line);
    }
    return 0;
  },
  cat(w, args, io) {
    if (!args.length) return 0;
    for (const p of args.filter((a) => !a.startsWith('-'))) {
      const abs = w.resolve(p);
      if (w.isDir(abs)) { io.err(w.os === 'win' ? `Get-Content: Unable to get content because it is a directory: '${w.display(abs)}'.` : `cat: ${p}: Is a directory`); return 1; }
      const t = w.readFile(abs);
      if (t === undefined) return noSuch(w, w.os === 'win' ? 'Get-Content' : 'cat', p, io);
      t.replace(/\n$/, '').split('\n').forEach((l) => io.out(l));
      w.emit({ kind: 'shell', what: 'cat', path: abs });
    }
    return 0;
  },
  echo(w, args, io) { io.out(args.join(' ')); return 0; },
  clear(w, args, io) { io.clear(); return 0; },
  mkdir(w, args, io) {
    for (const p of args.filter((a) => !a.startsWith('-'))) {
      const abs = w.resolve(p);
      if (w.exists(abs) && !args.includes('-p')) { io.err(w.os === 'win' ? `New-Item: An item with the specified name ${w.display(abs)} already exists.` : `mkdir: ${p}: File exists`); return 1; }
      w.mkdirp(abs);
      if (w.os === 'win') { io.out(''); io.out(`    Directory: ${w.display(w.cwd)}`); io.out(''); io.out(`d----          12/1/2026   9:00 AM                ${p}`); }
    }
    return 0;
  },
  touch(w, args, io) {
    if (w.os === 'win') return notFound(w, 'touch', io);
    for (const p of args) { const abs = w.resolve(p); if (!w.files.has(abs)) w.writeFile(abs, ''); }
    w.emit({ kind: 'shell', what: 'touch' });
    return 0;
  },
  'new-item'(w, args, io) {
    const p = args.find((a, i) => !a.startsWith('-') && !/^-ItemType$/i.test(args[i - 1] || ''));
    const isDir = args.some((a) => /^directory$/i.test(a));
    const abs = w.resolve(p);
    if (isDir) w.mkdirp(abs); else w.writeFile(abs, '');
    io.out('');
    io.out(`    Directory: ${w.display(abs.slice(0, abs.lastIndexOf('/')))}`);
    io.out('');
    io.out(`${isDir ? 'd----' : '-a---'}          12/1/2026   9:00 AM              0 ${p.split(/[\\/]/).pop()}`);
    return 0;
  },
  rm(w, args, io) {
    const rec = args.some((a) => /^-[a-zA-Z]*r/i.test(a) || /^-Recurse$/i.test(a));
    for (const p of args.filter((a) => !a.startsWith('-'))) {
      const abs = w.resolve(p);
      if (w.isDir(abs)) { if (!rec) { io.err(w.os === 'win' ? 'Remove-Item: The item has children and the Recurse parameter was not specified.' : `rm: ${p}: is a directory`); return 1; } w.removeTree(abs); continue; }
      if (!w.files.has(abs)) return noSuch(w, w.os === 'win' ? 'Remove-Item' : 'rm', p, io);
      w.removeFile(abs);
    }
    w.emit({ kind: 'shell', what: 'rm' });
    return 0;
  },
  code(w, args, io, name) {
    const p = args.find((a) => !a.startsWith('-'));
    if (!p) { io.err(`${name}: name a file to open, for example: ${name} queries/monthly_revenue.sql`); return 1; }
    const abs = w.resolve(p);
    if (w.isDir(abs)) { io.out(`(Opened the folder in the editor. Pick a file from it, or run: ${name} <file>)`); w.emit({ kind: 'editor', what: 'open-folder', path: abs }); return 0; }
    if (!w.files.has(abs)) w.writeFile(abs, '');
    w.editor.open = abs;
    w.emit({ kind: 'editor', what: 'open', path: abs });
    return 0;
  },
  whoami(w, args, io) { io.out(w.os === 'win' ? 'desktop-acme\\ana' : 'ana'); return 0; },
  history(w, args, io) { (io.history || []).forEach((h, i) => io.out(`${String(i + 1).padStart(5)}  ${h}`)); return 0; },
  exit(w, args, io) { io.out('(This practice terminal stays open. Pick another lesson from the drawer when you are done.)'); return 0; },
  install(w, args, io, name) {
    const what = args.join(' ');
    const wantsGh = /\bgh\b|GitHub\.cli/i.test(what);
    const wantsGit = /\bgit\b|Git\.Git/i.test(what);
    if (!wantsGh && !wantsGit) { io.out(`(The practice machine can only install git and gh.)`); return 1; }
    const tool = wantsGh ? 'gh' : 'git';
    const already = wantsGh ? w.gh.installed : w.gitInstalled;
    if (name === 'brew') {
      if (already) io.out([c.yellow('Warning: '), `${tool} ${wantsGh ? '2.83.1' : '2.52.0'} is already installed and up-to-date.`]);
      else { io.out([c.blue('==> '), c.bold(`Downloading ${tool}`)]); io.out([c.blue('==> '), c.bold(`Pouring ${tool}--${wantsGh ? '2.83.1' : '2.52.0'}.arm64_sequoia.bottle.tar.gz`)]); io.out(`🍺  /opt/homebrew/Cellar/${tool}: installed`); }
    } else if (name === 'winget') {
      if (already) io.out('Found an existing package already installed. Trying to upgrade the installed package...\nNo available upgrade found.');
      else { io.out(`Found ${wantsGh ? 'GitHub CLI [GitHub.cli]' : 'Git [Git.Git]'} Version ${wantsGh ? '2.83.1' : '2.52.0'}`); io.out('Downloading ...'); io.out('  ██████████████████████████████  100%'); io.out('Successfully installed'); }
    } else {
      if (already) io.out(`${tool} is already the newest version.`);
      else { io.out('Reading package lists... Done'); io.out(`Setting up ${tool} ...`); }
    }
    if (wantsGh) w.gh.installed = true; else w.gitInstalled = true;
    w.emit({ kind: 'shell', what: 'install', tool });
    return 0;
  },
  help(w, args, io) {
    io.out('This practice terminal understands:');
    io.out('  git ...        the real Git commands (status, add, commit, push, pull, switch, ...)');
    io.out('  gh ...         the GitHub CLI (issue, pr, repo, auth, ...)');
    io.out(`  cd, ls${w.os === 'win' ? ', dir' : ''}, pwd, ${w.os === 'win' ? 'type' : 'cat'}, mkdir, echo, clear`);
    io.out('  code <file>    open a file in the practice editor');
    return 0;
  },
};

const ALIASES = {
  dir: 'ls', 'get-childitem': 'ls', gci: 'ls', ll: 'ls',
  type: 'cat', 'get-content': 'cat', gc: 'cat', more: 'cat', less: 'cat',
  cls: 'clear', 'set-location': 'cd', sl: 'cd', chdir: 'cd', 'get-location': 'pwd', gl: 'pwd',
  ni: 'new-item', del: 'rm', erase: 'rm', 'remove-item': 'rm', ri: 'rm', rd: 'rm', rmdir: 'rm',
  'write-output': 'echo', 'write-host': 'echo', md: 'mkdir',
  nano: 'code', vim: 'code', vi: 'code', notepad: 'code', 'notepad.exe': 'code', open: 'code', start: 'code', edit: 'code', gedit: 'code', 'code.cmd': 'code', pycharm: 'code', charm: 'code',
  brew: 'install', winget: 'install', apt: 'install', 'apt-get': 'install', dnf: 'install',
};

/** Run one command line. io: {out, err, clear}. Emits a 'cmd' event. Returns exit code. */
export function run(w, line, io) {
  const trimmed = line.trim();
  if (!trimmed) return 0;
  const parts = splitChain(trimmed);
  let code = 0;
  for (let k = 0; k < parts.length; k++) {
    if (k > 0 && parts[k - 1].op === '&&' && code !== 0) break;
    code = runOne(w, parts[k].cmd, io, trimmed);
  }
  return code;
}

function runOne(w, line, io, fullLine) {
  // redirection: echo "x" > file / >> file
  let redirect = null;
  const m = /^(.*?)\s(>>?)\s*([^\s"']+)\s*$/.exec(line);
  if (m && (m[1].split('"').length - 1) % 2 === 0 && (m[1].split("'").length - 1) % 2 === 0) { redirect = { append: m[2] === '>>', path: m[3] }; line = m[1]; }
  const { argv, error } = tokenize(line);
  if (error) {
    if (w.os === 'mac') io.err('zsh: unmatched "');
    else if (w.os === 'linux') io.err('bash: unexpected EOF while looking for matching `"\'');
    else io.err([c.red('The string is missing the terminator: ".')]);
    w.emit({ kind: 'cmd', line: fullLine, argv: [], tool: null, code: 1, error: 'quote' });
    return 1;
  }
  let [cmd0, ...args] = argv;
  if (cmd0 === 'sudo') [cmd0, ...args] = args;
  let name = (cmd0 || '').toLowerCase();
  if (name === 'git.exe') name = 'git';
  let code;
  let captured = null;
  const target = redirect ? { out: (l) => { captured = (captured ?? '') + plain(typeof l === 'string' ? l : l) + '\n'; }, err: io.err, clear: io.clear } : io;
  if (name === 'git') code = git(w, args, target);
  else if (name === 'gh') code = gh(w, args, target);
  else {
    const key = ALIASES[name] || name;
    const fn = BUILTINS[key];
    if (!fn || (key === 'touch' && w.os === 'win')) code = notFound(w, cmd0, io);
    else code = fn(w, args, target, name);
  }
  if (redirect) {
    const abs = w.resolve(redirect.path);
    const prev = redirect.append ? w.readFile(abs) ?? '' : '';
    w.writeFile(abs, prev + (captured ?? ''));
    w.emit({ kind: 'shell', what: 'write', path: abs });
  }
  const sub = name === 'git' || name === 'gh' ? args.find((a) => !a.startsWith('-')) || args[0] : null;
  w.emit({ kind: 'cmd', line: fullLine, segment: line, argv, tool: name === 'git' || name === 'gh' ? name : ALIASES[name] || name, sub, code });
  return code;
}

/** Tab completion candidates for the current input. */
export function complete(w, input) {
  const words = input.split(/\s+/);
  const last = words[words.length - 1];
  const first = words[0];
  let pool = [];
  if (words.length === 1) pool = ['git', 'gh', 'cd', 'ls', 'pwd', 'cat', 'clear', 'code', w.os === 'win' ? 'dir' : 'mkdir'];
  else if (first === 'git' && words.length === 2) pool = ['add', 'branch', 'checkout', 'clone', 'commit', 'config', 'diff', 'fetch', 'log', 'merge', 'pull', 'push', 'reset', 'restore', 'revert', 'stash', 'status', 'switch'];
  else if (first === 'gh' && words.length === 2) pool = ['auth', 'browse', 'issue', 'pr', 'repo'];
  else if (first === 'gh' && words.length === 3) pool = { issue: ['list', 'view', 'create', 'develop', 'comment', 'close'], pr: ['create', 'list', 'status', 'view', 'checkout', 'diff', 'review', 'merge', 'ready', 'checks'], auth: ['login', 'status'], repo: ['clone', 'view'] }[words[1]] || [];
  else {
    const repo = w.repoAt();
    if (first === 'git' && ['switch', 'checkout', 'merge', 'branch', 'push', 'pull', 'rebase'].includes(words[1]) && repo) pool = [...Object.keys(repo.branches), ...Object.keys(repo.remoteRefs), 'origin'];
    // paths
    const slash = Math.max(last.lastIndexOf('/'), last.lastIndexOf('\\'));
    const dirPart = slash >= 0 ? last.slice(0, slash + 1) : '';
    const dirAbs = w.resolve(dirPart || '.');
    if (w.isDir(dirAbs)) pool = pool.concat(w.list(dirAbs).map((i) => dirPart + i.name + (i.type === 'dir' ? '/' : '')));
  }
  const hits = [...new Set(pool)].filter((p) => p.startsWith(last));
  if (!hits.length) return { input, options: [] };
  let common = hits[0];
  for (const h of hits) while (!h.startsWith(common)) common = common.slice(0, -1);
  const done = hits.length === 1 && !hits[0].endsWith('/') ? common + ' ' : common;
  return { input: words.slice(0, -1).concat(done).join(' '), options: hits.length > 1 ? hits : [] };
}
