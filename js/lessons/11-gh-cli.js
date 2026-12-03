// The whole workflow in eight lines (PDF chapter 6, page 20), done for issue #39.
import { ran } from '../engine/lesson.js';
import { buildWorld, sh, REPO, FILES } from '../sim/fixtures.js';

const BR = '39-export-fails-on-empty-months';
const FILE = 'scripts/export.py';
const MSG = 'Skip export when a month has no orders';
const FIXED = FILES[FILE].replace(
  '    rows = run_query(open(query_file).read())\n',
  '    rows = run_query(open(query_file).read())\n    if not rows:\n        return\n',
);

export default {
  id: 'gh-cli',
  chapter: 'cli',
  title: { en: 'The whole workflow in eight lines', es: 'Todo el flujo en ocho líneas' },
  summary: {
    en: 'Fix issue #39 from clone to merge without leaving the terminal, using `gh` for the GitHub parts.',
    es: 'Resuelve el issue #39 desde el clon hasta el merge sin salir de la terminal, usando `gh` para la parte de GitHub.',
  },
  minutes: 8,
  setup: ({ os }) => {
    const w = buildWorld('configured', { os });
    sh(w, 'cd ~/projects');
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'clone',
      title: { en: 'Clone with gh', es: 'Clona con gh' },
      body: {
        en: '`git` handles commits and branches. `gh`, the GitHub CLI, handles the GitHub-only parts: issues, pull requests and reviews. You are already signed in, and you are in your `projects` folder.\n\nEvery `gh` command is shaped the same way: `gh`, a thing, an action. Start by cloning the team repository. With `gh` you only need `owner/name`, not the full URL.',
        es: '`git` se encarga de los commits y las ramas. `gh`, la CLI de GitHub, se encarga de lo que solo existe en GitHub: issues, pull requests y revisiones. Ya iniciaste sesión y estás en tu carpeta `projects`.\n\nTodos los comandos de `gh` tienen la misma forma: `gh`, una cosa, una acción. Empieza clonando el repositorio del equipo. Con `gh` basta con `dueño/nombre`, sin la URL completa.',
      },
      command: 'gh repo clone acme/sales-reports',
      hint: {
        en: 'Type `gh repo clone acme/sales-reports`.',
        es: 'Escribe `gh repo clone acme/sales-reports`.',
      },
      check: ({ w }) => !!w.repoAt(w.home + '/projects/sales-reports'),
      explain: {
        en: '`gh repo clone` runs `git clone` for you and sets up `origin`. Add `--help` to any `gh` command to see its options.',
        es: '`gh repo clone` ejecuta `git clone` por ti y configura `origin`. Agrega `--help` a cualquier comando de `gh` para ver sus opciones.',
      },
      solution: ['gh repo clone acme/sales-reports'],
    },
    {
      id: 'cd',
      title: { en: 'Step into the project', es: 'Entra al proyecto' },
      body: {
        en: 'Move into the new folder. From inside a cloned repository, `gh` knows which project you mean, so you never type `acme/sales-reports` again.',
        es: 'Entra a la carpeta nueva. Desde dentro de un repositorio clonado, `gh` sabe de qué proyecto hablas, así que no vuelves a escribir `acme/sales-reports`.',
      },
      command: 'cd sales-reports',
      hint: { en: 'Type `cd sales-reports`.', es: 'Escribe `cd sales-reports`.' },
      check: ({ cwdIs }) => cwdIs('~/projects/sales-reports'),
      solution: ['cd sales-reports'],
    },
    {
      id: 'develop',
      title: { en: 'Branch from the issue', es: 'Crea la rama desde el issue' },
      body: {
        en: 'Issue #39, "Export fails on empty months", says the export writes an empty file when a month has no orders. You will fix it.\n\n`gh issue develop` creates a branch on GitHub that is **linked to the issue**, and `--checkout` switches you to it right away.',
        es: 'El issue #39, "Export fails on empty months", dice que la exportación escribe un archivo vacío cuando un mes no tiene pedidos. Lo vas a arreglar.\n\n`gh issue develop` crea en GitHub una rama **vinculada al issue**, y `--checkout` te cambia a ella de inmediato.',
      },
      command: 'gh issue develop 39 --checkout',
      hint: {
        en: 'Type `gh issue develop 39 --checkout`. Without `--checkout` the branch is only created on GitHub.',
        es: 'Escribe `gh issue develop 39 --checkout`. Sin `--checkout` la rama solo se crea en GitHub.',
      },
      check: ({ branch, remoteBranch, issue }) => branch() === BR && !!remoteBranch(BR) && !!issue(39)?.linkedBranches.includes(BR),
      wrong: ({ ev, remoteBranch }) => (ev.kind === 'cmd' && ev.tool === 'gh' && remoteBranch(BR) ? { en: `The branch exists on GitHub, but you are not on it yet. Run \`git switch ${BR}\`, or repeat the command with \`--checkout\`.`, es: `La rama existe en GitHub, pero todavía no estás en ella. Ejecuta \`git switch ${BR}\` o repite el comando con \`--checkout\`.` } : null),
      explain: {
        en: `You are on \`${BR}\`. Because the branch is linked to issue #39, merging its pull request will close the issue automatically.`,
        es: `Estás en \`${BR}\`. Como la rama está vinculada al issue #39, al hacer merge de su pull request el issue se cerrará solo.`,
      },
      solution: ['gh issue develop 39 --checkout'],
    },
    {
      id: 'edit',
      title: { en: 'Fix the export script', es: 'Arregla el script de exportación' },
      body: {
        en: 'Open the script in the practice editor. Right after the line that runs the query, add an `if not rows:` check that returns early, so the function stops before writing an empty file.\n\nThen press **Save**. **Insert snippet** pastes the whole fixed file.',
        es: 'Abre el script en el editor de práctica. Justo después de la línea que ejecuta la consulta, agrega una validación `if not rows:` que termine antes, para que la función no escriba un archivo vacío.\n\nLuego haz clic en **Guardar**. **Insertar fragmento** pega el archivo completo ya corregido.',
      },
      command: `code ${FILE}`,
      snippet: FIXED,
      hint: {
        en: 'Type `code scripts/export.py`, use "Insert snippet", then Save.',
        es: 'Escribe `code scripts/export.py`, usa "Insertar fragmento" y luego Guardar.',
      },
      check: ({ ev, file }) => ev.kind === 'action' && ev.name === 'editor.save' && /if not rows:/.test(file(FILE) || ''),
      wrong: ({ ev, file }) => (ev.kind === 'action' && ev.name === 'editor.save' && !/if not rows:/.test(file(FILE) || '') ? { en: 'Saved, but the `if not rows:` check is not there yet. Use "Insert snippet".', es: 'Guardado, pero todavía falta la validación `if not rows:`. Usa "Insertar fragmento".' } : null),
      solution: [`code ${FILE}`, { edit: { path: FILE, content: FIXED } }],
    },
    {
      id: 'add',
      title: { en: 'Stage the change', es: 'Prepara el cambio (stage)' },
      body: {
        en: 'From here it is plain Git, the same loop as always. `git add .` stages every change in the folder.',
        es: 'Desde aquí es Git de siempre, el mismo ciclo. `git add .` prepara (stage) todos los cambios de la carpeta.',
      },
      command: 'git add .',
      hint: { en: 'Type `git add .` (with the dot).', es: 'Escribe `git add .` (con el punto).' },
      check: ({ isStaged }) => isStaged(FILE),
      solution: ['git add .'],
    },
    {
      id: 'commit',
      title: { en: 'Commit', es: 'Haz commit' },
      body: {
        en: 'Write a message that says what the change does. In the next steps `gh` reuses it as the pull request title.',
        es: 'Escribe un mensaje que diga qué hace el cambio. En los próximos pasos `gh` lo reutiliza como título del pull request.',
      },
      command: `git commit -m "${MSG}"`,
      hint: {
        en: `Type \`git commit -m "${MSG}"\`.`,
        es: `Escribe \`git commit -m "${MSG}"\`.`,
      },
      check: ({ ev, branch, headCommit }) => ran(ev, 'git commit') && branch() === BR && /if not rows:/.test(headCommit()?.tree[FILE] || ''),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' && ev.code !== 0 ? { en: 'Nothing was committed. Did you stage the file with `git add .` first?', es: 'No se hizo ningún commit. ¿Preparaste el archivo con `git add .` antes?' } : null),
      solution: [`git commit -m "${MSG}"`],
    },
    {
      id: 'push',
      title: { en: 'Push, no -u needed', es: 'Haz push, sin -u' },
      body: {
        en: 'Usually the first push of a new branch needs `git push -u origin <branch>`. Not this time: `gh issue develop` already created the branch on GitHub, and your local branch tracks it. Plain `git push` is enough.',
        es: 'Normalmente el primer push de una rama nueva necesita `git push -u origin <rama>`. Esta vez no: `gh issue develop` ya creó la rama en GitHub y tu rama local la sigue. Basta con `git push`.',
      },
      command: 'git push',
      hint: { en: 'Type `git push`.', es: 'Escribe `git push`.' },
      check: ({ branch, pushedHead, headCommit }) => branch() === BR && pushedHead() && /if not rows:/.test(headCommit()?.tree[FILE] || ''),
      solution: ['git push'],
    },
    {
      id: 'pr',
      title: { en: 'Open the pull request', es: 'Abre el pull request' },
      body: {
        en: '`--fill` takes the title and description from your commits, so there are no questions to answer. The pull request is linked to issue #39 through its branch, so the issue shows it under **Development**.',
        es: '`--fill` toma el título y la descripción de tus commits, así que no hay preguntas que responder. El pull request queda vinculado al issue #39 a través de su rama, y el issue lo muestra en **Development**.',
      },
      command: 'gh pr create --fill',
      hint: {
        en: 'Type `gh pr create --fill`. Without `--fill`, `gh` asks for a title and body.',
        es: 'Escribe `gh pr create --fill`. Sin `--fill`, `gh` te pide un título y una descripción.',
      },
      check: ({ pr }) => pr()?.head === BR && pr()?.state === 'open',
      after: (w, c) => {
        const n = c.pr().number;
        w.server.addReview(REPO, n, { by: 'luis-mora', state: 'APPROVED', body: 'Nice catch. Looks good.' });
      },
      explain: {
        en: 'PR #57 is open, and Luis has already approved it. While you wait for a review:\n\n- `gh pr checks` shows the automated checks (this practice repo has none)\n- `gh pr view --web` opens the PR in the browser\n- `gh browse` opens the repository page',
        es: 'El PR #57 está abierto y Luis ya lo aprobó. Mientras esperas una revisión:\n\n- `gh pr checks` muestra las verificaciones automáticas (este repo de práctica no tiene)\n- `gh pr view --web` abre el PR en el navegador\n- `gh browse` abre la página del repositorio',
      },
      solution: ['gh pr create --fill'],
    },
    {
      id: 'merge',
      title: { en: 'Merge and tidy up', es: 'Haz merge y limpia' },
      body: {
        en: 'The review is in. One command squashes the PR into a single commit on `main`, deletes the branch on GitHub and on your computer, switches you to `main`, and pulls the result.',
        es: 'Ya llegó la revisión. Un solo comando junta (squash) el PR en un único commit sobre `main`, borra la rama en GitHub y en tu computadora, te cambia a `main` y descarga el resultado.',
      },
      command: 'gh pr merge --squash --delete-branch',
      hint: {
        en: 'Type `gh pr merge --squash --delete-branch`. Without a number, `gh` uses the PR of your current branch.',
        es: 'Escribe `gh pr merge --squash --delete-branch`. Sin número, `gh` usa el PR de tu rama actual.',
      },
      check: ({ pr, branch, clean, w, issue }) => {
        const p = pr();
        const issueClosed = issue(39)?.state === 'closed';
        const r = w.repoAt();
        return p?.head === BR && p.state === 'merged' && issueClosed && branch() === 'main' && clean() && r.branches.main === w.server.repo(REPO).branches.main;
      },
      wrong: ({ pr, branch }) => (pr()?.state === 'merged' && branch() !== 'main' ? { en: 'The PR is merged. Now run `git switch main` and `git pull` to bring the result down.', es: 'El PR ya tiene merge. Ahora ejecuta `git switch main` y `git pull` para traer el resultado.' } : null),
      explain: {
        en: 'Merged. Issue #39 closed by itself because the branch was linked to it. The last line of the eight, `git pull`, would now just say `Already up to date.`: `--delete-branch` already pulled `main` for you. On a normal morning, `git pull` on `main` is how you start.',
        es: 'Merge hecho. El issue #39 se cerró solo porque la rama estaba vinculada. La última de las ocho líneas, `git pull`, ahora solo diría `Already up to date.`: `--delete-branch` ya actualizó `main` por ti. En una mañana normal, `git pull` sobre `main` es como empiezas.',
      },
      solution: ['gh pr merge --squash --delete-branch'],
    },
  ],
  outro: {
    en: 'That is the whole workflow: `gh repo clone`, `cd`, `gh issue develop --checkout`, edit, `git add`, `git commit`, `git push`, `gh pr create --fill`, review, `gh pr merge --squash --delete-branch`, `git pull`. Two settings make it smoother:\n\n- `gh config set editor "code --wait"` lets you write PR descriptions in VS Code\n- `gh alias set prs "pr list --author @me"` creates your own shortcut, `gh prs`',
    es: 'Ese es todo el flujo: `gh repo clone`, `cd`, `gh issue develop --checkout`, editar, `git add`, `git commit`, `git push`, `gh pr create --fill`, revisión, `gh pr merge --squash --delete-branch`, `git pull`. Dos ajustes lo hacen más cómodo:\n\n- `gh config set editor "code --wait"` te deja escribir las descripciones de los PR en VS Code\n- `gh alias set prs "pr list --author @me"` crea tu propio atajo, `gh prs`',
  },
};
