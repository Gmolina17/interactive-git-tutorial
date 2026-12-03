// Reviewing a teammate's pull request from the terminal (PDF page 14 "If you're the reviewer", chapter 6 page 19).
import { ran } from '../engine/lesson.js';
import { buildWorld, REPO, FILES } from '../sim/fixtures.js';

const BR = '39-export-fails-on-empty-months';
const FILE = 'scripts/export.py';
const PR = 57;
const ASK = 'Please also log a warning when a month is skipped.';
const RUN_LINE = '    rows = run_query(open(query_file).read())\n';
const LUIS_V1 = FILES[FILE].replace(RUN_LINE, RUN_LINE + '    if not rows:\n        return\n');
const LUIS_V2 = FILES[FILE]
  .replace('import csv\n', 'import csv\nimport logging\n')
  .replace(RUN_LINE, RUN_LINE + '    if not rows:\n        logging.warning("No orders for %s, export skipped", query_file)\n        return\n');

const myLast = (p) => [...(p?.reviews || [])].reverse().find((r) => r.by === 'ana-rojas');

export default {
  id: 'reviewer',
  chapter: 'cli',
  title: { en: 'Reviewing a pull request', es: 'Revisar un pull request' },
  summary: {
    en: 'Luis asked you to review his fix for issue #39: try it locally, request a change, then approve.',
    es: 'Luis te pidió revisar su arreglo del issue #39: pruébalo en tu computadora, pide un cambio y luego apruébalo.',
  },
  minutes: 8,
  setup: ({ os }) => {
    const w = buildWorld('cloned', { os });
    const srv = w.server.repo(REPO);
    srv.branches[BR] = srv.branches.main;
    w.server.teammateCommit(REPO, BR, { author: 'luis-mora', message: 'Skip export when a month has no orders', changes: { [FILE]: LUIS_V1 } });
    w.server.createPull(REPO, { head: BR, base: 'main', title: 'Skip export when a month has no orders', body: 'Fixes #39', author: 'luis-mora', reviewers: ['ana-rojas'] });
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'status',
      title: { en: 'What is waiting on you?', es: '¿Qué te está esperando?' },
      body: {
        en: 'This time you are the reviewer. Luis fixed issue #39 and asked you to look at his pull request.\n\n`gh pr status` shows your own PRs and the ones **requesting a code review from you**.',
        es: 'Esta vez tú haces la revisión. Luis arregló el issue #39 y te pidió revisar su pull request.\n\n`gh pr status` muestra tus propios PR y los que **te piden una revisión de código**.',
      },
      command: 'gh pr status',
      hint: { en: 'Type `gh pr status`.', es: 'Escribe `gh pr status`.' },
      check: ({ ev }) => ran(ev, 'gh pr status'),
      explain: {
        en: `PR #${PR} is under **Requesting a code review from you**.`,
        es: `El PR #${PR} aparece en **Requesting a code review from you** (te piden una revisión).`,
      },
      solution: ['gh pr status'],
    },
    {
      id: 'checkout',
      title: { en: "Get Luis's branch", es: 'Trae la rama de Luis' },
      body: {
        en: "Reading code is good; running it is better. `gh pr checkout` downloads the PR's branch and switches you to it, so you can try the change on your own computer.",
        es: 'Leer el código está bien; ejecutarlo es mejor. `gh pr checkout` descarga la rama del PR y te cambia a ella, para que pruebes el cambio en tu computadora.',
      },
      command: `gh pr checkout ${PR}`,
      hint: { en: `Type \`gh pr checkout ${PR}\`.`, es: `Escribe \`gh pr checkout ${PR}\`.` },
      check: ({ branch }) => branch() === BR,
      explain: {
        en: `You are now on \`${BR}\`, with Luis's commit in your working folder. You never had to type the branch name.`,
        es: `Ahora estás en \`${BR}\`, con el commit de Luis en tu carpeta de trabajo. No tuviste que escribir el nombre de la rama.`,
      },
      solution: [`gh pr checkout ${PR}`],
    },
    {
      id: 'diff',
      title: { en: 'Read the changes', es: 'Lee los cambios' },
      body: {
        en: '`gh pr diff` shows exactly what the PR changes. Lines starting with `+` (green) were added, lines starting with `-` (red) were removed.\n\nIn the GitHub panel this is the **Files changed** tab of the PR.',
        es: '`gh pr diff` muestra exactamente qué cambia el PR. Las líneas que empiezan con `+` (verde) se agregaron, las que empiezan con `-` (rojo) se quitaron.\n\nEn el panel de GitHub esto es la pestaña **Files changed** del PR.',
      },
      command: `gh pr diff ${PR}`,
      hint: { en: `Type \`gh pr diff ${PR}\`.`, es: `Escribe \`gh pr diff ${PR}\`.` },
      check: ({ ev }) => ran(ev, 'gh pr diff'),
      explain: {
        en: 'Two new lines: when there are no rows, the function returns before writing a file. It works, but someone running the report would never know a month was skipped.',
        es: 'Dos líneas nuevas: si no hay filas, la función termina antes de escribir el archivo. Funciona, pero quien ejecute el reporte nunca sabría que se saltó un mes.',
      },
      solution: [`gh pr diff ${PR}`],
    },
    {
      id: 'request',
      title: { en: 'Request a change', es: 'Pide un cambio' },
      body: {
        en: 'A review ends in one of three ways: **approve**, **request changes**, or just **comment**. Ask Luis for a warning in the log.\n\n**Review manners:** comment on the code, never the person. Say what you would change and why. When you are the author, a requested change is a normal part of the process, nothing personal.',
        es: 'Una revisión termina de una de tres formas: **aprobar**, **pedir cambios** o solo **comentar**. Pídele a Luis que registre una advertencia en el log cuando se salte un mes.\n\n**Buenas prácticas al revisar:** comenta sobre el código, nunca sobre la persona. Di qué cambiarías y por qué. Cuando eres el autor, que te pidan un cambio es parte normal del proceso, nada personal.',
      },
      command: `gh pr review ${PR} --request-changes --body "${ASK}"`,
      hint: {
        en: `Type \`gh pr review ${PR} --request-changes --body "${ASK}"\`. The body is required when you request changes.`,
        es: `Escribe \`gh pr review ${PR} --request-changes --body "${ASK}"\`. El texto (--body) es obligatorio cuando pides cambios.`,
      },
      check: ({ pr }) => myLast(pr(PR))?.state === 'CHANGES_REQUESTED',
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'gh' && ev.argv[1] === 'pr' && ev.argv[2] === 'review' && ev.code !== 0 ? { en: 'Add `--request-changes` and a message in quotes after `--body`.', es: 'Agrega `--request-changes` y un mensaje entre comillas después de `--body`.' } : null),
      after: (w) => {
        w.server.teammateCommit(REPO, BR, { author: 'luis-mora', message: 'Log a warning when a month is skipped', changes: { [FILE]: LUIS_V2 } });
        w.server.addComment(REPO, PR, { by: 'luis-mora', body: 'Good point, added a warning. Can you take another look?' });
      },
      explain: {
        en: 'You can do the same in the GitHub panel: open the PR, go to **Files changed**, click **Review changes**, write a summary, pick **Request changes** and submit.\n\nLuis already pushed a fix to his branch and left a comment asking for another look.',
        es: 'Puedes hacer lo mismo en el panel de GitHub: abre el PR, ve a **Files changed**, haz clic en **Review changes**, escribe un resumen, elige **Request changes** y envía.\n\nLuis ya subió un arreglo a su rama y dejó un comentario pidiendo que vuelvas a mirar.',
      },
      solution: [`gh pr review ${PR} --request-changes --body "${ASK}"`],
    },
    {
      id: 'pull',
      title: { en: "Pull Luis's fix", es: 'Trae el arreglo de Luis' },
      body: {
        en: "You are still on Luis's branch, and it tracks the branch on GitHub. A plain `git pull` brings down his new commit.",
        es: 'Sigues en la rama de Luis, y esa rama sigue a la de GitHub. Un simple `git pull` trae su commit nuevo.',
      },
      command: 'git pull',
      hint: { en: 'Type `git pull`.', es: 'Escribe `git pull`.' },
      check: ({ w, branch, remoteBranch }) => branch() === BR && w.repoAt().branches[BR] === remoteBranch(BR),
      explain: {
        en: '`scripts/export.py` now logs a warning before skipping. `gh pr diff 57` would show the new line too.',
        es: '`scripts/export.py` ahora registra una advertencia antes de saltar el mes. `gh pr diff 57` también mostraría la línea nueva.',
      },
      solution: ['git pull'],
    },
    {
      id: 'approve',
      title: { en: 'Approve', es: 'Aprueba' },
      body: {
        en: 'The change is what you asked for. Approve the PR. Your approval replaces your earlier "request changes", and Luis can merge.',
        es: 'El cambio es lo que pediste. Aprueba el PR. Tu aprobación reemplaza tu "request changes" anterior, y Luis ya puede hacer merge.',
      },
      command: `gh pr review ${PR} --approve --body "Looks good."`,
      hint: {
        en: `Type \`gh pr review ${PR} --approve --body "Looks good."\`. In the panel: **Review changes** → **Approve**.`,
        es: `Escribe \`gh pr review ${PR} --approve --body "Looks good."\`. En el panel: **Review changes** → **Approve**.`,
      },
      check: ({ pr }) => myLast(pr(PR))?.state === 'APPROVED',
      solution: [`gh pr review ${PR} --approve --body "Looks good."`],
    },
    {
      id: 'main',
      title: { en: 'Back to main', es: 'De vuelta a main' },
      body: {
        en: "The review is done. Switch back to `main` so your own next task does not start from Luis's branch.",
        es: 'La revisión terminó. Vuelve a `main` para que tu próxima tarea no empiece desde la rama de Luis.',
      },
      command: 'git switch main',
      hint: { en: 'Type `git switch main`.', es: 'Escribe `git switch main`.' },
      check: ({ branch }) => branch() === 'main',
      solution: ['git switch main'],
    },
    {
      id: 'alias',
      title: { en: 'Make your own shortcut', es: 'Crea tu propio atajo' },
      body: {
        en: '`gh` can be configured once and remembered. Two settings worth knowing:\n\n- `gh config set editor "code --wait"` writes PR descriptions and review comments in VS Code\n- `gh alias set` gives a long command a short name\n\nCreate `gh prs`, a shortcut for "my pull requests":',
        es: '`gh` se configura una vez y lo recuerda. Dos ajustes que vale la pena conocer:\n\n- `gh config set editor "code --wait"` escribe las descripciones de PR y los comentarios de revisión en VS Code\n- `gh alias set` le da un nombre corto a un comando largo\n\nCrea `gh prs`, un atajo para "mis pull requests":',
      },
      command: 'gh alias set prs "pr list --author @me"',
      hint: {
        en: 'Type `gh alias set prs "pr list --author @me"`, with the quotes.',
        es: 'Escribe `gh alias set prs "pr list --author @me"`, con las comillas.',
      },
      check: ({ w }) => /pr list/.test(w.gh.aliases.prs || ''),
      solution: ['gh alias set prs "pr list --author @me"'],
    },
    {
      id: 'prs',
      title: { en: 'Use it', es: 'Úsalo' },
      body: {
        en: 'Now run your new command.',
        es: 'Ahora ejecuta tu comando nuevo.',
      },
      command: 'gh prs',
      hint: { en: 'Type `gh prs`.', es: 'Escribe `gh prs`.' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'gh' && ev.code === 0 && ev.argv[1] === 'prs',
      explain: {
        en: `It is empty: PR #${PR} belongs to Luis, and you have no open PRs of your own right now. \`@me\` always means whoever is signed in.`,
        es: `Está vacío: el PR #${PR} es de Luis, y ahora mismo no tienes PR abiertos tuyos. \`@me\` siempre significa quien inició sesión.`,
      },
      solution: ['gh prs'],
    },
  ],
  outro: {
    en: 'You reviewed a pull request from start to finish: `gh pr status`, `gh pr checkout`, `gh pr diff`, `gh pr review --request-changes`, `git pull`, `gh pr review --approve`. Everything here also works in the GitHub panel under **Files changed** → **Review changes**. Comment on the code, never the person.',
    es: 'Revisaste un pull request de principio a fin: `gh pr status`, `gh pr checkout`, `gh pr diff`, `gh pr review --request-changes`, `git pull`, `gh pr review --approve`. Todo esto también funciona en el panel de GitHub, en **Files changed** → **Review changes**. Comenta sobre el código, nunca sobre la persona.',
  },
};
