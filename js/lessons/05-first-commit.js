// GOLDEN LESSON: the reference every other lesson follows.
// Text: {en, es}; a value may also be {mac, win, linux} or a function (ctx) => value.
// Markup in body/hint/outro: blank line = new paragraph, `code`, **bold**, lines starting "- " = list.
import { ran } from '../engine/lesson.js';
import { MONTHLY_REVENUE, BRANCH } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';

export default {
  id: 'first-commit',
  chapter: 'loop',
  title: { en: 'Edit, check, stage, commit', es: 'Editar, revisar, preparar y hacer commit' },
  summary: {
    en: 'Write the monthly revenue query, watch Git notice it, and save it as your first commit.',
    es: 'Escribe la consulta de ingresos mensuales, mira cómo Git la detecta y guárdala en tu primer commit.',
  },
  minutes: 6,
  stage: 'branched',
  places: true, // show the four-places strip
  steps: [
    {
      id: 'open',
      title: { en: 'Open the new file', es: 'Abre el archivo nuevo' },
      body: {
        en: `You are on the branch \`${BRANCH}\`, inside the project folder. Issue #42 asks for a monthly revenue query.\n\nOpen a new file in the practice editor:`,
        es: `Estás en la rama \`${BRANCH}\`, dentro de la carpeta del proyecto. El issue #42 pide una consulta de ingresos mensuales.\n\nAbre un archivo nuevo en el editor de práctica:`,
      },
      command: `code ${FILE}`,
      hint: {
        en: 'Type `code queries/monthly_revenue.sql` and press Enter. `code` is how VS Code opens a file from the terminal.',
        es: 'Escribe `code queries/monthly_revenue.sql` y presiona Enter. `code` es como VS Code abre un archivo desde la terminal.',
      },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'code' && ev.code === 0 && /monthly_revenue\.sql$/.test(ev.argv[1] || ''),
      solution: [`code ${FILE}`],
    },
    {
      id: 'write',
      title: { en: 'Write the query and save', es: 'Escribe la consulta y guarda' },
      body: {
        en: 'The editor opened. Paste or type the query below, then press **Save** (or Ctrl+S / Cmd+S).\n\nSaving only changes the file in your **working folder**. Git has not recorded anything yet.',
        es: 'Se abrió el editor. Pega o escribe la consulta de abajo y haz clic en **Guardar** (o Ctrl+S / Cmd+S).\n\nGuardar solo cambia el archivo en tu **carpeta de trabajo**. Git todavía no ha registrado nada.',
      },
      snippet: MONTHLY_REVENUE,
      hint: {
        en: 'Use the "Insert snippet" button in the editor if you do not want to type it, then Save.',
        es: 'Usa el botón "Insertar fragmento" del editor si no quieres escribirlo, y luego Guardar.',
      },
      check: ({ ev, file }) => ev.kind === 'action' && ev.name === 'editor.save' && /SUM\(/i.test(file(FILE) || ''),
      wrong: ({ ev, file }) => (ev.kind === 'action' && ev.name === 'editor.save' && !/SUM\(/i.test(file(FILE) || '') ? { en: 'Saved, but the file does not have the query yet. Use "Insert snippet".', es: 'Guardado, pero el archivo aún no tiene la consulta. Usa "Insertar fragmento".' } : null),
      solution: [{ edit: { path: FILE, content: MONTHLY_REVENUE } }],
    },
    {
      id: 'status',
      title: { en: 'Ask Git what it sees', es: 'Pregúntale a Git qué ve' },
      body: {
        en: '`git status` is the command you will type most. It tells you which branch you are on and where every change currently lives.',
        es: '`git status` es el comando que más vas a escribir. Te dice en qué rama estás y dónde está cada cambio ahora mismo.',
      },
      command: 'git status',
      explain: {
        en: 'Your file is listed under **Untracked files**: Git sees it, but has never stored it.',
        es: 'Tu archivo aparece en **Untracked files** (sin seguimiento): Git lo ve, pero nunca lo ha guardado.',
      },
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev }) => ran(ev, 'git status'),
      solution: ['git status'],
    },
    {
      id: 'add',
      title: { en: 'Stage the file', es: 'Prepara el archivo (stage)' },
      body: {
        en: 'Staging picks what goes into the next commit. Watch the file move from **Working folder** to **Staging** in the strip below.',
        es: 'Preparar (stage) elige qué entra en el próximo commit. Mira cómo el archivo pasa de **Carpeta de trabajo** a **Preparación** en la franja de abajo.',
      },
      command: `git add ${FILE}`,
      hint: {
        en: '`git add` followed by the file path. `git add .` also works: it stages everything that changed in this folder.',
        es: '`git add` seguido de la ruta del archivo. `git add .` también funciona: prepara todo lo que cambió en esta carpeta.',
      },
      check: ({ isStaged }) => isStaged(FILE),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' ? { en: 'Not yet: nothing is staged, so there is nothing to commit. Run `git add` first.', es: 'Todavía no: no hay nada preparado, así que no hay nada que incluir en el commit. Ejecuta `git add` primero.' } : null),
      solution: [`git add ${FILE}`],
    },
    {
      id: 'status2',
      title: { en: 'Check again', es: 'Revisa otra vez' },
      body: {
        en: 'Run `git status` once more. The file is now under **Changes to be committed**, in green.',
        es: 'Ejecuta `git status` otra vez. Ahora el archivo está en **Changes to be committed** (cambios listos para el commit), en verde.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev, isStaged }) => ran(ev, 'git status') && isStaged(FILE),
      solution: ['git status'],
    },
    {
      id: 'commit',
      title: { en: 'Commit with a message', es: 'Haz commit con un mensaje' },
      body: {
        en: 'A commit is a saved snapshot. A good message finishes the sentence "This commit will…". Avoid "changes" or "update".',
        es: 'Un commit es una foto guardada del proyecto. Un buen mensaje completa la frase "Este commit va a…" (en inglés, como el equipo). Evita "cambios" o "update".',
      },
      command: 'git commit -m "Add monthly revenue query"',
      hint: {
        en: 'Put the message in double quotes after `-m`: `git commit -m "Add monthly revenue query"`.',
        es: 'Pon el mensaje entre comillas dobles después de `-m`: `git commit -m "Add monthly revenue query"`.',
      },
      check: ({ ev, headCommit }) => ran(ev, 'git commit') && headCommit()?.tree[FILE] !== undefined,
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' && !ev.argv.includes('-m') ? { en: 'Add `-m` and your message in quotes.', es: 'Agrega `-m` y tu mensaje entre comillas.' } : null),
      solution: ['git commit -m "Add monthly revenue query"'],
    },
    {
      id: 'log',
      title: { en: 'See your commit in the history', es: 'Mira tu commit en el historial' },
      body: {
        en: 'Your commit sits on top of the history, with its own ID. It is saved in your **local repository**, but still only on your computer.',
        es: 'Tu commit queda encima del historial, con su propio ID. Está guardado en tu **repositorio local**, pero sigue solo en tu computadora.',
      },
      command: 'git log --oneline',
      hint: { en: 'Type `git log --oneline` for one line per commit.', es: 'Escribe `git log --oneline` para ver una línea por commit.' },
      check: ({ ev }) => ran(ev, 'git log'),
      solution: ['git log --oneline'],
    },
  ],
  outro: {
    en: 'You made your first commit. Edit, `git status`, `git add`, `git commit`: you will repeat this loop for every task. Next you will **push** it so the team can see it.',
    es: 'Hiciste tu primer commit. Editar, `git status`, `git add`, `git commit`: repetirás este ciclo en cada tarea. Lo siguiente es hacer **push** para que el equipo lo vea.',
  },
};
