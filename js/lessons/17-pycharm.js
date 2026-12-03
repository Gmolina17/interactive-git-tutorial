// Editor tour: the everyday loop from PyCharm (guide chapter 7, page 23, figure 9).
// Every button runs a real git command; checks are state-based, so typing the command also passes.
import { buildWorld, REPO, BRANCH, FILES, MONTHLY_REVENUE } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';
const MSG = 'Add monthly revenue query';
// Ana lists the new query in the README (a tracked file, so it lands under "Changes").
const README_NEW = FILES['README.md'].replace(
  '- `scripts/`',
  '  - `queries/monthly_revenue.sql`  revenue per month, paid orders only\n- `scripts/`',
);
// What Luis merges into main while Ana's branch waits for review (his fix for #39).
const LUIS_FIX = FILES['scripts/export.py'].replace(
  '        writer = csv.writer(f)\n',
  '        writer = csv.writer(f)\n        if not rows:\n            writer.writerow(["no data"])  # empty month: keep the file valid\n',
);
const ide = (command) => ({ action: 'ide.run', args: { command } });
const key = (os, mac, other) => (os === 'mac' ? mac : other);

export default {
  id: 'pycharm',
  chapter: 'editors',
  ide: 'pycharm',
  title: { en: 'The loop in PyCharm', es: 'El ciclo en PyCharm' },
  summary: {
    en: 'Branch, tick files, commit and push from PyCharm, then bring a teammate\'s work down with Update Project.',
    es: 'Crea la rama, marca archivos, haz commit y push desde PyCharm, y luego baja el trabajo de un compañero con Update Project.',
  },
  minutes: 8,
  // Fresh clone on main: queries/monthly_revenue.sql does not exist yet.
  setup: ({ os }) => {
    const w = buildWorld('cloned', { os });
    w.log = [];
    return w;
  },
  steps: [
    {
      id: 'branch',
      title: { en: 'New Branch… from the branch widget', es: 'New Branch… desde el widget de ramas' },
      body: {
        en: `This is the issue #42 task again (the monthly revenue query), done with PyCharm's buttons instead of typed commands. You are on \`main\` in a fresh clone.\n\nClick the **branch widget** in the toolbar (it shows **main ▾**), choose **New Branch…**, type \`${BRANCH}\`, keep **Checkout branch** ticked and click **Create**.`,
        es: `Es otra vez la tarea del issue #42 (la consulta de ingresos mensuales), pero con los botones de PyCharm en lugar de comandos escritos. Estás en \`main\`, en un clon recién hecho.\n\nHaz clic en el **widget de ramas** de la barra de herramientas (muestra **main ▾**), elige **New Branch…**, escribe \`${BRANCH}\`, deja marcada la casilla **Checkout branch** y haz clic en **Create**.`,
      },
      panel: 'ide',
      hint: {
        en: `Toolbar → **main ▾** → **New Branch…** → \`${BRANCH}\` → **Create**. In a terminal: \`git switch -c ${BRANCH}\`.`,
        es: `Barra de herramientas → **main ▾** → **New Branch…** → \`${BRANCH}\` → **Create**. En una terminal: \`git switch -c ${BRANCH}\`.`,
      },
      check: ({ branch }) => branch() === BRANCH,
      wrong: ({ ev, branch }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'switch' && ev.code === 0 && branch() !== BRANCH ? { en: `You are on \`${branch()}\`. The branch name should be \`${BRANCH}\`.`, es: `Estás en \`${branch()}\`. El nombre de la rama debe ser \`${BRANCH}\`.` } : null),
      explain: {
        en: `The **Git** console at the bottom lists what the dialog ran: \`git switch -c ${BRANCH}\`. "Checkout branch" is the \`switch\` part: create the branch and move onto it.`,
        es: `La consola **Git** de abajo muestra lo que ejecutó el diálogo: \`git switch -c ${BRANCH}\`. "Checkout branch" es la parte de \`switch\`: crear la rama y pasarte a ella.`,
      },
      solution: [ide(`git switch -c ${BRANCH}`)],
    },
    {
      id: 'open',
      title: { en: 'Create the query file', es: 'Crea el archivo de la consulta' },
      body: ({ os }) => ({
        en: `In the real PyCharm you would right-click the \`queries\` folder and choose **New > File**. This practice copy has no Project tree, so use the terminal instead (PyCharm opens its own with ${key(os, '⌥F12', 'Alt+F12')}). Here, \`code\` opens a file in the practice editor and creates it if needed:`,
        es: `En el PyCharm real harías clic derecho en la carpeta \`queries\` y elegirías **New > File**. Esta copia de práctica no tiene el árbol del proyecto, así que usa la terminal (PyCharm abre la suya con ${key(os, '⌥F12', 'Alt+F12')}). Aquí, \`code\` abre un archivo en el editor de práctica y lo crea si hace falta:`,
      }),
      command: `code ${FILE}`,
      panel: 'terminal',
      hint: {
        en: `Type \`code ${FILE}\` and press Enter.`,
        es: `Escribe \`code ${FILE}\` y presiona Enter.`,
      },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'code' && ev.code === 0 && /monthly_revenue\.sql$/.test(ev.argv[1] || ''),
      solution: [`code ${FILE}`],
    },
    {
      id: 'write',
      title: { en: 'Write the query and save', es: 'Escribe la consulta y guarda' },
      body: ({ os }) => ({
        en: `Paste the query (**Insert snippet**) and press **Save** (${key(os, '⌘S', 'Ctrl+S')}).\n\nThe file was created outside PyCharm, so PyCharm lists it under **Unversioned Files**: Git sees it but is not tracking it. (A file created with **New > File** makes PyCharm ask "Add file to Git?" instead.)`,
        es: `Pega la consulta (**Insertar fragmento**) y haz clic en **Guardar** (${key(os, '⌘S', 'Ctrl+S')}).\n\nEl archivo se creó fuera de PyCharm, así que PyCharm lo muestra en **Unversioned Files** (archivos sin versionar): Git lo ve, pero no lo sigue. (Si lo creas con **New > File**, PyCharm pregunta "Add file to Git?".)`,
      }),
      panel: 'editor',
      snippet: MONTHLY_REVENUE,
      hint: {
        en: 'Use "Insert snippet", then Save.',
        es: 'Usa "Insertar fragmento" y luego Guardar.',
      },
      check: ({ ev, file }) => ev.kind === 'action' && ev.name === 'editor.save' && /SUM\(/i.test(file(FILE) || ''),
      wrong: ({ ev, file }) => (ev.kind === 'action' && ev.name === 'editor.save' && !/SUM\(/i.test(file(FILE) || '') ? { en: 'Saved, but the file does not have the query yet. Use "Insert snippet".', es: 'Guardado, pero el archivo aún no tiene la consulta. Usa "Insertar fragmento".' } : null),
      solution: [{ edit: { path: FILE, content: MONTHLY_REVENUE } }],
    },
    {
      id: 'open-readme',
      title: { en: 'Open the README', es: 'Abre el README' },
      body: {
        en: 'The README lists the queries in the project, so the new one belongs there too. Open it:',
        es: 'El README enumera las consultas del proyecto, así que la nueva también va ahí. Ábrelo:',
      },
      command: 'code README.md',
      panel: 'terminal',
      hint: {
        en: 'Type `code README.md` and press Enter.',
        es: 'Escribe `code README.md` y presiona Enter.',
      },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'code' && ev.code === 0 && /README\.md$/i.test(ev.argv[1] || ''),
      solution: ['code README.md'],
    },
    {
      id: 'readme',
      title: { en: 'List the query in the README', es: 'Agrega la consulta al README' },
      body: {
        en: 'Use **Insert snippet** to add a line for `monthly_revenue.sql` under `queries/`, then **Save**.\n\n`README.md` is already tracked by Git, so it shows up under **Changes**, not under Unversioned Files.',
        es: 'Usa **Insertar fragmento** para agregar una línea sobre `monthly_revenue.sql` debajo de `queries/` y luego **Guarda**.\n\n`README.md` ya tiene seguimiento en Git, así que aparece en **Changes** (cambios), no en Unversioned Files.',
      },
      panel: 'editor',
      snippet: README_NEW,
      hint: {
        en: 'Use "Insert snippet", then Save.',
        es: 'Usa "Insertar fragmento" y luego Guardar.',
      },
      check: ({ ev, file }) => ev.kind === 'action' && ev.name === 'editor.save' && (file('README.md') || '').includes('monthly_revenue.sql'),
      wrong: ({ ev, file }) => (ev.kind === 'action' && ev.name === 'editor.save' && !(file('README.md') || '').includes('monthly_revenue.sql') ? { en: 'Saved, but `README.md` does not mention `monthly_revenue.sql` yet. Use "Insert snippet".', es: 'Guardado, pero `README.md` todavía no menciona `monthly_revenue.sql`. Usa "Insertar fragmento".' } : null),
      solution: [{ edit: { path: 'README.md', content: README_NEW } }],
    },
    {
      id: 'commit',
      title: { en: 'Tick the files, Commit and Push…', es: 'Marca los archivos y usa Commit and Push…' },
      body: ({ os }) => ({
        en: `Look at the **Commit** window (${key(os, '⌘K', 'Ctrl+K')}). \`README.md\` is ticked under **Changes**, but \`monthly_revenue.sql\` under **Unversioned Files** is not: **tick it**. Ticking is PyCharm's version of staging.\n\nType \`${MSG}\` as the commit message and click **Commit and Push…**. PyCharm runs \`git add\` with the ticked files, then \`git commit -m\`.`,
        es: `Mira la ventana **Commit** (${key(os, '⌘K', 'Ctrl+K')}). \`README.md\` está marcado en **Changes**, pero \`monthly_revenue.sql\` en **Unversioned Files** no: **márcalo**. Marcar la casilla es la forma de PyCharm de preparar (stage).\n\nEscribe \`${MSG}\` como mensaje del commit y haz clic en **Commit and Push…**. PyCharm ejecuta \`git add\` con los archivos marcados y luego \`git commit -m\`.`,
      }),
      panel: 'ide',
      hint: {
        en: `Tick \`monthly_revenue.sql\`, type \`${MSG}\`, click **Commit and Push…**. In a terminal: \`git add .\` then \`git commit -m "${MSG}"\`.`,
        es: `Marca \`monthly_revenue.sql\`, escribe \`${MSG}\` y haz clic en **Commit and Push…**. En una terminal: \`git add .\` y luego \`git commit -m "${MSG}"\`.`,
      },
      check: ({ headCommit, branch }) => branch() === BRANCH && headCommit()?.tree[FILE] !== undefined,
      wrong: ({ ev, headCommit }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' && ev.code === 0 && headCommit()?.tree[FILE] === undefined ? { en: 'That commit has only the README: `monthly_revenue.sql` was not ticked, so Git left it out. Tick it, type a message and commit again.', es: 'Ese commit solo tiene el README: `monthly_revenue.sql` no estaba marcado, así que Git lo dejó fuera. Márcalo, escribe un mensaje y haz commit otra vez.' } : null),
      explain: {
        en: `The Git console shows \`git add README.md ${FILE}\` and \`git commit -m "${MSG}"\`. Because you chose **Commit and Push…**, the **Push Commits** dialog opened next.`,
        es: `La consola Git muestra \`git add README.md ${FILE}\` y \`git commit -m "${MSG}"\`. Como elegiste **Commit and Push…**, enseguida se abrió el diálogo **Push Commits**.`,
      },
      solution: [ide(`git add README.md ${FILE}`), ide(`git commit -m "${MSG}"`)],
    },
    {
      id: 'push',
      title: { en: 'Push from the dialog', es: 'Haz push desde el diálogo' },
      body: ({ os }) => ({
        en: `The **Push Commits** dialog shows \`${BRANCH} → origin : ${BRANCH}\` with a **New** tag (GitHub does not have this branch yet) and the commit about to go up. Click **Push**.\n\nFor a new branch, PyCharm runs \`git push -u origin ${BRANCH}\`. If you closed the dialog, reopen it with **Push…** in the branch widget (${key(os, '⇧⌘K', 'Ctrl+Shift+K')}).`,
        es: `El diálogo **Push Commits** muestra \`${BRANCH} → origin : ${BRANCH}\` con la etiqueta **New** (GitHub todavía no tiene esta rama) y el commit que va a subir. Haz clic en **Push**.\n\nPara una rama nueva, PyCharm ejecuta \`git push -u origin ${BRANCH}\`. Si cerraste el diálogo, ábrelo otra vez con **Push…** en el widget de ramas (${key(os, '⇧⌘K', 'Ctrl+Shift+K')}).`,
      }),
      panel: 'ide',
      hint: {
        en: `Click **Push** in the Push Commits dialog. In a terminal: \`git push -u origin ${BRANCH}\`.`,
        es: `Haz clic en **Push** en el diálogo Push Commits. En una terminal: \`git push -u origin ${BRANCH}\`.`,
      },
      check: ({ branch, upstream, pushedHead }) => branch() === BRANCH && !!upstream() && pushedHead(),
      after: (w) => {
        w.server.teammateCommit(REPO, 'main', { author: 'luis-mora', message: 'Handle empty months in export', changes: { 'scripts/export.py': LUIS_FIX } });
      },
      explain: {
        en: `Your branch is on GitHub, ready for a pull request.\n\nWhile it waits for review, Luis merged his fix for issue #39 ("Export fails on empty months") into \`main\` on GitHub. Your own \`main\` does not have it yet.`,
        es: `Tu rama ya está en GitHub, lista para un pull request.\n\nMientras espera revisión, Luis integró en \`main\`, en GitHub, su arreglo del issue #39 ("Export fails on empty months"). Tu \`main\` local todavía no lo tiene.`,
      },
      solution: [ide(`git push -u origin ${BRANCH}`)],
    },
    {
      id: 'main',
      title: { en: 'Switch to main', es: 'Cámbiate a main' },
      body: {
        en: 'Your branch is safely pushed, so go back to `main` to bring it up to date. Open the branch widget and, under **Local**, click **main**.\n\nPyCharm runs `git switch main`.',
        es: 'Tu rama ya está a salvo en GitHub, así que vuelve a `main` para ponerla al día. Abre el widget de ramas y, en **Local**, haz clic en **main**.\n\nPyCharm ejecuta `git switch main`.',
      },
      panel: 'ide',
      hint: {
        en: 'Branch widget → **Local** → **main**. In a terminal: `git switch main`.',
        es: 'Widget de ramas → **Local** → **main**. En una terminal: `git switch main`.',
      },
      check: ({ branch }) => branch() === 'main',
      solution: [ide('git switch main')],
    },
    {
      id: 'update',
      title: { en: 'Update Project… (= git pull)', es: 'Update Project… (= git pull)' },
      body: ({ os }) => ({
        en: `Open the branch widget and choose **Update Project…** (${key(os, '⌘T', 'Ctrl+T')}). It is PyCharm's name for pull: it runs \`git pull\`.\n\nThe first time, the real PyCharm asks whether to **Merge** or **Rebase**. **Merge** is what a plain \`git pull\` does.`,
        es: `Abre el widget de ramas y elige **Update Project…** (${key(os, '⌘T', 'Ctrl+T')}). Es el nombre que PyCharm le da a pull: ejecuta \`git pull\`.\n\nLa primera vez, el PyCharm real pregunta si quieres **Merge** o **Rebase**. **Merge** es lo que hace un \`git pull\` normal.`,
      }),
      panel: 'ide',
      hint: {
        en: 'Branch widget → **Update Project…**. In a terminal: `git pull`.',
        es: 'Widget de ramas → **Update Project…**. En una terminal: `git pull`.',
      },
      check: ({ branch, repo, remoteBranch }) => branch() === 'main' && !!repo() && repo().branches.main === remoteBranch('main'),
      explain: {
        en: 'The Git console shows `git pull`. Your `main` moved forward to Luis\'s commit (a fast-forward, since you had nothing new on `main`), and `scripts/export.py` now has his fix.',
        es: 'La consola Git muestra `git pull`. Tu `main` avanzó hasta el commit de Luis (un fast-forward, porque no tenías nada nuevo en `main`) y `scripts/export.py` ya tiene su arreglo.',
      },
      solution: [ide('git pull')],
    },
  ],
  outro: {
    en: 'Every PyCharm button was a git command you already know: **New Branch…** = `git switch -c`, ticking files + **Commit** = `git add` + `git commit`, **Push** = `git push` (`-u origin <branch>` the first time), a branch under **Local** = `git switch`, **Update Project…** = `git pull`. Remember the one PyCharm trap: new files start **unticked** under Unversioned Files, so tick them or they stay out of the commit.',
    es: 'Cada botón de PyCharm era un comando git que ya conoces: **New Branch…** = `git switch -c`, marcar archivos + **Commit** = `git add` + `git commit`, **Push** = `git push` (`-u origin <rama>` la primera vez), una rama en **Local** = `git switch`, **Update Project…** = `git pull`. Recuerda la trampa típica de PyCharm: los archivos nuevos empiezan **sin marcar** en Unversioned Files; márcalos o se quedan fuera del commit.',
  },
};
