// App shell: course drawer, lesson card, workbench (terminal + GitHub/editor/IDE), places, history.
import { h, clear, md, icon, $ } from './ui/dom.js';
import { ui } from './ui/i18n.js';
import { Terminal } from './ui/terminal.js';
import { GitHubPanel } from './ui/github.js';
import { Editor } from './ui/editor.js';
import { Ide } from './ui/ide.js';
import { Places } from './ui/places.js';
import { History } from './ui/history.js';
import { cheatsheet } from './ui/cheatsheet.js';
import { renderIntro, introLabel } from './ui/intro.js';
import { LessonRun, t } from './engine/lesson.js';
import { LESSONS, CHAPTERS } from './lessons/index.js';

const STORE = 'gfz.v1';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const CHAPTER_CODE = { basics: 'BAS', setup: 'SET', loop: 'LOOP', conflicts: 'CONF', cli: 'CLI', undo: 'UNDO', editors: 'EDIT' };
const OS_LABEL = { mac: 'macOS', win: 'Windows', linux: 'Linux' };

function detectOS() {
  const p = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  if (/win/.test(p)) return 'win';
  if (/mac|iphone|ipad/.test(p)) return 'mac';
  if (/linux|x11|cros|android/.test(p)) return 'linux';
  return 'mac';
}
function load() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
const saved = load();
const firstVisit = !Object.keys(saved).length;
const state = {
  lang: saved.lang || ((navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en'),
  os: saved.os || detectOS(),
  done: new Set(saved.done || []),
  pos: saved.pos || {},
  current: saved.current || LESSONS[0].id,
  view: 'lesson',
  tab: 'terminal-only',
  showHint: false,
  lastExplain: null,
  confirmReset: false,
};
function persist() {
  try { localStorage.setItem(STORE, JSON.stringify({ lang: state.lang, os: state.os, done: [...state.done], pos: state.pos, current: state.current })); } catch { /* private mode */ }
}

// ------------------------------------------------------------------ components
const T = () => ui(state.lang);
let run = null;
let restoring = false;

const terminal = new Terminal({ onRun: (cmd, io) => run.exec(cmd, io) });
const github = new GitHubPanel({ act: (n, a) => run.act(n, a) });
const editor = new Editor({ act: (n, a) => run.act(n, a), getSnippet: () => run?.step?.snippet || null });
const ide = new Ide({ act: (n, a) => run.act(n, a), onOpenFile: (p) => { run.act('editor.open', { path: p }); openEditor(p); } });
const places = new Places();
const history = new History();

// ------------------------------------------------------------------ layout
const app = $('#app');
const rail = h('aside.rail', { 'aria-label': 'Course' });
const cardCol = h('div.card-col');
const lessonEl = h('article.lesson', { 'aria-live': 'polite' });
const work = h('main.work', { id: 'work' });
const termWrap = h('div.term-wrap', terminal.el);
const tabsEl = h('div.tabs', { role: 'tablist' });
const panelBody = h('div.panel-body', github.el, editor.el, ide.el);
const panel = h('section.panel', tabsEl, panelBody);
const sheetEl = h('section.sheet', { hidden: true });
const introEl = h('section.intro', { hidden: true, 'aria-labelledby': 'intro-title' });
const scrim = h('div.scrim', { on: { click: () => app.classList.remove('rail-open') } });
cardCol.append(lessonEl, history.el);
work.append(termWrap, panel);
app.append(rail, cardCol, work, places.el, sheetEl, introEl, scrim);

// ------------------------------------------------------------------ rail
function renderRail() {
  const L = T();
  clear(rail);
  const total = LESSONS.length;
  const filed = LESSONS.filter((l) => state.done.has(l.id)).length;
  rail.append(
    h('div.brand',
      h('span.brand-mark', icon('branch', 18)),
      h('div', h('div.brand-name', L.brand), h('span.brand-sub', L.brandSub))),
    h('div.progress',
      h('div.progress-text', h('span', L.course), h('span', h('strong', `${filed}/${total}`), ' ', L.filed)),
      h('div.progress-bar', h('i', { style: { width: `${(filed / total) * 100}%` } }))),
  );
  const drawer = h('nav.drawer', { 'aria-label': L.menu });
  for (const ch of CHAPTERS) {
    const ls = LESSONS.filter((l) => l.chapter === ch.id);
    if (!ls.length) continue;
    drawer.append(h('div.chapter',
      h('div.chapter-tab', t(ch.title, ctx())),
      h('div.chapter-cards', ls.map((l) => {
        const n = LESSONS.indexOf(l) + 1;
        const cur = state.view === 'lesson' && l.id === state.current;
        return h('a.lcard' + (cur ? '.current' : '') + (state.done.has(l.id) ? '.done' : ''), {
          href: `#/lesson/${l.id}`, 'aria-current': cur ? 'page' : null,
          on: { click: () => app.classList.remove('rail-open') },
        },
          h('span.lcard-call', { 'data-stamp': L.stampDone }, callNumber(l, n)),
          h('span.lcard-min', `${l.minutes} ${L.minutes}`),
          h('span.lcard-title', t(l.title, ctx())));
      })),
    ));
  }
  const closeRail = () => app.classList.remove('rail-open');
  rail.append(drawer, h('div.rail-foot',
    h('a.rail-link' + (state.view === 'intro' ? '.on' : ''), { href: '#/intro', 'aria-current': state.view === 'intro' ? 'page' : null, on: { click: closeRail } }, icon('book', 14), introLabel(state.lang)),
    h('a.rail-link' + (state.view === 'sheet' ? '.on' : ''), { href: '#/cheatsheet', 'aria-current': state.view === 'sheet' ? 'page' : null, on: { click: closeRail } }, icon('sheet', 14), L.cheatsheet)));
  const cur = drawer.querySelector('.current');
  if (cur) requestAnimationFrame(() => cur.scrollIntoView({ block: 'nearest' }));
}
const callNumber = (l, n) => `${String(n).padStart(3, '0')} ${CHAPTER_CODE[l.chapter] || ''}`;
const ctx = () => ({ os: state.os, lang: state.lang });
const seg = (opts, val, set, label) => h('div.seg', { role: 'group', 'aria-label': label },
  opts.map(([k, txt]) => h('button', { type: 'button', 'aria-pressed': String(k === val), on: { click: () => set(k) } }, txt)));

// ------------------------------------------------------------------ lesson card
function renderLesson({ animateStep = false, stamp = false } = {}) {
  const L = T();
  const lesson = run.lesson;
  const n = LESSONS.indexOf(lesson) + 1;
  const steps = lesson.steps;
  const idx = run.index;
  clear(lessonEl);


  const head = h('header.lesson-head',
    h('div.lesson-meta',
      h('button.btn.ghost.menu-btn', { type: 'button', 'aria-label': L.menu, on: { click: () => app.classList.add('rail-open') } }, icon('menu', 16), L.menu),
      h('span.call', `${callNumber(lesson, n)} · ${lesson.minutes} ${L.minutes}`),
      h('div.controls',
        seg([['mac', 'macOS'], ['win', 'Windows'], ['linux', 'Linux']], state.os, setOS, L.os),
        seg([['en', 'EN'], ['es', 'ES']], state.lang, setLang, L.lang)),
    ),
    h('h1.lesson-title', t(lesson.title, ctx())),
    h('p.lesson-summary', t(lesson.summary, ctx())),
    h('div.lesson-rule'),
    h('div.notches', { 'aria-hidden': 'true' },
      steps.map((_, i) => h('span.notch' + (i < idx ? '.done' : i === idx && !run.done ? '.now' : ''))),
      h('span.notches-text', run.done ? L.done : `${L.step} ${idx + 1} ${L.of} ${steps.length}`)),
  );

  const body = h('div.lesson-body');
  let foot = null;
  if (idx > 0) {
    body.append(h('ol.steps-done', steps.slice(0, idx).map((s, i) => h('li', h('span.tick', icon('check', 14)), h('span', `${i + 1}. ${t(s.title, ctx())}`)))));
  }
  if (state.lastExplain) {
    body.append(h('div.note.explain', h('div.note-label', icon('book', 14), L.whatHappened), h('div', { html: md(state.lastExplain) })));
  }
  if (!run.done) {
    const step = run.step;
    const cmd = step.command ? t(step.command, ctx()) : null;
    const where = step.panel || (cmd ? 'terminal' : null);
    const stepEl = h('section.step' + (animateStep ? '.enter' : ''),
      h('h2.step-title', h('span.step-num', `${String(idx + 1).padStart(2, '0')}`), t(step.title, ctx())),
      h('div.prose', { html: md(t(step.body, ctx())) }),
      cmd ? h('div.type-this',
        h('span.type-this-label', L.typeThis),
        h('code', h('span', cmd.split(/(?<=\/)/).map((part, i) => i ? [h('wbr'), part] : part))),
        h('button', { type: 'button', title: L.insert, on: { click: () => { selectTab('terminal-only'); terminal.suggest(cmd); } } }, icon('terminal', 14), L.insert)) : null,
      step.snippet ? snippetBlock(t(step.snippet, ctx()), L) : null,
      run.feedback ? h('div.note.wrong', { role: 'status' }, h('div', { html: md(t(run.feedback, ctx())) })) : null,
      state.showHint ? h('div.note.hint', h('div.note-label', icon('bulb', 14), L.hint), h('div', { html: md(t(step.hint, ctx())) })) : null,
    );
    body.append(stepEl);
    foot = h('footer.lesson-foot',
      h('div.waiting', h('i'), h('span', waitingText(where))),
      h('div.step-actions',
        h('button.btn', { type: 'button', 'aria-expanded': String(state.showHint), on: { click: () => { state.showHint = !state.showHint; renderLesson(); } } }, icon('bulb', 14), L.hint),
        h('button.btn', { type: 'button', on: { click: showMe } }, icon('play', 14), L.showMe),
        h('button.btn.ghost.push-end', { type: 'button', on: { click: resetLesson } }, icon('reset', 14), state.confirmReset ? L.resetConfirm : L.reset),
      ),
    );
  } else {
    const nextL = LESSONS[LESSONS.indexOf(lesson) + 1];
    body.append(h('section.outro',
      h('div.filed-stamp' + (stamp ? '.thump' : ''), { 'aria-hidden': 'true' }, h('b', L.stampDone), h('span', stampDate())),
      h('h3', L.done),
      h('div.prose', { html: md(t(lesson.outro, ctx())) }),
      nextL
        ? h('a.next-card', { href: `#/lesson/${nextL.id}` },
          h('div.grow', h('small', L.nextUp), h('strong', t(nextL.title, ctx()))),
          h('span.btn.primary', L.next, icon('caret', 14)))
        : h('div.next-card', h('div.grow', h('strong', L.allDone)), h('a.btn', { href: '#/cheatsheet' }, icon('sheet', 14), L.cheatsheet)),
      h('div.step-actions', h('button.btn.ghost', { type: 'button', on: { click: resetLesson } }, icon('reset', 14), state.confirmReset ? L.resetConfirm : L.reset)),
    ));
  }
  lessonEl.append(head, body);
  if (foot) lessonEl.append(foot);
  if (animateStep || stamp) requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
}

function snippetBlock(text, L) {
  const pre = h('pre', h('code', text));
  const label = h('span', L.copy);
  const done = () => { label.textContent = L.copied; setTimeout(() => { label.textContent = L.copy; }, 1600); };
  const selectIt = () => { const r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); };
  const copy = () => {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, selectIt);
    else selectIt();
  };
  return h('div.snippet',
    h('div.snippet-bar', h('span.type-this-label', L.pasteThis), h('button', { type: 'button', on: { click: copy } }, icon('copy', 14), label)),
    pre);
}
function waitingText(where) {
  const es = state.lang === 'es';
  const place = { terminal: es ? 'en la terminal' : 'in the terminal', github: es ? 'en GitHub' : 'on GitHub', editor: es ? 'en el editor' : 'in the editor', ide: es ? 'en el editor de código' : 'in the code editor' }[where] || (es ? 'en la terminal' : 'in the terminal');
  return es ? `Esperando tu acción ${place}…` : `Waiting for you ${place}…`;
}
function stampDate() {
  const d = new Date();
  const m = state.lang === 'es' ? ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'] : ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${String(d.getDate()).padStart(2, '0')} ${m[d.getMonth()]} ${d.getFullYear()}`;
}

// ------------------------------------------------------------------ actions
async function showMe() {
  const step = run.step;
  if (!step) return;
  const items = step.solution || [];
  const startIndex = run.index;
  for (const item of items) {
    if (run.index !== startIndex) break;
    if (typeof item === 'string') {
      selectTab('terminal-only');
      terminal.suggest(item);
      await wait(reduced() ? 0 : 450);
      await terminal.run(item);
      terminal.input.value = '';
    } else if (item.edit) {
      const repo = run.w.repoAt();
      const abs = item.edit.abs || (repo ? repo.root : run.w.cwd) + '/' + item.edit.path;
      openEditor(abs);
      await wait(reduced() ? 0 : 250);
      run.apply(item);
      editor.sync();
    } else {
      run.apply(item);
    }
    await wait(reduced() ? 0 : 300);
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function resetLesson() {
  if (!state.confirmReset) {
    state.confirmReset = true;
    renderLesson();
    clearTimeout(resetLesson.timer);
    resetLesson.timer = setTimeout(() => { state.confirmReset = false; if (state.view === 'lesson') renderLesson(); }, 3500);
    return;
  }
  state.confirmReset = false;
  state.pos[run.lesson.id] = 0;
  persist();
  startLesson(run.lesson.id, { fresh: true });
}

function setOS(os) {
  state.os = os;
  persist();
  if (state.view === 'intro') renderIntroView();
  if (!run) return;
  run.ctx.os = os;
  run.w.os = os;
  terminal.setOS(os);
  clear(terminal.out);
  greet();
  renderAll();
}
function setLang(lang) {
  state.lang = lang;
  document.documentElement.lang = lang;
  persist();
  if (state.view === 'intro') { renderIntroView(); renderRail(); }
  if (!run) return;
  run.setLang(lang);
  editor.setLang(lang);
  github.setLang(lang);
  renderRail();
  renderLesson();
  renderTabs();
  renderWorld();
}

// ------------------------------------------------------------------ panels
function availableTabs() {
  const L = T();
  const tabs = [['github', L.github, 'globe'], ['editor', L.editor, 'file']];
  if (run.lesson.ide) tabs.push(['ide', run.lesson.ide === 'pycharm' ? 'PyCharm' : 'VS Code', 'code']);
  return tabs;
}
function selectTab(id) {
  if (id === 'terminal-only') { terminal.focus(); return; }
  state.tab = id;
  dots.delete(id);
  renderTabs();
}
const dots = new Set();
function renderTabs() {
  const tabs = availableTabs();
  if (!tabs.some(([k]) => k === state.tab)) state.tab = tabs[0][0];
  clear(tabsEl);
  for (const [k, label, ic] of tabs) {
    tabsEl.append(h('button.tab', { type: 'button', role: 'tab', 'aria-selected': String(state.tab === k), 'aria-controls': 'panel-' + k, on: { click: () => selectTab(k) } }, icon(ic, 14), label, dots.has(k) ? h('span.dot', { 'aria-label': 'updated' }) : null));
  }
  github.el.hidden = state.tab !== 'github';
  editor.el.hidden = state.tab !== 'editor';
  ide.el.hidden = state.tab !== 'ide';
  github.el.id = 'panel-github'; editor.el.id = 'panel-editor'; ide.el.id = 'panel-ide';
  const step = run.done ? null : run.step;
  work.classList.toggle('focus-panel', !!step && (step.panel === 'github' || step.panel === 'ide' || step.panel === 'editor'));
}
function openEditor(abs) {
  editor.open(abs);
  selectTab('editor');
}

// ------------------------------------------------------------------ world rendering
let pending = false;
let lastServerSig = '';
let lastPlaces = null;
function scheduleWorld() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; renderWorld(); });
}
function renderWorld() {
  if (!run) return;
  const w = run.w;
  const before = snapshotPlaces();
  places.render(w, state.lang);
  history.render(w, state.lang);
  github.render();
  editor.sync();
  if (run.lesson.ide) ide.render();
  terminal.renderPrompt();
  const sig = serverSig(w);
  if (lastServerSig && sig !== lastServerSig && state.tab !== 'github') { dots.add('github'); renderTabs(); }
  lastServerSig = sig;
  const after = snapshotPlaces();
  if (!restoring && lastPlaces) fly(lastPlaces, after);
  lastPlaces = after;
  void before;
}
function serverSig(w) {
  const s = w.server.repo('acme/sales-reports');
  if (!s) return '';
  return JSON.stringify([s.branches, s.pulls.map((p) => [p.state, p.reviews.length, p.comments.length, p.draft]), s.issues.map((i) => [i.state, i.linkedBranches.length])]);
}

// chips fly between drawers when work moves
function snapshotPlaces() {
  const get = (id) => [...places.el.querySelectorAll(`[data-place="${id}"] .chip:not(.more)`)].map((c) => c.textContent);
  const code = (id) => places.el.querySelector(`[data-place="${id}"] code`)?.textContent || null;
  return { working: get('working'), staging: get('staging'), local: code('local'), remote: code('remote') };
}
function fly(a, b) {
  if (reduced()) return;
  const moved = [];
  for (const f of b.staging) if (!a.staging.includes(f) && a.working.includes(f)) moved.push(['working', 'staging', f]);
  if (b.local && b.local !== a.local && a.staging.length && !b.staging.length) moved.push(['staging', 'local', b.local]);
  if (b.remote && b.remote !== a.remote && b.remote === b.local) moved.push(['local', 'remote', b.remote]);
  moved.slice(0, 4).forEach(([from, to, label], i) => {
    const s = places.el.querySelector(`[data-place="${from}"] .drawer-body`)?.getBoundingClientRect();
    const e = places.el.querySelector(`[data-place="${to}"] .drawer-body`)?.getBoundingClientRect();
    if (!s || !e) return;
    const el = h('span.flyer', label);
    el.style.left = `${s.left + 6}px`;
    el.style.top = `${s.top + 2}px`;
    document.body.append(el);
    const dx = e.left - s.left;
    const dy = e.top - s.top;
    el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 0 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 34}px) rotate(-4deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) rotate(0)`, opacity: 0.2 },
    ], { duration: 720, delay: i * 90, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'both' }).finished.then(() => el.remove());
  });
}

// ------------------------------------------------------------------ lesson lifecycle
function startLesson(id, { fresh = false } = {}) {
  const lesson = LESSONS.find((l) => l.id === id) || LESSONS[0];
  state.current = lesson.id;
  state.view = 'lesson';
  state.showHint = false;
  state.lastExplain = null;
  state.confirmReset = false;
  persist();
  if (run) run.unsubWorld?.();
  run = new LessonRun(lesson, { os: state.os, lang: state.lang });
  history.reset();
  places.reset();
  lastPlaces = null;
  lastServerSig = '';
  dots.clear();
  run.on(onRunEvent);
  attachWorld();
  // restore position by replaying completed steps' solutions
  const target = fresh ? 0 : state.pos[lesson.id] || 0;
  if (target > 0) {
    restoring = true;
    try {
      for (let i = 0; i < target && !run.done && run.index === i; i++) for (const item of lesson.steps[i].solution || []) run.apply(item);
    } catch (e) { console.warn('restore failed', e); }
    restoring = false;
    if (run.index !== Math.min(target, lesson.steps.length)) run.reset();
    else terminal.print([{ cls: 'dim', text: state.lang === 'es' ? `(Retomamos donde lo dejaste: paso ${run.index + 1})` : `(Picking up where you left off: step ${run.index + 1})` }]);
  }
  showView();
  const first = run.done ? null : run.step;
  if (first?.url) run.w.navigate(first.url);
  state.tab = first?.panel && first.panel !== 'terminal' ? first.panel : run.lesson.ide ? 'ide' : 'github';
  renderAll();
  terminal.focus();
}
function attachWorld() {
  run.unsubWorld?.();
  const w = run.w;
  w.os = state.os;
  terminal.attach(w);
  greet();
  github.attach(w, state.lang);
  editor.attach(w, state.lang);
  ide.attach(w, run.lesson.ide);
  run.unsubWorld = w.on((ev) => {
    if (ev.kind === 'editor' && ev.what === 'open') openEditor(ev.path);
    scheduleWorld();
  });
}
function greet() {
  const os = state.os;
  if (os === 'mac') terminal.print([{ cls: 'dim', text: 'Last login: Tue Dec  1 09:14:02 on ttys001' }]);
  else if (os === 'win') { terminal.print('PowerShell 7.5.4'); terminal.print(''); }
}
function onRunEvent(e) {
  if (e.type === 'reset') { history.reset(); places.reset(); lastPlaces = null; attachWorld(); renderAll(); return; }
  if (restoring) return;
  if (e.type === 'step') {
    const done = run.lesson.steps[e.completed];
    state.lastExplain = done.explain ? t(done.explain, ctx()) : null;
    state.showHint = false;
    state.pos[run.lesson.id] = run.index;
    let stamp = false;
    if (e.done) {
      stamp = !state.done.has(run.lesson.id);
      state.done.add(run.lesson.id);
      state.pos[run.lesson.id] = 0;
      renderRail();
    }
    persist();
    const next = run.done ? null : run.step;
    if (next?.url) run.w.navigate(next.url);
    if (next?.panel && next.panel !== 'terminal') { state.tab = next.panel; dots.delete(next.panel); }
    renderTabs();
    if (editor.path && editor.lastSnippet !== (next?.snippet || null)) editor.render();
    renderLesson({ animateStep: !e.done, stamp });
  } else if (e.type === 'feedback') {
    renderLesson();
  }
}
function renderAll() {
  renderRail();
  if (state.view === 'lesson') renderLesson();
  renderTabs();
  renderWorld();
}

// ------------------------------------------------------------------ cheat sheet view
function showView() {
  const sheet = state.view === 'sheet';
  const intro = state.view === 'intro';
  sheetEl.hidden = !sheet;
  introEl.hidden = !intro;
  cardCol.hidden = sheet || intro;
  work.hidden = sheet || intro;
  places.el.hidden = sheet || intro;
  if (sheet) renderSheet();
  if (intro) renderIntroView(true);
}
function renderIntroView(animate = false) {
  clear(introEl);
  const started = state.done.size > 0 || Object.values(state.pos).some((n) => n > 0);
  const cur = LESSONS.find((l) => l.id === state.current);
  renderIntro(introEl, {
    lang: state.lang, os: state.os, osLabels: OS_LABEL, seg, animate,
    resume: started && cur ? { href: `#/lesson/${cur.id}`, title: t(cur.title, ctx()) } : null,
    firstHref: `#/lesson/${LESSONS[0].id}`,
    onOS: setOS, onLang: setLang,
    onMenu: () => app.classList.add('rail-open'), menuLabel: T().menu,
  });
}
function renderSheet() {
  const L = T();
  clear(sheetEl);
  sheetEl.append(
    h('button.btn.ghost.menu-btn', { type: 'button', on: { click: () => app.classList.add('rail-open') } }, icon('menu', 16), L.menu),
    h('h1', L.cheatsheet), h('p', L.cheatsheetSub),
    h('div.sheet-grid', cheatsheet(state.lang, state.os).map((sec) => h('section.sheet-sec', h('h2', sec.title), sec.rows.map(([c, d]) => h('div.sheet-row', h('code', c), h('span', d)))))),
  );
}

// ------------------------------------------------------------------ routing
function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [kind, id] = hash.split('/');
  if (kind === 'cheatsheet' || kind === 'intro') {
    state.view = kind === 'intro' ? 'intro' : 'sheet';
    showView();
    renderRail();
    (kind === 'intro' ? introEl : sheetEl).scrollTop = 0;
    return;
  }
  const want = kind === 'lesson' && LESSONS.some((l) => l.id === id) ? id : state.current;
  if (!run || run.lesson.id !== want || state.view !== 'lesson') {
    if (run && run.lesson.id === want) { state.view = 'lesson'; showView(); renderAll(); return; }
    startLesson(want);
  }
}
window.addEventListener('hashchange', route);
document.documentElement.lang = state.lang;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') app.classList.remove('rail-open'); });
if (!location.hash && firstVisit) window.history.replaceState(null, '', '#/intro');
route();
if (!location.hash) window.history.replaceState(null, '', `#/lesson/${state.current}`);
