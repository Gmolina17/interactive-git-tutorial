// Commit history as index cards filed on drawer rods: one rod per branch.
import { h, clear } from './dom.js';
import { ui } from './i18n.js';
import { short } from '../sim/util.js';
import { activeRepo } from './places.js';

const CARD_W = 128;
const GAP = 14;

export class History {
  constructor() {
    this.el = h('section.history', { 'aria-label': 'History' });
    this.known = new Set();
    this.first = true;
  }
  reset() { this.known = new Set(); this.first = true; }

  render(w, lang) {
    const T = ui(lang);
    const repo = activeRepo(w);
    clear(this.el);
    const head = h('div.history-head', h('h3.sect', T.history));
    this.el.append(head);
    if (!repo || !repo.head) { this.el.append(h('p.places-empty', T.noRepo)); return; }
    const def = (repo.remoteKey() && w.server.repo(repo.remoteKey())?.defaultBranch) || 'main';
    const mainTip = repo.branches[def] ?? repo.remoteRefs['origin/' + def];
    // main lane: first-parent chain of main, last 5
    const mainChain = [];
    for (let x = mainTip; x && mainChain.length < 6; x = w.commits.get(x).parents[0]) mainChain.unshift(x);
    const col = new Map();
    mainChain.forEach((hsh, i) => col.set(hsh, i));
    const lanes = [{ name: def, commits: mainChain.map((x) => ({ hash: x, col: col.get(x) })), start: 0 }];
    const others = Object.keys(repo.branches).filter((b) => b !== def);
    if (!repo.branches[def] && repo.branch && repo.branch !== def && !others.includes(repo.branch)) others.push(repo.branch);
    let maxCol = mainChain.length - 1;
    for (const b of others) {
      const tip = repo.branches[b];
      if (!tip) continue;
      const own = w.range(mainTip, tip).reverse().slice(-5); // oldest first
      const fork = own.length ? own[0].parents.find((p) => col.has(p)) ?? w.mergeBase(mainTip, tip) : null;
      let c = fork && col.has(fork) ? col.get(fork) + 1 : maxCol + 1;
      const entries = own.map((cm) => ({ hash: cm.hash, col: c++ }));
      maxCol = Math.max(maxCol, c - 1);
      lanes.push({ name: b, commits: entries, forkCol: fork && col.has(fork) ? col.get(fork) : null });
    }
    const width = (maxCol + 1) * (CARD_W + GAP) + 24;
    const rods = h('div.rods', { style: { width: width + 'px' } });
    const fresh = [];
    lanes.forEach((lane, li) => {
      const isHead = repo.branch === lane.name;
      const rod = h('div.rod' + (isHead ? '.head' : ''), h('span.rod-label', lane.name, isHead ? h('em', ' HEAD') : null));
      const track = h('div.rod-track');
      if (!lane.commits.length && li > 0) track.append(h('span.rod-empty', T.sameAs(def)));
      if (lane.forkCol != null && lane.commits.length) {
        const from = lane.forkCol * (CARD_W + GAP) + CARD_W / 2;
        const to = lane.commits[0].col * (CARD_W + GAP);
        track.append(h('span.rod-fork', { style: { left: from + 'px', width: Math.max(8, to - from) + 'px' } }));
      }
      for (const e of lane.commits) {
        const cm = w.commits.get(e.hash);
        const isNew = !this.first && !this.known.has(e.hash);
        const tags = [];
        for (const [r, x] of Object.entries(repo.remoteRefs)) if (x === e.hash && !r.endsWith('/HEAD')) tags.push(h('span.tag.origin', r));
        if (repo.head === e.hash) tags.unshift(h('span.tag.headtag', 'HEAD'));
        const card = h('article.icard' + (isNew ? '.new' : '') + (cm.parents.length > 1 ? '.merge' : ''), { style: { left: e.col * (CARD_W + GAP) + 'px' }, title: cm.message },
          h('header.icard-call', short(cm.hash)),
          h('p.icard-msg', cm.message.split('\n')[0]),
          h('footer.icard-foot', h('span.icard-who', cm.author.name.split(' ')[0]), h('span.stamp' + (isNew ? '.thump' : ''), dateStamp(cm.date))),
          tags.length ? h('div.icard-tags', tags) : null,
        );
        if (isNew) fresh.push(card);
        track.append(card);
      }
      rod.append(track);
      rods.append(rod);
    });
    const scroller = h('div.history-scroll', rods);
    this.el.append(scroller);
    for (const lane of lanes) for (const e of lane.commits) this.known.add(e.hash);
    this.first = false;
    requestAnimationFrame(() => { scroller.scrollLeft = scroller.scrollWidth; });
    return fresh.length;
  }
}

function dateStamp(ms) {
  const d = new Date(ms - 5 * 3600000);
  const mons = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${String(d.getUTCDate()).padStart(2, '0')} ${mons[d.getUTCMonth()]} · ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
