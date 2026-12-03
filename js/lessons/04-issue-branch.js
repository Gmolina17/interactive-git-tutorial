// Pick issue #42 and start a branch for it from an up-to-date main (guide pages 6, 11-12).
import { ran } from '../engine/lesson.js';
import { buildWorld, REPO, BRANCH, FILES } from '../sim/fixtures.js';

export default {
  id: 'issue-branch',
  chapter: 'loop',
  title: { en: 'Pick an issue, start a branch', es: 'Elige un issue y crea una rama' },
  summary: {
    en: 'Find issue #42, update main, and create your own branch to work on it.',
    es: 'Encuentra el issue #42, actualiza main y crea tu propia rama para trabajar en él.',
  },
  minutes: 6,
  stage: 'cloned',
  // Since Ana cloned, Luis pushed one commit to main, so `git pull` has something to bring down.
  setup: ({ os }) => {
    const w = buildWorld('cloned', { os });
    w.server.teammateCommit(REPO, 'main', {
      author: 'luis-mora',
      message: 'Add naming rule to README',
      changes: { 'README.md': FILES['README.md'] + '\nName each query file after what it returns, in snake_case: `monthly_revenue.sql`.\n' },
    });
    w.log = [];
    return w;
  },
  steps: [
    {
      id: 'list',
      title: { en: 'See the open issues', es: 'Mira los issues abiertos' },
      body: {
        en: 'Work on a team starts from an **issue**: a numbered task on GitHub (a bug, a request). You are inside `sales-reports`, which you cloned earlier.\n\nList the open issues from the terminal with the GitHub CLI:',
        es: 'En un equipo, el trabajo empieza con un **issue**: una tarea numerada en GitHub (un error, un pedido). Estás dentro de `sales-reports`, que clonaste antes.\n\nLista los issues abiertos desde la terminal con GitHub CLI:',
      },
      command: 'gh issue list',
      hint: { en: 'Type `gh issue list`.', es: 'Escribe `gh issue list`.' },
      explain: {
        en: 'Two open issues. **#42** is yours: Luis asked for a monthly revenue query. On GitHub you would see the same list under the **Issues** tab.',
        es: 'Hay dos issues abiertos. El **#42** es tuyo: Luis pidió una consulta de ingresos mensuales. En GitHub verías la misma lista en la pestaña **Issues**.',
      },
      check: ({ ev }) => ran(ev, 'gh issue list'),
      solution: ['gh issue list'],
    },
    {
      id: 'view',
      title: { en: 'Read issue #42', es: 'Lee el issue #42' },
      body: {
        en: 'Before writing anything, read what was asked. Open the issue by its number:',
        es: 'Antes de escribir nada, lee lo que te pidieron. Abre el issue por su número:',
      },
      command: 'gh issue view 42',
      hint: { en: 'Type `gh issue view 42`.', es: 'Escribe `gh issue view 42`.' },
      explain: {
        en: 'Revenue per month for 2026, paid orders only, one row per month. It is assigned to you (`ana-rojas`). Keep the number **42**: it goes in your branch name and later in your pull request.',
        es: 'Ingresos por mes de 2026, solo pedidos pagados, una fila por mes. Está asignado a ti (`ana-rojas`). Recuerda el número **42**: va en el nombre de tu rama y después en tu pull request.',
      },
      check: ({ ev }) => ran(ev, 'gh issue view 42'),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'gh' && ev.argv[1] === 'issue' && ev.argv[2] === 'view' && ev.argv[3] !== '42' ? { en: 'That is another issue. Your task is number 42: `gh issue view 42`.', es: 'Ese es otro issue. Tu tarea es la número 42: `gh issue view 42`.' } : null),
      solution: ['gh issue view 42'],
    },
    {
      id: 'main',
      title: { en: 'Go to main', es: 'Ve a main' },
      body: {
        en: 'A **branch** is a separate line of work. `main` is the shared line that should always work. Every new task starts from `main`, so switch to it first.\n\nYou are probably on `main` already. Do it anyway: it is a habit that saves you from building on top of the wrong branch.',
        es: 'Una **rama** (branch) es una línea de trabajo separada. `main` es la línea compartida que siempre debe funcionar. Cada tarea nueva empieza desde `main`, así que primero cámbiate a ella.\n\nSeguramente ya estás en `main`. Hazlo igual: es un hábito que evita que construyas encima de la rama equivocada.',
      },
      command: 'git switch main',
      hint: { en: 'Type `git switch main`.', es: 'Escribe `git switch main`.' },
      explain: {
        en: '"Already on \'main\'": nothing to do, which is fine. It also says your branch is **up to date with \'origin/main\'**, but that only compares with what your computer last heard from GitHub. It does not go and ask. The next step does.',
        es: '"Already on \'main\'" (ya estás en main): no había nada que hacer, y está bien. También dice que tu rama está **up to date with \'origin/main\'** (al día), pero eso solo compara con lo último que tu computadora supo de GitHub. No va a preguntar. El siguiente paso sí.',
      },
      check: ({ ev, branch }) => (ran(ev, 'git switch main') || ran(ev, 'git checkout main')) && branch() === 'main',
      solution: ['git switch main'],
    },
    {
      id: 'pull',
      title: { en: 'Bring main up to date', es: 'Actualiza main' },
      body: {
        en: 'Your teammates keep merging work into `main` on GitHub. `git pull` downloads the commits you do not have yet and adds them to your `main`.\n\nAlways pull before you create a branch, so your work starts from the latest version.',
        es: 'Tus compañeros siguen integrando trabajo en `main` en GitHub. `git pull` descarga los commits que todavía no tienes y los agrega a tu `main`.\n\nHaz siempre pull antes de crear una rama, para que tu trabajo empiece desde la versión más reciente.',
      },
      command: 'git pull',
      hint: { en: 'Type `git pull` while on `main`.', es: 'Escribe `git pull` estando en `main`.' },
      explain: {
        en: 'Luis had pushed a commit to `main` after you cloned (**Add naming rule to README**). Git downloaded it and did a **Fast-forward**: your `main` simply moved ahead to match GitHub, no merge needed.\n\nIf nobody had pushed anything, Git would print `Already up to date.` and that is also a good result: it means you were already current.',
        es: 'Luis había subido un commit a `main` después de que clonaste (**Add naming rule to README**). Git lo descargó e hizo un **Fast-forward** (avance rápido): tu `main` simplemente se movió hacia adelante hasta igualar a GitHub, sin necesidad de fusionar.\n\nSi nadie hubiera subido nada, Git mostraría `Already up to date.` (ya está al día), y eso también es un buen resultado: significa que ya estabas al día.',
      },
      check: ({ repo, remoteBranch, branch }) => branch() === 'main' && !!repo() && repo().branches.main === remoteBranch('main'),
      solution: ['git pull'],
    },
    {
      id: 'create',
      title: { en: 'Create your branch', es: 'Crea tu rama' },
      body: {
        en: `Now create a branch for issue #42 and switch to it in one command. \`-c\` means "create". The name starts with the issue number, then a few words about the task:`,
        es: `Ahora crea una rama para el issue #42 y cámbiate a ella con un solo comando. \`-c\` significa "crear" (create). El nombre empieza con el número del issue y luego unas palabras sobre la tarea:`,
      },
      command: `git switch -c ${BRANCH}`,
      hint: {
        en: `Type \`git switch -c ${BRANCH}\`. Older tutorials write \`git checkout -b\`: it does the same thing.`,
        es: `Escribe \`git switch -c ${BRANCH}\`. Los tutoriales antiguos usan \`git checkout -b\`: hace lo mismo.`,
      },
      explain: {
        en: 'This is **option C** from the guide: create the branch yourself. There are two other ways to start a branch for an issue:\n\n- **Option A**: `gh issue develop 42 --checkout` creates the branch on GitHub, links it to the issue and switches you to it.\n- **Option B**: on the issue page, in the right sidebar under **Development**, click **Create a branch**, then run `git fetch origin` and `git switch` to it.\n\nThe number in the name is a useful convention, but it **links nothing by itself**. With option C the link comes later, when you write `Closes #42` in the pull request description.',
        es: 'Esta es la **opción C** de la guía: crear la rama tú misma. Hay otras dos formas de empezar una rama para un issue:\n\n- **Opción A**: `gh issue develop 42 --checkout` crea la rama en GitHub, la vincula al issue y te cambia a ella.\n- **Opción B**: en la página del issue, en la barra lateral derecha bajo **Development**, haz clic en **Create a branch**; luego ejecuta `git fetch origin` y `git switch` a esa rama.\n\nEl número en el nombre es una convención útil, pero **no vincula nada por sí solo**. Con la opción C el vínculo llega después, cuando escribes `Closes #42` en la descripción del pull request.',
      },
      check: ({ branch }) => branch() === BRANCH,
      wrong: ({ ev, branch }) => {
        if (ev.kind !== 'cmd' || ev.tool !== 'git') return null;
        if (ev.sub === 'switch' && ev.code !== 0 && !ev.argv.includes('-c')) return { en: 'That branch does not exist yet. Add `-c` to create it: `git switch -c ' + BRANCH + '`.', es: 'Esa rama todavía no existe. Agrega `-c` para crearla: `git switch -c ' + BRANCH + '`.' };
        if (branch() && branch() !== 'main' && branch() !== BRANCH) return { en: `You are on \`${branch()}\`. For this course use the exact name \`${BRANCH}\`: run \`git switch main\` and try again.`, es: `Estás en \`${branch()}\`. En este curso usa el nombre exacto \`${BRANCH}\`: ejecuta \`git switch main\` e inténtalo otra vez.` };
        return null;
      },
      solution: [`git switch -c ${BRANCH}`],
    },
    {
      id: 'branches',
      title: { en: 'List your branches', es: 'Lista tus ramas' },
      body: {
        en: '`git branch` with nothing after it lists the branches on your computer.',
        es: '`git branch` sin nada más lista las ramas que hay en tu computadora.',
      },
      command: 'git branch',
      hint: { en: 'Type `git branch` and nothing else (a name after it would create a new branch).', es: 'Escribe `git branch` y nada más (un nombre después crearía una rama nueva).' },
      explain: {
        en: 'Two branches: `main` and yours. The `*` marks the one you are on now. Both point at the same commit for the moment: your branch only starts to differ when you commit on it.',
        es: 'Dos ramas: `main` y la tuya. El `*` marca en cuál estás ahora. Por el momento las dos apuntan al mismo commit: tu rama empieza a diferenciarse cuando haces commit en ella.',
      },
      check: ({ ev }) => ran(ev, 'git branch') && !ev.argv.slice(2).some((a) => !a.startsWith('-')),
      solution: ['git branch'],
    },
    {
      id: 'status',
      title: { en: 'Confirm with git status', es: 'Confírmalo con git status' },
      body: {
        en: 'Make it a reflex: before you start editing, run `git status` to see where you are.',
        es: 'Conviértelo en un reflejo: antes de empezar a editar, ejecuta `git status` para ver dónde estás.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      explain: {
        en: '`On branch 42-add-monthly-revenue-query` and a clean working tree. There is no "Your branch is up to date with…" line: a branch made with `git switch -c` exists only on your computer, so there is nothing on GitHub to compare it with yet. GitHub will learn about it when you **push**. (Option A creates the branch on GitHub first, so there you would see that line.)',
        es: '`On branch 42-add-monthly-revenue-query` y la carpeta de trabajo limpia. No aparece la línea "Your branch is up to date with…": una rama creada con `git switch -c` solo existe en tu computadora, así que todavía no hay nada en GitHub con qué compararla. GitHub se enterará cuando hagas **push**. (La opción A crea la rama primero en GitHub, así que ahí sí verías esa línea.)',
      },
      check: ({ ev, branch }) => ran(ev, 'git status') && branch() === BRANCH,
      solution: ['git status'],
    },
  ],
  outro: {
    en: 'You picked issue #42, updated `main` with `git pull`, and created your branch from it. From now on your commits go to this branch, and `main` stays untouched until your work is reviewed and merged.',
    es: 'Elegiste el issue #42, actualizaste `main` con `git pull` y creaste tu rama a partir de ella. Desde ahora tus commits van a esta rama, y `main` queda intacta hasta que tu trabajo se revise y se integre.',
  },
};
