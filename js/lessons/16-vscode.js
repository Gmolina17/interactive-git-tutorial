// Editor tour: the everyday loop from VS Code's Source Control view (guide chapter 7, page 22, figure 8).
// Every button runs a real git command; checks are state-based, so typing the command also passes.
import { buildWorld, REPO, BRANCH, FILES, MONTHLY_REVENUE, MONTHLY_REVENUE_V2 } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';
const MSG1 = 'Add monthly revenue query';
const MSG2 = 'Keep 2026 only and sort by month';
// Luis documents the new query in the README, on Ana's branch, after she publishes it.
const README_LUIS = FILES['README.md'].replace(
  '- `scripts/`',
  '  - `queries/monthly_revenue.sql`  revenue per month, paid orders only\n- `scripts/`',
);
const ide = (command) => ({ action: 'ide.run', args: { command } });
const mod = (os) => (os === 'mac' ? '⌘' : 'Ctrl+');

export default {
  id: 'vscode',
  chapter: 'editors',
  ide: 'vscode',
  title: { en: 'The loop in VS Code', es: 'El ciclo en VS Code' },
  summary: {
    en: 'Branch, stage, commit, publish and sync from VS Code\'s Source Control view, and see the git command behind every button.',
    es: 'Crea la rama, prepara, haz commit, publica y sincroniza desde la vista Source Control de VS Code, y mira el comando git detrás de cada botón.',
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
      title: { en: 'Create the branch from the status bar', es: 'Crea la rama desde la barra de estado' },
      body: ({ os }) => ({
        en: `This is the issue #42 task again (the monthly revenue query), done with VS Code's buttons instead of typed commands. The **Source Control** view (third icon in the left bar, or ${os === 'mac' ? '⌃⇧G' : 'Ctrl+Shift+G'}) is open, and you are on \`main\` in a fresh clone.\n\nClick the branch name **main** in the bottom-left status bar, choose **Create new branch…**, type \`${BRANCH}\` and press Enter.`,
        es: `Es otra vez la tarea del issue #42 (la consulta de ingresos mensuales), pero con los botones de VS Code en lugar de comandos escritos. La vista **Source Control** (control de código fuente: el tercer ícono de la barra izquierda, o ${os === 'mac' ? '⌃⇧G' : 'Ctrl+Shift+G'}) está abierta y estás en \`main\`, en un clon recién hecho.\n\nHaz clic en el nombre de la rama, **main**, abajo a la izquierda en la barra de estado, elige **Create new branch…**, escribe \`${BRANCH}\` y presiona Enter.`,
      }),
      panel: 'ide',
      hint: {
        en: `Status bar (bottom left) → **main** → **Create new branch…** → \`${BRANCH}\` → Enter. In a terminal the same thing is \`git switch -c ${BRANCH}\`.`,
        es: `Barra de estado (abajo a la izquierda) → **main** → **Create new branch…** → \`${BRANCH}\` → Enter. En una terminal es lo mismo que \`git switch -c ${BRANCH}\`.`,
      },
      check: ({ branch }) => branch() === BRANCH,
      wrong: ({ ev, branch }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'switch' && ev.code === 0 && branch() !== BRANCH ? { en: `You are on \`${branch()}\`. The branch name should be \`${BRANCH}\`.`, es: `Estás en \`${branch()}\`. El nombre de la rama debe ser \`${BRANCH}\`.` } : null),
      explain: {
        en: `The **OUTPUT** panel at the bottom lists what the click ran: \`git switch -c ${BRANCH}\`. The status bar now shows your new branch.`,
        es: `El panel **OUTPUT** de abajo muestra lo que ejecutó el clic: \`git switch -c ${BRANCH}\`. La barra de estado ya muestra tu rama nueva.`,
      },
      solution: [ide(`git switch -c ${BRANCH}`)],
    },
    {
      id: 'open',
      title: { en: 'Create the query file', es: 'Crea el archivo de la consulta' },
      body: {
        en: 'VS Code has a terminal built in (Ctrl+` opens it inside the project), and the `code` command opens a file in the editor, creating it if it does not exist.\n\nOpen the new query file:',
        es: 'VS Code trae una terminal integrada (Ctrl+` la abre dentro del proyecto), y el comando `code` abre un archivo en el editor; si no existe, lo crea.\n\nAbre el archivo nuevo de la consulta:',
      },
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
        en: `Paste the query (**Insert snippet**) and press **Save** (${mod(os)}S).\n\nBack in Source Control, the file appears under **Changes** with a **U**: untracked, Git sees it but has never stored it. The badge on the Source Control icon counts changed files.`,
        es: `Pega la consulta (**Insertar fragmento**) y haz clic en **Guardar** (${mod(os)}S).\n\nDe vuelta en Source Control, el archivo aparece en **Changes** con una **U**: untracked (sin seguimiento), Git lo ve pero nunca lo ha guardado. El número sobre el ícono de Source Control cuenta los archivos cambiados.`,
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
      id: 'stage',
      title: { en: 'Stage with +', es: 'Prepara con +' },
      body: {
        en: 'In Source Control, point at `monthly_revenue.sql` under **Changes** and click its **+** (Stage Changes). Clicking the file name itself opens it in the editor.\n\nThe **+** is `git add` for that one file. The file moves to **Staged Changes**, marked **A** (added).',
        es: 'En Source Control, pasa el mouse sobre `monthly_revenue.sql` en **Changes** y haz clic en su **+** (Stage Changes). Si haces clic en el nombre del archivo, se abre en el editor.\n\nEl **+** es `git add` de ese archivo. El archivo pasa a **Staged Changes** (cambios preparados), marcado con **A** (added, agregado).',
      },
      panel: 'ide',
      hint: {
        en: `Click the **+** at the right of the file row. In a terminal: \`git add ${FILE}\`.`,
        es: `Haz clic en el **+** a la derecha de la fila del archivo. En una terminal: \`git add ${FILE}\`.`,
      },
      check: ({ isStaged, branch }) => branch() === BRANCH && isStaged(FILE),
      explain: {
        en: `The OUTPUT panel shows \`git add ${FILE}\`. The **−** next to a staged file does the reverse: \`git restore --staged\`.`,
        es: `El panel OUTPUT muestra \`git add ${FILE}\`. El **−** junto a un archivo preparado hace lo contrario: \`git restore --staged\`.`,
      },
      solution: [ide(`git add ${FILE}`)],
    },
    {
      id: 'commit',
      title: { en: 'Write a message and Commit', es: 'Escribe un mensaje y haz Commit' },
      body: ({ os }) => ({
        en: `Type \`${MSG1}\` in the message box at the top of Source Control, then click **Commit** (or ${mod(os)}Enter).\n\nThe button runs \`git commit -m "${MSG1}"\`, so only what is in **Staged Changes** goes into the commit.`,
        es: `Escribe \`${MSG1}\` en el cuadro de mensaje arriba de Source Control y haz clic en **Commit** (o ${mod(os)}Enter).\n\nEl botón ejecuta \`git commit -m "${MSG1}"\`, así que solo entra en el commit lo que está en **Staged Changes**.`,
      }),
      panel: 'ide',
      hint: {
        en: `Message box → \`${MSG1}\` → **Commit**. In a terminal: \`git commit -m "${MSG1}"\`.`,
        es: `Cuadro de mensaje → \`${MSG1}\` → **Commit**. En una terminal: \`git commit -m "${MSG1}"\`.`,
      },
      check: ({ headCommit, branch }) => branch() === BRANCH && headCommit()?.tree[FILE] !== undefined,
      explain: {
        en: 'The commit is saved in your local repository. The big button now says **Publish Branch**: this branch exists only on your computer, GitHub has never seen it.',
        es: 'El commit quedó guardado en tu repositorio local. El botón grande ahora dice **Publish Branch** (publicar rama): esta rama existe solo en tu computadora, GitHub nunca la ha visto.',
      },
      solution: [ide(`git commit -m "${MSG1}"`)],
    },
    {
      id: 'publish',
      title: { en: 'Publish Branch', es: 'Publica la rama' },
      body: {
        en: 'Click **Publish Branch** (the cloud icon in the status bar does the same).\n\nThe first push of a new branch also sets its **upstream**, the GitHub branch it tracks, so the button runs `git push -u origin` plus the branch name.',
        es: 'Haz clic en **Publish Branch** (el ícono de nube de la barra de estado hace lo mismo).\n\nEl primer push de una rama nueva también fija su **upstream**, la rama de GitHub que sigue, así que el botón ejecuta `git push -u origin` más el nombre de la rama.',
      },
      panel: 'ide',
      hint: {
        en: `Click **Publish Branch**. In a terminal: \`git push -u origin ${BRANCH}\`.`,
        es: `Haz clic en **Publish Branch**. En una terminal: \`git push -u origin ${BRANCH}\`.`,
      },
      check: ({ branch, upstream, pushedHead }) => branch() === BRANCH && !!upstream() && pushedHead(),
      after: (w) => {
        w.server.teammateCommit(REPO, BRANCH, { author: 'luis-mora', message: 'Document monthly revenue query in README', changes: { 'README.md': README_LUIS } });
      },
      explain: {
        en: `OUTPUT shows \`git push -u origin ${BRANCH}\`. The status bar now shows the sync counter, **0↓ 0↑**.\n\nMeanwhile Luis, who reviews your work, pushed a small commit to your branch on GitHub: a README line describing the new query. VS Code does not know yet.`,
        es: `OUTPUT muestra \`git push -u origin ${BRANCH}\`. La barra de estado ahora muestra el contador de sincronización, **0↓ 0↑**.\n\nMientras tanto Luis, que revisa tu trabajo, subió un commit pequeño a tu rama en GitHub: una línea en el README que describe la consulta nueva. VS Code todavía no lo sabe.`,
      },
      solution: [ide(`git push -u origin ${BRANCH}`)],
    },
    {
      id: 'smart-commit',
      title: { en: 'Change it again and Commit without staging', es: 'Cámbiala otra vez y haz Commit sin preparar' },
      body: ({ os }) => ({
        en: `Issue #42 asks for 2026 only. Open the file again (\`code ${FILE}\`), use **Insert snippet** and **Save**.\n\nThis time skip the **+**: type \`${MSG2}\` and click **Commit**. With nothing staged, VS Code offers to stage all your changes and commit them directly (the real one asks first: answer **Yes**). It runs \`git add -A\` and then \`git commit -m\` (${mod(os)}Enter works too).`,
        es: `El issue #42 pide solo 2026. Abre el archivo otra vez (\`code ${FILE}\`), usa **Insertar fragmento** y **Guardar**.\n\nEsta vez sáltate el **+**: escribe \`${MSG2}\` y haz clic en **Commit**. Si no hay nada preparado, VS Code ofrece preparar todos tus cambios y hacer commit directamente (el real pregunta antes: responde **Yes**). Ejecuta \`git add -A\` y luego \`git commit -m\` (${mod(os)}Enter también sirve).`,
      }),
      panel: 'ide',
      snippet: MONTHLY_REVENUE_V2,
      hint: {
        en: `\`code ${FILE}\` → Insert snippet → Save → message \`${MSG2}\` → **Commit**. In a terminal: \`git add .\` then \`git commit -m "${MSG2}"\`.`,
        es: `\`code ${FILE}\` → Insertar fragmento → Guardar → mensaje \`${MSG2}\` → **Commit**. En una terminal: \`git add .\` y luego \`git commit -m "${MSG2}"\`.`,
      },
      check: ({ headCommit, branch }) => branch() === BRANCH && /2026-01-01/.test(headCommit()?.tree[FILE] || ''),
      wrong: ({ ev, headCommit }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' && ev.code === 0 && !/2026-01-01/.test(headCommit()?.tree[FILE] || '') ? { en: 'Committed, but the query in that commit has no 2026 filter. Insert the snippet, Save, and Commit again.', es: 'Se hizo el commit, pero la consulta no tiene el filtro de 2026. Inserta el fragmento, guarda y haz Commit otra vez.' } : null),
      explain: {
        en: 'OUTPUT shows `git add -A` and then the commit. The button now reads **Sync Changes 1↑**: one commit to send. It still shows nothing to receive, because VS Code has not asked GitHub for news.',
        es: 'OUTPUT muestra `git add -A` y luego el commit. El botón ahora dice **Sync Changes 1↑**: un commit por enviar. Todavía no muestra nada por recibir, porque VS Code no le ha preguntado a GitHub si hay novedades.',
      },
      solution: [{ edit: { path: FILE, content: MONTHLY_REVENUE_V2 } }, ide('git add -A'), ide(`git commit -m "${MSG2}"`)],
    },
    {
      id: 'fetch',
      title: { en: 'Fetch to see what is new', es: 'Haz fetch para ver qué hay de nuevo' },
      body: {
        en: 'Open the **···** menu (More Actions) at the top of Source Control and choose **Fetch**.\n\nIt runs `git fetch`: it downloads news from GitHub without touching your files or your branch. VS Code can do this on its own every few minutes (the `git.autofetch` setting).',
        es: 'Abre el menú **···** (More Actions) arriba de Source Control y elige **Fetch**.\n\nEjecuta `git fetch`: descarga las novedades de GitHub sin tocar tus archivos ni tu rama. VS Code puede hacerlo solo cada pocos minutos (la opción `git.autofetch`).',
      },
      panel: 'ide',
      hint: {
        en: '**···** → **Fetch**. In a terminal: `git fetch`.',
        es: '**···** → **Fetch**. En una terminal: `git fetch`.',
      },
      check: ({ repo, branch, remoteBranch }) => branch() === BRANCH && !!repo() && repo().remoteRefs[`origin/${BRANCH}`] === remoteBranch(BRANCH),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.code !== 0 ? { en: 'Rejected: GitHub has a commit on this branch that you do not have, and VS Code did not know about it yet. Run **Fetch** first (**···** → **Fetch**).', es: 'Rechazado: GitHub tiene un commit en esta rama que tú no tienes, y VS Code aún no lo sabía. Primero haz **Fetch** (**···** → **Fetch**).' } : null),
      explain: {
        en: 'Now the status bar reads **1↓ 1↑** and the button **Sync Changes 1↓ 1↑**: Luis\'s commit to bring down, yours to send up.',
        es: 'Ahora la barra de estado dice **1↓ 1↑** y el botón **Sync Changes 1↓ 1↑**: el commit de Luis por bajar y el tuyo por subir.',
      },
      solution: [ide('git fetch')],
    },
    {
      id: 'sync',
      title: { en: 'Sync Changes = pull + push', es: 'Sync Changes = pull + push' },
      body: {
        en: 'Click **Sync Changes 1↓ 1↑** (or the sync icon in the status bar).\n\nSync is two commands in a row: `git pull` brings Luis\'s commit down and merges it with yours, then `git push` sends the result to GitHub. Watch both appear in OUTPUT.',
        es: 'Haz clic en **Sync Changes 1↓ 1↑** (o en el ícono de sincronizar de la barra de estado).\n\nSync son dos comandos seguidos: `git pull` baja el commit de Luis y lo combina con el tuyo, y luego `git push` envía el resultado a GitHub. Mira cómo aparecen los dos en OUTPUT.',
      },
      panel: 'ide',
      hint: {
        en: 'Click **Sync Changes**. In a terminal: `git pull`, then `git push`.',
        es: 'Haz clic en **Sync Changes**. En una terminal: `git pull` y luego `git push`.',
      },
      check: ({ branch, pushedHead, file }) => branch() === BRANCH && pushedHead() && (file('README.md') || '').includes('`queries/monthly_revenue.sql`'),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.code !== 0 ? { en: 'Rejected: GitHub has Luis\'s commit and you do not. Pull first (`git pull`), then push. **Sync Changes** does both.', es: 'Rechazado: GitHub tiene el commit de Luis y tú no. Primero haz pull (`git pull`) y luego push. **Sync Changes** hace las dos cosas.' } : null),
      explain: {
        en: 'OUTPUT lists `git pull` and then `git push`. Your branch on GitHub now has your two commits, Luis\'s README line and the merge commit that joined them. The counter is back to **0↓ 0↑**.',
        es: 'OUTPUT muestra `git pull` y luego `git push`. Tu rama en GitHub ya tiene tus dos commits, la línea de Luis en el README y el commit de merge que los unió. El contador vuelve a **0↓ 0↑**.',
      },
      solution: [ide('git pull'), ide('git push')],
    },
  ],
  outro: {
    en: 'Every VS Code button was a git command you already know: **Create new branch…** = `git switch -c`, **+** = `git add`, **Commit** = `git commit` (with `git add -A` first when nothing is staged), **Publish Branch** = `git push -u origin <branch>`, **Fetch** = `git fetch`, **Sync Changes** = `git pull` + `git push`. When a button surprises you, read the OUTPUT panel, or do the step in the terminal (Ctrl+`).',
    es: 'Cada botón de VS Code era un comando git que ya conoces: **Create new branch…** = `git switch -c`, **+** = `git add`, **Commit** = `git commit` (con `git add -A` antes si no hay nada preparado), **Publish Branch** = `git push -u origin <rama>`, **Fetch** = `git fetch`, **Sync Changes** = `git pull` + `git push`. Cuando un botón te sorprenda, lee el panel OUTPUT o haz el paso en la terminal (Ctrl+`).',
  },
};
