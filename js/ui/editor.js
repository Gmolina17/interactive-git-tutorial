// Practice editor: one file at a time, save, insert snippet, conflict helpers.
import { h, clear, icon, append } from './dom.js';
import { ui } from './i18n.js';
import { hasConflictMarkers } from '../sim/diff.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SQL_KW = /\b(SELECT|FROM|WHERE|AND|OR|IN|AS|GROUP BY|ORDER BY|SUM|COUNT|DATE_TRUNC|JOIN|ON|LEFT|DESC|ASC|NOT|NULL|IS)\b/g;
const PY_KW = /\b(import|from|def|return|if|else|for|in|with|as|not|None|True|False|open)\b/g;

function highlight(text, path) {
  const lines = text.split('\n');
  let zone = null;
  return lines.map((l) => {
    if (/^<<<<<<< /.test(l)) { zone = 'ours'; return `<span class="cf-mark cf-ours-head">${esc(l)}</span>`; }
    if (/^=======$/.test(l) && zone) { zone = 'theirs'; return `<span class="cf-mark">${esc(l)}</span>`; }
    if (/^>>>>>>> /.test(l)) { zone = null; return `<span class="cf-mark cf-theirs-head">${esc(l)}</span>`; }
    let s = esc(l);
    if (/\.sql$/.test(path)) s = s.replace(/('[^']*')/g, '<span class="tk-str">$1</span>').replace(SQL_KW, '<span class="tk-kw">$1</span>');
    else if (/\.py$/.test(path)) s = s.replace(/("[^"]*")/g, '<span class="tk-str">$1</span>').replace(PY_KW, '<span class="tk-kw">$1</span>').replace(/(#.*)$/, '<span class="tk-com">$1</span>');
    else if (/\.md$/.test(path)) s = s.replace(/^(#+ .*)$/, '<span class="tk-kw">$1</span>');
    return zone ? `<span class="cf-${zone}">${s || ' '}</span>` : s;
  }).join('\n') + '\n';
}

/** Find conflict blocks: [{start, mid, end}] line indexes. */
function conflicts(text) {
  const ls = text.split('\n');
  const out = [];
  let cur = null;
  ls.forEach((l, i) => {
    if (/^<<<<<<< /.test(l)) cur = { start: i };
    else if (cur && /^=======$/.test(l)) cur.mid = i;
    else if (cur && /^>>>>>>> /.test(l)) { cur.end = i; out.push(cur); cur = null; }
  });
  return out;
}

export class Editor {
  constructor({ act, getSnippet }) {
    this.act = act;
    this.getSnippet = getSnippet;
    this.el = h('section.ed', { 'aria-label': 'Practice editor' });
  }
  attach(world, lang) { this.w = world; this.lang = lang; this.path = null; this.render(); }
  setLang(lang) { this.lang = lang; this.render(); }

  open(path) {
    this.path = path;
    this.text = this.w.readFile(path) ?? '';
    this.saved = this.text;
    this.render();
    setTimeout(() => this.ta?.focus({ preventScroll: true }), 30);
  }

  sync() {
    // file changed on disk by a git command (pull, restore...) and no unsaved edits: reload
    if (!this.path) return;
    const disk = this.w.readFile(this.path);
    if (disk === undefined) { this.path = null; this.render(); return; }
    if (this.text === this.saved && disk !== this.saved) { this.text = disk; this.saved = disk; this.render(); }
    else this.renderStatus();
  }

  save() {
    if (!this.path) return;
    this.act('editor.save', { path: this.path, content: this.text });
    this.saved = this.text;
    this.renderStatus();
    this.el.classList.remove('flash');
    void this.el.offsetWidth;
    this.el.classList.add('flash');
  }

  setText(t) {
    this.text = t;
    if (this.ta) { this.ta.value = t; this.paint(); }
    this.renderStatus();
    this.renderLens();
  }

  resolve(k, mode) {
    const ls = this.text.split('\n');
    const c = conflicts(this.text)[k];
    if (!c) return;
    const ours = ls.slice(c.start + 1, c.mid);
    const theirs = ls.slice(c.mid + 1, c.end);
    const pick = mode === 'ours' ? ours : mode === 'theirs' ? theirs : [...ours, ...theirs];
    ls.splice(c.start, c.end - c.start + 1, ...pick);
    this.setText(ls.join('\n'));
  }

  render() {
    const T = ui(this.lang);
    clear(this.el);
    if (!this.w || !this.path) {
      this.ta = null;
      this.el.append(h('div.ed-empty', icon('file', 28), h('p', T.noFile), h('code', 'code queries/monthly_revenue.sql')));
      return;
    }
    const repo = this.w.repoAt(this.path);
    const rel = repo ? this.path.slice(repo.root.length + 1) : this.path.split('/').pop();
    this.statusEl = h('span.ed-status');
    this.lens = h('div.ed-lens');
    this.gutter = h('div.ed-gutter', { 'aria-hidden': 'true' });
    this.pre = h('pre.ed-hl', { 'aria-hidden': 'true' });
    this.ta = h('textarea.ed-ta', {
      spellcheck: false, 'aria-label': rel, wrap: 'off',
      on: {
        input: () => { this.text = this.ta.value; this.paint(); this.renderStatus(); this.renderLens(); },
        scroll: () => { this.pre.scrollTop = this.ta.scrollTop; this.pre.scrollLeft = this.ta.scrollLeft; this.gutter.scrollTop = this.ta.scrollTop; },
        keydown: (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); this.save(); }
          if (e.key === 'Tab') { e.preventDefault(); const s = this.ta.selectionStart; this.ta.setRangeText('  ', s, this.ta.selectionEnd, 'end'); this.ta.dispatchEvent(new Event('input')); }
        },
      },
    });
    this.ta.value = this.text;
    const snippet = this.getSnippet();
    this.lastSnippet = snippet;
    append(this.el, [
      h('div.ed-bar',
        h('div.ed-tab', icon('file', 14), h('span', rel), this.statusEl),
        h('span.ed-fill'),
        snippet ? h('button.ed-btn', { type: 'button', on: { click: () => { this.setText(snippet); this.ta.focus(); } } }, icon('copy', 14), T.insertSnippet) : null,
        h('button.ed-btn.primary', { type: 'button', 'data-act': 'save', on: { click: () => this.save() } }, T.save, h('kbd', navigator.platform?.startsWith('Mac') ? '⌘S' : 'Ctrl+S')),
        h('button.ed-btn.ghost', { type: 'button', title: T.closeFile, 'aria-label': T.closeFile, on: { click: () => { this.path = null; this.render(); } } }, icon('x', 14)),
      ),
      this.lens,
      h('div.ed-body', this.gutter, h('div.ed-stack', this.pre, this.ta)),
    ]);
    this.paint();
    this.renderStatus();
    this.renderLens();
  }

  paint() {
    if (!this.ta) return;
    this.pre.innerHTML = highlight(this.text, this.path);
    const n = this.text.split('\n').length;
    this.gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
  }
  renderStatus() {
    if (!this.statusEl) return;
    const T = ui(this.lang);
    const dirty = this.text !== this.saved;
    this.statusEl.textContent = dirty ? '●' : '';
    this.statusEl.title = dirty ? T.unsaved : T.saved;
    this.el.classList.toggle('dirty', dirty);
  }
  renderLens() {
    if (!this.lens) return;
    const T = ui(this.lang);
    clear(this.lens);
    if (!hasConflictMarkers(this.text)) { this.lens.hidden = true; return; }
    this.lens.hidden = false;
    conflicts(this.text).forEach((c, k) => {
      this.lens.append(h('div.ed-lens-row',
        h('span.ed-lens-label', `${T.conflict} ${k + 1} · ${T.line} ${c.start + 1}`),
        h('button', { type: 'button', on: { click: () => this.resolve(k, 'ours') } }, T.acceptCurrent),
        h('button', { type: 'button', on: { click: () => this.resolve(k, 'theirs') } }, T.acceptIncoming),
        h('button', { type: 'button', on: { click: () => this.resolve(k, 'both') } }, T.acceptBoth),
      ));
    });
  }
}
