// OS-themed terminal: macOS Terminal (zsh), Windows Terminal (PowerShell), GNOME Terminal (bash).
import { h, clear } from './dom.js';
import { prompt, complete, SHELLS } from '../sim/shell.js';
import { parts } from '../sim/util.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Terminal {
  constructor({ onRun }) {
    this.onRun = onRun;
    this.history = [];
    this.hIndex = -1;
    this.busy = false;
    this.queue = Promise.resolve();
    this.el = h('section.term', { 'aria-label': 'Terminal' });
    this.chrome = h('div.term-chrome');
    this.screen = h('div.term-screen', { role: 'log', 'aria-live': 'polite', on: { mousedown: (e) => { if (!window.getSelection().toString()) setTimeout(() => this.input.focus()); } } });
    this.out = h('div.term-out');
    this.promptEl = h('span.term-prompt');
    this.input = h('input.term-input', {
      type: 'text', spellcheck: false, autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'Command',
      on: { keydown: (e) => this.key(e), input: () => this.sizeInput() },
    });
    this.ghost = h('span.term-ghost');
    this.line = h('div.term-line', this.promptEl, h('span.term-field', this.input, this.ghost));
    this.screen.append(this.out, this.line);
    this.el.append(this.chrome, this.screen);
  }

  attach(world) {
    this.w = world;
    this.setOS(world.os);
    clear(this.out);
    this.renderPrompt();
  }

  setOS(os) {
    this.el.dataset.os = os;
    if (this.w) this.w.os = os;
    clear(this.chrome);
    const s = SHELLS[os];
    if (os === 'mac') {
      this.chrome.append(
        h('div.mac-lights', h('i.l-close'), h('i.l-min'), h('i.l-max')),
        h('div.term-title', `sales-reports — -${s.name} — 92×28`),
      );
    } else if (os === 'win') {
      this.chrome.append(
        h('div.win-tabs', h('div.win-tab', h('span.win-ps', 'PS'), h('span', s.title), h('span.win-tab-x', '×')), h('div.win-plus', '+'), h('div.win-plus', '⌄')),
        h('div.win-ctrls', h('i', '—'), h('i', '▢'), h('i', '✕')),
      );
    } else {
      this.chrome.append(
        h('div.gn-left', h('i.gn-btn', '+')),
        h('div.term-title', 'ana@ubuntu: ~/projects'),
        h('div.gn-right', h('i.gn-btn', '☰'), h('i.gn-x', '×')),
      );
    }
    this.renderPrompt();
  }

  renderPrompt() {
    if (!this.w) return;
    clear(this.promptEl);
    for (const p of prompt(this.w)) this.promptEl.append(span(p));
    if (this.w.os === 'linux') {
      const t = this.chrome.querySelector('.term-title');
      if (t) t.textContent = `ana@ubuntu: ${this.w.display(this.w.cwd)}`;
    }
  }

  sizeInput() { this.ghost.textContent = ''; }

  focus() { this.input.focus({ preventScroll: true }); }

  /** Put a command into the input without running it. */
  suggest(cmd) {
    this.input.value = cmd;
    this.focus();
    this.input.setSelectionRange(cmd.length, cmd.length);
    this.el.classList.remove('nudge');
    void this.el.offsetWidth;
    this.el.classList.add('nudge');
  }

  print(line, cls = '') {
    const row = h('div.term-row' + (cls ? '.' + cls : ''));
    for (const p of parts(line)) row.append(span(p));
    if (!row.textContent) row.append(' ');
    this.out.append(row);
    return row;
  }

  async key(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const cmd = this.input.value;
      this.input.value = '';
      this.run(cmd);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.history.length) return;
      this.hIndex = this.hIndex < 0 ? this.history.length - 1 : Math.max(0, this.hIndex - 1);
      this.input.value = this.history[this.hIndex];
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.hIndex < 0) return;
      this.hIndex++;
      if (this.hIndex >= this.history.length) { this.hIndex = -1; this.input.value = ''; } else this.input.value = this.history[this.hIndex];
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (!this.w) return;
      const r = complete(this.w, this.input.value);
      this.input.value = r.input;
      if (r.options.length) { this.echo(this.input.value); this.print(r.options.join('   '), 'dim'); this.scroll(); }
    } else if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) {
      e.preventDefault();
      clear(this.out);
    } else if ((e.key === 'c' || e.key === 'C') && e.ctrlKey && !window.getSelection().toString()) {
      e.preventDefault();
      this.echo(this.input.value + '^C');
      this.input.value = '';
      this.scroll();
    }
  }

  echo(cmd) {
    const row = h('div.term-row.cmd');
    for (const p of prompt(this.w)) row.append(span(p));
    row.append(h('span.typed', cmd));
    this.out.append(row);
  }

  run(cmd) {
    this.queue = this.queue.then(() => this._run(cmd));
    return this.queue;
  }

  async _run(cmd) {
    this.echo(cmd);
    if (cmd.trim()) { this.history.push(cmd); this.hIndex = -1; }
    const lines = [];
    let cleared = false;
    const io = {
      out: (l) => lines.push({ l, err: false }),
      err: (l) => lines.push({ l, err: true }),
      clear: () => { cleared = true; lines.length = 0; },
      history: this.history,
    };
    this.line.classList.add('running');
    this.onRun(cmd, io);
    if (cleared) clear(this.out);
    await this.reveal(lines);
    this.line.classList.remove('running');
    this.renderPrompt();
    this.scroll();
    this.focus();
  }

  /** Reveal output line by line so long outputs (clone, push) read as progress. */
  async reveal(lines) {
    const fast = reduced() || lines.length < 4;
    const delay = fast ? 0 : Math.max(6, Math.min(28, 600 / lines.length));
    for (const { l, err } of lines) {
      const row = this.print(l, err ? 'err' : '');
      if (!fast) { row.classList.add('in'); this.scroll(); await new Promise((r) => setTimeout(r, delay)); }
    }
  }

  scroll() { this.screen.scrollTop = this.screen.scrollHeight; }
}

function span(p) {
  if (typeof p === 'string') return document.createTextNode(p);
  return h('span.c-' + p.cls, p.text);
}
