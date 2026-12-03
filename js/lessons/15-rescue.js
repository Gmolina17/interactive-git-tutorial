// Classic rescues from "When something goes wrong": a commit on main by mistake,
// a push rejected with "fetch first", and git reflog to find lost commits.
import { ran } from '../engine/lesson.js';
import { buildWorld, sh, repoPath, REPO, BRANCH, FILES, MONTHLY_REVENUE_V2 } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';
const EXPORT = 'scripts/export.py';
const FIX_BRANCH = '39-export-empty-months';
const EXPORT_FIX = FILES[EXPORT].replace(
  '        writer = csv.writer(f)\n',
  '        writer = csv.writer(f)\n        if not rows:\n            writer.writerow(["no data"])  # empty month: keep the file valid\n',
);
const README_LUIS = FILES['README.md'].replace(
  '- `scripts/`',
  '  - `queries/monthly_revenue.sql`  revenue per month, paid orders only\n- `scripts/`',
);

export default {
  id: 'rescue',
  chapter: 'undo',
  title: { en: 'When something goes wrong', es: 'Cuando algo sale mal' },
  summary: {
    en: 'Rescue a commit made on main by mistake, recover from a rejected push, and meet the reflog.',
    es: 'Rescata un commit hecho en main por error, recupérate de un push rechazado y conoce el reflog.',
  },
  minutes: 9,
  setup: ({ os }) => {
    const w = buildWorld('pushed', { os });
    // A local commit on the issue branch, not pushed yet.
    w.writeFile(repoPath(w, FILE), MONTHLY_REVENUE_V2);
    sh(w, `git add ${FILE}`);
    sh(w, 'git commit -m "Keep 2026 only and sort by month"');
    // Meanwhile Luis pushes to the same branch on GitHub (a different file).
    w.server.teammateCommit(REPO, BRANCH, { author: 'luis-mora', message: 'Document monthly revenue query in README', changes: { 'README.md': README_LUIS } });
    // Then Ana goes to main and fixes #39 there, forgetting to branch.
    sh(w, 'git switch main');
    w.writeFile(repoPath(w, EXPORT), EXPORT_FIX);
    sh(w, `git add ${EXPORT}`);
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'oops-commit',
      title: { en: 'Commit the fix (watch closely)', es: 'Haz commit del arreglo (mira con atención)' },
      body: {
        en: 'You jumped on issue #39 "Export fails on empty months", fixed `scripts/export.py` and staged it. Commit it.\n\nThen read the first line of the output carefully.',
        es: 'Empezaste a trabajar en el issue #39 "Export fails on empty months", arreglaste `scripts/export.py` y lo preparaste. Haz commit.\n\nLuego lee con cuidado la primera línea de la salida.',
      },
      command: 'git commit -m "Write a row for empty months"',
      hint: { en: 'Type `git commit -m "Write a row for empty months"`.', es: 'Escribe `git commit -m "Write a row for empty months"`.' },
      check: ({ branch, repo, headCommit }) => branch() === 'main' && headCommit()?.tree[EXPORT] === EXPORT_FIX && repo().head !== repo().remoteRefs['origin/main'],
      explain: {
        en: '`[main …]`: the commit landed on **main**, not on a branch. You skipped "one task, one branch". Good news: it is **not pushed**, so it is easy to fix.',
        es: '`[main …]`: el commit quedó en **main**, no en una rama. Te saltaste "una tarea, una rama". La buena noticia: **no tiene push**, así que es fácil de arreglar.',
      },
      solution: ['git commit -m "Write a row for empty months"'],
    },
    {
      id: 'new-branch',
      title: { en: 'Keep the commit on a new branch', es: 'Guarda el commit en una rama nueva' },
      body: {
        en: '`git switch -c` creates a branch **at the commit you are on** and moves you there. So your fix now also lives on a proper branch for issue #39.',
        es: '`git switch -c` crea una rama **en el commit donde estás** y te cambia a ella. Así tu arreglo ahora también vive en una rama propia para el issue #39.',
      },
      command: `git switch -c ${FIX_BRANCH}`,
      hint: { en: `Type \`git switch -c ${FIX_BRANCH}\`.`, es: `Escribe \`git switch -c ${FIX_BRANCH}\`.` },
      check: ({ branch, headCommit }) => branch() === FIX_BRANCH && headCommit()?.tree[EXPORT] === EXPORT_FIX,
      solution: [`git switch -c ${FIX_BRANCH}`],
    },
    {
      id: 'back-main',
      title: { en: 'Go back to main', es: 'Vuelve a main' },
      body: {
        en: 'Local `main` still has the extra commit. Go back to it to clean it up.',
        es: 'El `main` local todavía tiene el commit de más. Vuelve a él para limpiarlo.',
      },
      command: 'git switch main',
      hint: { en: 'Type `git switch main`.', es: 'Escribe `git switch main`.' },
      check: ({ branch }) => branch() === 'main',
      solution: ['git switch main'],
    },
    {
      id: 'reset-hard',
      title: { en: 'Make main match GitHub again', es: 'Deja main igual que en GitHub' },
      body: {
        en: '`git reset --hard origin/main` moves your local `main` back to what GitHub has, and makes your files match.\n\n`--hard` throws away anything not committed. It is safe **here** because you checked two things: the folder is clean, and the commit is kept on `39-export-empty-months`. Never use it without knowing what it will discard.',
        es: '`git reset --hard origin/main` regresa tu `main` local a lo que tiene GitHub y deja tus archivos igual.\n\n`--hard` descarta todo lo que no tenga commit. **Aquí** es seguro porque revisaste dos cosas: la carpeta está limpia y el commit quedó guardado en `39-export-empty-months`. Nunca lo uses sin saber qué va a descartar.',
      },
      command: 'git reset --hard origin/main',
      hint: { en: 'Type `git reset --hard origin/main`.', es: 'Escribe `git reset --hard origin/main`.' },
      check: ({ branch, repo, w }) => branch() === 'main' && repo().branches.main === repo().remoteRefs['origin/main'] && w.commits.get(repo().branches[FIX_BRANCH])?.tree[EXPORT] === EXPORT_FIX,
      explain: {
        en: '`main` is back in sync with `origin/main`, and the fix waits on its own branch, ready to push and open a pull request.',
        es: '`main` vuelve a coincidir con `origin/main`, y el arreglo espera en su propia rama, listo para hacer push y abrir un pull request.',
      },
      solution: ['git reset --hard origin/main'],
    },
    {
      id: 'switch-42',
      title: { en: 'Back to the revenue query', es: 'De vuelta a la consulta de ingresos' },
      body: {
        en: `Second rescue. This morning you committed an improvement on \`${BRANCH}\` but did not push it. Switch to that branch.`,
        es: `Segundo rescate. Esta mañana hiciste commit de una mejora en \`${BRANCH}\`, pero no hiciste push. Cambia a esa rama.`,
      },
      command: `git switch ${BRANCH}`,
      hint: { en: `Type \`git switch ${BRANCH}\`. Tab completes the branch name.`, es: `Escribe \`git switch ${BRANCH}\`. Tab completa el nombre de la rama.` },
      check: ({ branch }) => branch() === BRANCH,
      solution: [`git switch ${BRANCH}`],
    },
    {
      id: 'push-rejected',
      title: { en: 'Push, and get rejected', es: 'Haz push y recibe un rechazo' },
      body: {
        en: 'Push your commit. This is expected to fail: read the message.',
        es: 'Haz push de tu commit. Se espera que falle: lee el mensaje.',
      },
      command: 'git push',
      hint: { en: 'Type `git push`.', es: 'Escribe `git push`.' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.code !== 0,
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.argv.some((a) => /^--force|^-f$/.test(a)) ? { en: 'Never force-push to get past this: it would erase Luis\'s commit on GitHub.', es: 'Nunca uses force push para saltarte esto: borraría el commit de Luis en GitHub.' } : null),
      explain: {
        en: '**rejected … (fetch first)**: GitHub has a commit you do not have. Luis pushed a README update to your branch while you worked. Git will not let your push wipe out his work.',
        es: '**rejected … (fetch first)**: GitHub tiene un commit que tú no tienes. Luis subió un cambio al README en tu rama mientras trabajabas. Git no deja que tu push borre su trabajo.',
      },
      solution: ['git push'],
    },
    {
      id: 'pull',
      title: { en: 'Pull his commit first', es: 'Primero trae su commit' },
      body: {
        en: 'The fix is always the same: `git pull` to bring in what GitHub has, resolve any conflict, push again.\n\nLuis changed a different file, so this merge will be clean.',
        es: 'La solución siempre es la misma: `git pull` para traer lo que tiene GitHub, resolver si hay conflicto y volver a hacer push.\n\nLuis cambió otro archivo, así que esta fusión (merge) será limpia.',
      },
      command: 'git pull',
      hint: { en: 'Type `git pull`.', es: 'Escribe `git pull`.' },
      check: ({ w, repo, remoteBranch }) => !!repo()?.head && w.isAncestor(remoteBranch(BRANCH), repo().head),
      explain: {
        en: 'Git joined his commit and yours with a merge commit. Your branch now has both.',
        es: 'Git unió su commit y el tuyo con un commit de merge. Tu rama ahora tiene los dos.',
      },
      solution: ['git pull'],
    },
    {
      id: 'push',
      title: { en: 'Push again', es: 'Haz push otra vez' },
      body: {
        en: 'Now your branch contains everything GitHub has, plus your work. Push again.',
        es: 'Ahora tu rama contiene todo lo que tiene GitHub, más tu trabajo. Haz push otra vez.',
      },
      command: 'git push',
      hint: { en: 'Type `git push`.', es: 'Escribe `git push`.' },
      check: ({ branch, pushedHead }) => branch() === BRANCH && pushedHead(),
      solution: ['git push'],
    },
    {
      id: 'reflog',
      title: { en: 'Your safety net: reflog', es: 'Tu red de seguridad: reflog' },
      body: {
        en: 'Last tool. `git reflog` lists every place `HEAD` has been on your computer: each commit, switch, reset and pull.',
        es: 'Última herramienta. `git reflog` lista cada lugar donde estuvo `HEAD` en tu computadora: cada commit, cambio de rama, reset y pull.',
      },
      command: 'git reflog',
      hint: { en: 'Type `git reflog`.', es: 'Escribe `git reflog`.' },
      check: ({ ev }) => ran(ev, 'git reflog'),
      explain: {
        en: 'Find the line `commit: Write a row for empty months`. Even if you had forgotten to create the branch before `reset --hard`, that commit ID would still be here, and `git switch -c 39-export-empty-months <id>` would bring it back. The reflog finds "lost" commits.',
        es: 'Busca la línea `commit: Write a row for empty months`. Aunque hubieras olvidado crear la rama antes del `reset --hard`, el ID de ese commit seguiría aquí, y `git switch -c 39-export-empty-months <id>` lo recuperaría. El reflog encuentra commits "perdidos".',
      },
      solution: ['git reflog'],
    },
  ],
  outro: {
    en: 'Three rescues to remember:\n\n- **rejected … fetch first** on push: `git pull`, resolve any conflict, push again. Never `--force`.\n- **Committed to main by mistake (not pushed)**: `git switch -c my-branch`, then `git switch main` and `git reset --hard origin/main`.\n- **Lost a commit**: `git reflog` shows its ID.\n\nOne more: to undo a change that is **already on main**, do not rewrite history. `git revert <id>` makes a new commit that reverses an old one (find the ID with `git log --oneline`), and on GitHub the merged pull request has a **Revert** button that opens a new PR for you.\n\nAnd the six habits: pull `main` before you start, one task per branch and PR, commit small and often, run `git status` whenever unsure, never commit secrets, avoid `--force` and `reset --hard` until you know what they discard.',
    es: 'Tres rescates para recordar:\n\n- **rejected … fetch first** al hacer push: `git pull`, resuelve si hay conflicto y vuelve a hacer push. Nunca `--force`.\n- **Hice commit en main por error (sin push)**: `git switch -c mi-rama`, luego `git switch main` y `git reset --hard origin/main`.\n- **Perdí un commit**: `git reflog` muestra su ID.\n\nUno más: para deshacer un cambio que **ya está en main**, no reescribas el historial. `git revert <id>` crea un commit nuevo que revierte uno anterior (busca el ID con `git log --oneline`), y en GitHub el pull request fusionado tiene un botón **Revert** que abre un PR nuevo por ti.\n\nY los seis hábitos: haz pull de `main` antes de empezar, una tarea por rama y PR, commits pequeños y frecuentes, `git status` cuando tengas dudas, nunca hagas commit de secretos, y evita `--force` y `reset --hard` hasta saber qué descartan.',
  },
};
