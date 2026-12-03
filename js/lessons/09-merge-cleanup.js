// Merge the approved PR on GitHub, pull main, and clean up the finished branch.
import { ran } from '../engine/lesson.js';
import { buildWorld, REPO, BRANCH } from '../sim/fixtures.js';

const PR_URL = `https://github.com/${REPO}/pull/57`;

export default {
  id: 'merge-cleanup',
  chapter: 'loop',
  title: { en: 'Merge, pull, clean up', es: 'Fusionar, traer, limpiar' },
  summary: {
    en: 'Squash and merge your approved pull request, bring main up to date, and delete the finished branch.',
    es: 'Fusiona con squash tu pull request aprobado, actualiza main y borra la rama terminada.',
  },
  minutes: 8,
  setup: ({ os }) => {
    const w = buildWorld('pr', { os });
    w.server.addReview(REPO, 57, { by: 'luis-mora', state: 'APPROVED', body: 'Looks good.' });
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'merge',
      title: { en: 'Squash and merge', es: 'Squash and merge' },
      body: {
        en: 'Luis approved pull request #57, so the **Merge pull request** button is green. The arrow next to it offers three methods:\n\n- **Create a merge commit**: all your commits, plus one extra commit that joins the branches. Use it when you want the full step-by-step history kept.\n- **Squash and merge**: one single commit with all your changes. Most everyday PRs; keeps `main` tidy.\n- **Rebase and merge**: your commits replayed one by one on top of `main`, no joining commit. For teams that prefer a straight-line history.\n\nFollow your team\'s convention. If there is none, squash. Open the arrow, pick **Squash and merge**, then **Confirm**.',
        es: 'Luis aprobó el pull request #57, así que el botón **Merge pull request** está en verde. La flecha a su lado ofrece tres métodos:\n\n- **Create a merge commit**: todos tus commits, más un commit extra que une las ramas. Úsalo si quieres conservar el historial paso a paso.\n- **Squash and merge**: un solo commit con todos tus cambios. Para la mayoría de los PR del día a día; mantiene `main` ordenado.\n- **Rebase and merge**: tus commits repetidos uno a uno encima de `main`, sin commit de unión. Para equipos que prefieren un historial en línea recta.\n\nSigue la convención de tu equipo. Si no hay ninguna, usa squash. Abre la flecha, elige **Squash and merge** y luego **Confirm**.',
      },
      panel: 'github',
      url: PR_URL,
      hint: {
        en: 'In the GitHub panel, on pull request #57, click the arrow next to **Merge pull request**, choose **Squash and merge**, then **Confirm**.',
        es: 'En el panel de GitHub, en el pull request #57, haz clic en la flecha junto a **Merge pull request**, elige **Squash and merge** y luego **Confirm**.',
      },
      check: ({ pr }) => pr(57)?.state === 'merged',
      explain: {
        en: 'Merged. `main` on GitHub now has one new commit with all your changes: "Add monthly revenue query (#57)".',
        es: 'Fusionado. `main` en GitHub ahora tiene un commit nuevo con todos tus cambios: "Add monthly revenue query (#57)".',
      },
      solution: [{ action: 'gh.merge', args: { number: 57, method: 'squash' } }],
    },
    {
      id: 'delete-remote',
      title: { en: 'Delete the branch on GitHub', es: 'Borra la rama en GitHub' },
      body: {
        en: 'The work is on `main` now, so the branch has done its job. Click **Delete branch** on the PR page.',
        es: 'El trabajo ya está en `main`, así que la rama cumplió su función. Haz clic en **Delete branch** en la página del PR.',
      },
      panel: 'github',
      hint: {
        en: 'The **Delete branch** button appears on the PR page right after the merge.',
        es: 'El botón **Delete branch** aparece en la página del PR justo después de fusionar.',
      },
      check: ({ remoteBranch }) => remoteBranch(BRANCH) === undefined,
      explain: {
        en: 'The branch is gone from GitHub. The PR keeps its full history, and your local copy of the branch is still on your computer. You will clean that up in a moment.',
        es: 'La rama ya no está en GitHub. El PR conserva todo su historial, y tu copia local de la rama sigue en tu computadora. La limpiarás en un momento.',
      },
      solution: [{ action: 'gh.deleteBranch', args: { number: 57 } }],
    },
    {
      id: 'issue',
      title: { en: 'Issue #42 closed itself', es: 'El issue #42 se cerró solo' },
      body: {
        en: 'Your PR description said `Closes #42`. Check the issue from the terminal:',
        es: 'La descripción de tu PR decía `Closes #42`. Revisa el issue desde la terminal:',
      },
      command: 'gh issue view 42',
      panel: 'terminal',
      hint: {
        en: 'Type `gh issue view 42`. You can also open the issue in the GitHub panel.',
        es: 'Escribe `gh issue view 42`. También puedes abrir el issue en el panel de GitHub.',
      },
      check: ({ ev, issue }) => issue(42)?.state === 'closed' && (ran(ev, 'gh issue view') || (ev.kind === 'action' && ev.name === 'gh.navigate' && /\/issues\/42(\/|$|\?|#)/.test(ev.args?.url || ''))),
      explain: {
        en: '**Closed**. Linking the PR to the issue closed it on merge, and left a trail from "what was asked" to "what was changed".',
        es: '**Closed** (cerrado). Vincular el PR al issue lo cerró al fusionar, y dejó un rastro desde "lo que se pidió" hasta "lo que se cambió".',
      },
      solution: ['gh issue view 42'],
    },
    {
      id: 'switch',
      title: { en: 'Go back to main', es: 'Vuelve a main' },
      body: {
        en: 'Your local `main` does not know about the merge yet. Switch to it first:',
        es: 'Tu `main` local todavía no sabe nada de la fusión. Primero cámbiate a esa rama:',
      },
      command: 'git switch main',
      hint: { en: 'Type `git switch main`.', es: 'Escribe `git switch main`.' },
      check: ({ branch }) => branch() === 'main',
      solution: ['git switch main'],
    },
    {
      id: 'pull',
      title: { en: 'Pull the merged work', es: 'Trae el trabajo fusionado (pull)' },
      body: {
        en: '`git pull` downloads new commits from GitHub and adds them to your current branch. Everyone on the team does this to receive your work, and you do it to receive theirs.',
        es: '`git pull` descarga los commits nuevos de GitHub y los agrega a tu rama actual. Todo el equipo lo hace para recibir tu trabajo, y tú lo haces para recibir el de ellos.',
      },
      command: 'git pull',
      hint: { en: 'Type `git pull`.', es: 'Escribe `git pull`.' },
      check: ({ branch, pushedHead }) => branch() === 'main' && pushedHead('main'),
      explain: {
        en: '**Fast-forward**: your `main` had no commits of its own, so Git just moved it forward to match GitHub. Make `git pull` on `main` the first thing you do each morning and before starting any new branch.',
        es: '**Fast-forward** (avance rápido): tu `main` no tenía commits propios, así que Git solo lo movió hacia adelante hasta igualar a GitHub. Haz `git pull` en `main` lo primero cada mañana y antes de empezar cualquier rama nueva.',
      },
      solution: ['git pull'],
    },
    {
      id: 'prune',
      title: { en: 'Forget deleted branches', es: 'Olvida las ramas borradas' },
      body: {
        en: 'Your computer still remembers `origin/' + BRANCH + '`, a bookmark of where that branch was on GitHub. `--prune` removes bookmarks for branches that were deleted on GitHub.',
        es: 'Tu computadora todavía recuerda `origin/' + BRANCH + '`, un marcador de dónde estaba esa rama en GitHub. `--prune` (podar) quita los marcadores de ramas que se borraron en GitHub.',
      },
      command: 'git fetch --prune',
      hint: { en: 'Type `git fetch --prune`.', es: 'Escribe `git fetch --prune`.' },
      check: ({ repo, inRepo }) => inRepo() && !repo().remoteRefs['origin/' + BRANCH],
      explain: {
        en: '`- [deleted]` means the bookmark is gone. Your local branch is still there, though.',
        es: '`- [deleted]` significa que el marcador ya no está. Pero tu rama local sigue ahí.',
      },
      solution: ['git fetch --prune'],
    },
    {
      id: 'delete-d',
      title: { en: 'Try the safe delete', es: 'Prueba el borrado seguro' },
      body: {
        en: '`git branch -d` (lowercase) deletes a branch only if Git can see its commits are already in your current branch. Try it. This time Git will refuse, on purpose.',
        es: '`git branch -d` (minúscula) borra una rama solo si Git ve que sus commits ya están en tu rama actual. Pruébalo. Esta vez Git se va a negar, a propósito.',
      },
      command: `git branch -d ${BRANCH}`,
      hint: {
        en: `Type \`git branch -d ${BRANCH}\`. Tab completes the branch name.`,
        es: `Escribe \`git branch -d ${BRANCH}\`. Tab completa el nombre de la rama.`,
      },
      check: ({ ev, repo, inRepo }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'branch' && ev.argv.includes('-d') && ev.code !== 0) || (inRepo() && !(BRANCH in repo().branches)),
      explain: {
        en: '**not fully merged**: squash made a brand-new commit on `main`. Your original commit is not in it, so Git cannot tell your work was merged. (With **Create a merge commit**, `-d` would have just worked.) If the PR shows as merged on GitHub, forcing the delete is safe.',
        es: '**not fully merged** (no está fusionada del todo): squash creó un commit totalmente nuevo en `main`. Tu commit original no está ahí, así que Git no puede saber que tu trabajo se fusionó. (Con **Create a merge commit**, `-d` habría funcionado sin más.) Si el PR aparece como fusionado en GitHub, forzar el borrado es seguro.',
      },
      solution: [`git branch -d ${BRANCH}`],
    },
    {
      id: 'delete-D',
      title: { en: 'Force the delete', es: 'Fuerza el borrado' },
      body: {
        en: 'PR #57 shows as merged, so use capital `-D`, as Git\'s hint suggests:',
        es: 'El PR #57 aparece como fusionado, así que usa `-D` mayúscula, como sugiere la pista de Git:',
      },
      command: `git branch -D ${BRANCH}`,
      hint: {
        en: `Type \`git branch -D ${BRANCH}\` (capital D).`,
        es: `Escribe \`git branch -D ${BRANCH}\` (D mayúscula).`,
      },
      check: ({ repo, inRepo }) => inRepo() && !(BRANCH in repo().branches),
      explain: {
        en: 'Deleted. Only use `-D` when you are sure the work is merged or no longer needed.',
        es: 'Borrada. Usa `-D` solo cuando estés seguro de que el trabajo está fusionado o ya no se necesita.',
      },
      solution: [`git branch -D ${BRANCH}`],
    },
    {
      id: 'log',
      title: { en: 'See your work on main', es: 'Mira tu trabajo en main' },
      body: {
        en: 'Look at the history of `main`:',
        es: 'Mira el historial de `main`:',
      },
      command: 'git log --oneline',
      hint: { en: 'Type `git log --oneline`.', es: 'Escribe `git log --oneline`.' },
      check: ({ ev }) => ran(ev, 'git log'),
      explain: {
        en: 'At the top: **Add monthly revenue query (#57)**, one commit with everything from your branch. The `(#57)` points back to the PR and its review.',
        es: 'Arriba del todo: **Add monthly revenue query (#57)**, un solo commit con todo lo de tu rama. El `(#57)` apunta al PR y a su revisión.',
      },
      solution: ['git log --oneline'],
    },
  ],
  outro: {
    en: 'The task is done from start to finish: issue, branch, commits, pull request, review, merge, and clean up. Your `main` is up to date, so start the next task with a new branch from here.',
    es: 'La tarea está completa de principio a fin: issue, rama, commits, pull request, revisión, fusión y limpieza. Tu `main` está al día, así que empieza la próxima tarea con una rama nueva desde aquí.',
  },
};
