// "How this course works": a guide card with a map of the workspace, how a step works, and setup.
import { h, icon, inline } from './dom.js';
import { ui } from './i18n.js';

const COPY = {
  en: {
    title: 'How this course works',
    lead: 'You learn Git by doing it. Each lesson hands you one small task at a time. You do it in a practice terminal, a practice GitHub or a practice editor, and the course checks your work as you go.',
    mapTitle: 'Your workspace',
    mapLabel: 'Map of the course screen',
    areas: [
      ['rail', 'Lessons', 'The course map: 17 lessons in seven chapters. Finished ones get a stamp. On a small screen, open it with the **Lessons** button.'],
      ['card', 'Lesson card', 'Your current step: what to do and why. After each step, the explanation of what happened appears here.'],
      ['term', 'Terminal', 'Where you type commands. Click it, type, and press {enter}.'],
      ['panel', 'GitHub and editors', 'A practice GitHub and a file editor. Some lessons add VS Code or PyCharm. A dot on a tab means something changed there.'],
      ['hist', 'History', 'Your commits, filed as cards on each branch.'],
      ['places', 'Where your work is', 'The four places a file passes through: your folder, the staging area, your local repository and GitHub. When a box changes it lights up and stays outlined, and the note under its title says what just moved, until the next change.'],
    ],
    stepTitle: 'Doing a step',
    stepLines: [
      'Type the command yourself and press {enter}. Typing it is what makes it stick.',
      'Or click **Put it in the terminal**: it writes the command for you, and you press {enter}.',
      'Some steps ask for a click instead, on GitHub or in an editor. The line at the bottom of the card says where the course is waiting for you.',
      'Typed something else? Nothing breaks. The card tells you what happened and how to get back on track.',
    ],
    controls: [
      ['bulb', 'Hint', 'A nudge, without the answer.'],
      ['play', 'Show me', 'Does the step for you, so you can watch.'],
      ['reset', 'Start over', 'Takes the lesson back to its first step.'],
    ],
    setupTitle: 'Before you start',
    os: 'Your system',
    osNote: 'The terminal looks and behaves like the one on your computer.',
    lang: 'Language',
    facts: [
      'Nothing here is real: no account, no network, no files on your computer. Make all the mistakes you like.',
      'Your progress is saved in this browser.',
    ],
    start: 'Start the first lesson',
    resume: (title) => `Continue: ${title}`,
    sheet: 'Cheat sheet',
    enter: { mac: 'Return', win: 'Enter', linux: 'Enter' },
  },
  es: {
    title: 'Cómo funciona este curso',
    lead: 'Aprendes Git haciéndolo. Cada lección te da una tarea pequeña a la vez. La haces en una terminal de práctica, un GitHub de práctica o un editor de práctica, y el curso revisa tu trabajo sobre la marcha.',
    mapTitle: 'Tu espacio de trabajo',
    mapLabel: 'Mapa de la pantalla del curso',
    areas: [
      ['rail', 'Lecciones', 'El mapa del curso: 17 lecciones en siete capítulos. Las que terminas llevan un sello. En una pantalla pequeña, ábrelo con el botón **Lecciones**.'],
      ['card', 'Tarjeta de la lección', 'Tu paso actual: qué hacer y por qué. Después de cada paso, aquí aparece la explicación de lo que pasó.'],
      ['term', 'Terminal', 'Donde escribes los comandos. Haz clic, escribe y presiona {enter}.'],
      ['panel', 'GitHub y editores', 'Un GitHub y un editor de archivos de práctica. Algunas lecciones agregan VS Code o PyCharm. Un punto en una pestaña indica que algo cambió ahí.'],
      ['hist', 'Historial', 'Tus commits, archivados como tarjetas en cada rama.'],
      ['places', 'Dónde está tu trabajo', 'Los cuatro lugares por los que pasa un archivo: tu carpeta, el área de preparación, tu repositorio local y GitHub. Cuando una caja cambia, se ilumina y queda resaltada, y la nota bajo su título dice qué se movió, hasta el siguiente cambio.'],
    ],
    stepTitle: 'Cómo se hace un paso',
    stepLines: [
      'Escribe el comando tú y presiona {enter}. Escribirlo es lo que hace que se te quede.',
      'O haz clic en **Ponlo en la terminal**: escribe el comando por ti, y tú presionas {enter}.',
      'Algunos pasos piden un clic en vez de un comando, en GitHub o en un editor. La línea al pie de la tarjeta dice dónde te está esperando el curso.',
      '¿Escribiste otra cosa? No se rompe nada. La tarjeta te dice qué pasó y cómo volver al camino.',
    ],
    controls: [
      ['bulb', 'Pista', 'Un empujón, sin darte la respuesta.'],
      ['play', 'Muéstrame', 'Hace el paso por ti para que lo veas.'],
      ['reset', 'Empezar de nuevo', 'Lleva la lección de vuelta a su primer paso.'],
    ],
    setupTitle: 'Antes de empezar',
    os: 'Tu sistema',
    osNote: 'La terminal se ve y se comporta como la de tu computadora.',
    lang: 'Idioma',
    facts: [
      'Nada aquí es real: sin cuenta, sin red, sin archivos en tu computadora. Equivócate todo lo que quieras.',
      'Tu progreso se guarda en este navegador.',
    ],
    start: 'Empezar la primera lección',
    resume: (title) => `Continuar: ${title}`,
    sheet: 'Hoja de referencia',
    enter: { mac: 'Return', win: 'Enter', linux: 'Enter' },
  },
};

export const introLabel = (lang) => (lang === 'es' ? 'Cómo funciona' : 'How it works');

/**
 * @param {{lang:string, os:string, resume:{href:string,title:string}|null, firstHref:string,
 *          seg:(opts:[string,string][], val:string, set:(v:string)=>void, label:string)=>HTMLElement,
 *          onOS:(os:string)=>void, onLang:(lang:string)=>void, onMenu:()=>void, menuLabel:string, osLabels:Record<string,string>}} o
 */
export function renderIntro(el, o) {
  const C = COPY[o.lang] || COPY.en;
  const key = `<kbd>${C.enter[o.os] || 'Enter'}</kbd>`;
  const L = ui(o.lang);
  const fill = (s) => inline(s).replace(/\{enter\}/g, key);

  const map = h('div.imap' + (o.animate ? '.enter' : ''), { role: 'img', 'aria-label': C.mapLabel },
    h('div.imap-rail', { 'data-area': 'rail' }, pin(1), h('i'), h('i'), h('i.on'), h('i'), h('i')),
    h('div.imap-card', { 'data-area': 'card' }, pin(2), h('b'), h('span.imap-rule'), h('i'), h('i'), h('i.short'), h('span.imap-strip')),
    h('div.imap-hist', { 'data-area': 'hist' }, pin(5), h('span.imap-rod'), h('i'), h('i'), h('i')),
    h('div.imap-term', { 'data-area': 'term', 'data-os': o.os }, pin(3), h('span.imap-chrome'), h('code', `${PROMPT[o.os] || '$'} git status`)),
    h('div.imap-panel', { 'data-area': 'panel' }, pin(4), h('span.imap-tabs', h('i.on'), h('i')), h('span.imap-page', h('i'), h('i'), h('i.short'))),
    h('div.imap-places', { 'data-area': 'places' }, pin(6), h('i'), h('i'), h('i'), h('i')),
  );
  const legend = h('ol.ilegend', C.areas.map(([area, name, text], i) =>
    h('li', { 'data-area': area },
      h('span.ipin', { 'aria-hidden': 'true' }, String(i + 1)),
      h('div', h('strong', name), h('p', { html: fill(text) })))));
  const highlight = (area) => {
    for (const n of el.querySelectorAll('[data-area]')) n.classList.toggle('hl', n.dataset.area === area);
  };
  for (const n of [...map.children, ...legend.children]) {
    n.addEventListener('pointerenter', () => highlight(n.dataset.area));
    n.addEventListener('pointerleave', () => highlight(null));
  }

  const strip = h('div.type-this.intro-strip', { 'aria-hidden': 'true' },
    h('span.type-this-label', L.typeThis),
    h('code', h('span', 'git status')),
    h('span.intro-fake-btn', icon('terminal', 14), L.insert));

  const actions = (cls) => h('div.intro-actions' + cls,
    o.resume
      ? h('a.btn.primary.intro-go', { href: o.resume.href }, C.resume(o.resume.title), icon('caret', 14))
      : h('a.btn.primary.intro-go', { href: o.firstHref }, C.start, icon('caret', 14)),
    h('a.btn.intro-sheet', { href: '#/cheatsheet' }, icon('sheet', 14), C.sheet));

  el.append(
    h('button.btn.ghost.menu-btn', { type: 'button', on: { click: o.onMenu } }, icon('menu', 16), o.menuLabel),
    h('header.intro-head',
      h('div', h('h1#intro-title', C.title), h('p.intro-lead', C.lead)),
      actions('')),
    h('div.intro-grid',
      h('section.intro-map', { 'aria-labelledby': 'intro-map-h' },
        h('h2#intro-map-h', C.mapTitle),
        map, legend),
      h('div.intro-side',
        h('section', { 'aria-labelledby': 'intro-step-h' },
          h('h2#intro-step-h', C.stepTitle),
          strip,
          h('ul.intro-lines', C.stepLines.map((s) => h('li', { html: fill(s) }))),
          h('dl.intro-controls', C.controls.map(([ic, name, text]) => [
            h('dt', h('span.btn.intro-fake', icon(ic, 14), name)),
            h('dd', text)]))),
        h('section', { 'aria-labelledby': 'intro-setup-h' },
          h('h2#intro-setup-h', C.setupTitle),
          h('div.intro-setting',
            h('span.intro-setting-name', C.os),
            o.seg(Object.entries(o.osLabels), o.os, o.onOS, C.os),
            h('p', C.osNote)),
          h('div.intro-setting',
            h('span.intro-setting-name', C.lang),
            o.seg([['en', 'English'], ['es', 'Español']], o.lang, o.onLang, C.lang)),
          h('ul.intro-facts', C.facts.map((f) => h('li', f)))),
        actions('.intro-foot'),
      ),
    ),
  );
}

const PROMPT = { mac: '%', win: 'PS>', linux: '$' };
const pin = (n) => h('span.ipin', { 'aria-hidden': 'true' }, String(n));
