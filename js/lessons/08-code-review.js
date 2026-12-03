// Code review, author side: read the review, fix on the same branch, push, get approved.
import { ran } from '../engine/lesson.js';
import { buildWorld, REPO, MONTHLY_REVENUE, BRANCH } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';
const FIXED = MONTHLY_REVENUE.replace("WHERE o.status = 'paid'\n", "WHERE o.status = 'paid'\n  AND o.status <> 'cancelled'\n");

const viewedPR = (ev) => ran(ev, 'gh pr view') || (ev.kind === 'action' && ev.name === 'gh.navigate' && /\/pull\/57(\/|$|\?|#)/.test(ev.args?.url || ''));

export default {
  id: 'code-review',
  chapter: 'loop',
  title: { en: 'Answer a code review', es: 'Responde a una revisión de código' },
  summary: {
    en: 'Luis asked for a change on your pull request. Fix it on the same branch, push, and get his approval.',
    es: 'Luis pidió un cambio en tu pull request. Corrígelo en la misma rama, haz push y consigue su aprobación.',
  },
  minutes: 7,
  setup: ({ os }) => {
    const w = buildWorld('pr', { os });
    w.server.addReview(REPO, 57, { by: 'luis-mora', state: 'CHANGES_REQUESTED', body: 'Please exclude cancelled orders.' });
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'read',
      title: { en: 'Read the review', es: 'Lee la revisión' },
      body: {
        en: 'Your pull request #57 is open and Luis has reviewed it. A review ends with one of three verdicts: **Comment** (feedback, no decision), **Approve**, or **Request changes**. Many teams protect `main` so nothing is merged without at least one approval.\n\nSee what Luis said from the terminal (or open the PR in the GitHub panel):',
        es: 'Tu pull request #57 está abierto y Luis ya lo revisó. Una revisión (review) termina con uno de tres veredictos: **Comment** (comentarios, sin decisión), **Approve** (aprobar) o **Request changes** (pedir cambios). Muchos equipos protegen `main` para que nada se fusione sin al menos una aprobación.\n\nMira lo que dijo Luis desde la terminal (o abre el PR en el panel de GitHub):',
      },
      command: 'gh pr view 57',
      hint: {
        en: 'Type `gh pr view 57`. Or, in the GitHub panel, click **Pull requests** and then #57.',
        es: 'Escribe `gh pr view 57`. O, en el panel de GitHub, haz clic en **Pull requests** y luego en #57.',
      },
      check: ({ ev }) => viewedPR(ev),
      explain: {
        en: 'Luis **requested changes**: "Please exclude cancelled orders." Until that is addressed, the PR should not be merged.',
        es: 'Luis **pidió cambios**: "Please exclude cancelled orders." (excluye los pedidos cancelados). Hasta que lo resuelvas, el PR no debería fusionarse.',
      },
      solution: ['gh pr view 57'],
    },
    {
      id: 'open',
      title: { en: 'Open the query again', es: 'Abre otra vez la consulta' },
      body: {
        en: `You fix a review on the **same branch**, \`${BRANCH}\`. You are already on it. Open the file:`,
        es: `Un review se corrige en la **misma rama**, \`${BRANCH}\`. Ya estás en ella. Abre el archivo:`,
      },
      command: `code ${FILE}`,
      hint: { en: 'Type `code queries/monthly_revenue.sql`.', es: 'Escribe `code queries/monthly_revenue.sql`.' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'code' && ev.code === 0 && /monthly_revenue\.sql$/.test(ev.argv[1] || ''),
      solution: [`code ${FILE}`],
    },
    {
      id: 'edit',
      title: { en: 'Exclude cancelled orders', es: 'Excluye los pedidos cancelados' },
      body: {
        en: "Add this line right after the `WHERE` line, then **Save**:\n\n`  AND o.status <> 'cancelled'`",
        es: "Agrega esta línea justo después de la línea `WHERE` y haz clic en **Guardar**:\n\n`  AND o.status <> 'cancelled'`",
      },
      snippet: FIXED,
      hint: {
        en: 'Use "Insert snippet" to paste the whole updated query, then Save.',
        es: 'Usa "Insertar fragmento" para pegar la consulta completa actualizada y luego Guardar.',
      },
      check: ({ ev, file }) => ev.kind === 'action' && ev.name === 'editor.save' && /<>\s*'cancelled'/.test(file(FILE) || '') && /o\.status = 'paid'/.test(file(FILE) || ''),
      wrong: ({ ev, file }) => {
        if (ev.kind !== 'action' || ev.name !== 'editor.save') return null;
        const f = file(FILE) || '';
        if (!/<>\s*'cancelled'/.test(f)) return { en: "Saved, but the `AND o.status <> 'cancelled'` line is missing. Use \"Insert snippet\".", es: "Guardado, pero falta la línea `AND o.status <> 'cancelled'`. Usa \"Insertar fragmento\"." };
        return { en: "Keep the `WHERE o.status = 'paid'` line and add the new line below it. Use \"Insert snippet\".", es: "Conserva la línea `WHERE o.status = 'paid'` y agrega la nueva debajo. Usa \"Insertar fragmento\"." };
      },
      solution: [{ edit: { path: FILE, content: FIXED } }],
    },
    {
      id: 'diff',
      title: { en: 'Check your change', es: 'Revisa tu cambio' },
      body: {
        en: '`git diff` shows what changed in your working folder since the last commit. Luis sees the same kind of view in the **Files changed** tab of the PR.',
        es: '`git diff` muestra qué cambió en tu carpeta de trabajo desde el último commit. Luis ve una vista del mismo tipo en la pestaña **Files changed** del PR.',
      },
      command: 'git diff',
      hint: { en: 'Type `git diff`.', es: 'Escribe `git diff`.' },
      check: ({ ev }) => ran(ev, 'git diff'),
      explain: {
        en: 'The line starting with `+` (green) is the one you added. Lines starting with `-` (red) would be removed. One small, clear change: easy to review.',
        es: 'La línea que empieza con `+` (verde) es la que agregaste. Las que empiezan con `-` (rojo) se quitarían. Un cambio pequeño y claro: fácil de revisar.',
      },
      solution: ['git diff'],
    },
    {
      id: 'add',
      title: { en: 'Stage the fix', es: 'Prepara la corrección (stage)' },
      body: {
        en: 'Same loop as always: stage the file you changed.',
        es: 'El mismo ciclo de siempre: prepara (stage) el archivo que cambiaste.',
      },
      command: `git add ${FILE}`,
      hint: { en: 'Type `git add queries/monthly_revenue.sql` (or `git add .`).', es: 'Escribe `git add queries/monthly_revenue.sql` (o `git add .`).' },
      check: ({ isStaged, headCommit }) => isStaged(FILE) || /'cancelled'/.test(headCommit()?.tree[FILE] || ''),
      solution: [`git add ${FILE}`],
    },
    {
      id: 'commit',
      title: { en: 'Commit the fix', es: 'Haz commit de la corrección' },
      body: {
        en: 'Describe what the commit does, not that it answers a review. Anyone reading the history later will thank you.',
        es: 'Describe lo que hace el commit, no que responde a un review. Quien lea el historial después te lo agradecerá.',
      },
      command: 'git commit -m "Exclude cancelled orders from revenue"',
      hint: {
        en: 'Type `git commit -m "Exclude cancelled orders from revenue"`.',
        es: 'Escribe `git commit -m "Exclude cancelled orders from revenue"`.',
      },
      check: ({ headCommit }) => /'cancelled'/.test(headCommit()?.tree[FILE] || ''),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' && !ev.argv.includes('-m') ? { en: 'Add `-m` and your message in quotes.', es: 'Agrega `-m` y tu mensaje entre comillas.' } : null),
      solution: ['git commit -m "Exclude cancelled orders from revenue"'],
    },
    {
      id: 'push',
      title: { en: 'Push to the same branch', es: 'Haz push a la misma rama' },
      body: {
        en: 'The branch already has an upstream, so a plain `git push` is enough. You do **not** open a new pull request.',
        es: 'La rama ya tiene upstream (rama remota asociada), así que basta con `git push`. **No** abres un pull request nuevo.',
      },
      command: 'git push',
      hint: { en: 'Type `git push`.', es: 'Escribe `git push`.' },
      check: ({ pushedHead }) => pushedHead(),
      explain: {
        en: 'Your new commit is on GitHub. Pull request #57 follows the branch, so it picked up the commit by itself. Luis gets notified and takes another look.',
        es: 'Tu commit nuevo ya está en GitHub. El pull request #57 sigue a la rama, así que tomó el commit por sí solo. Luis recibe una notificación y vuelve a revisar.',
      },
      after: (w) => { w.server.addReview(REPO, 57, { by: 'luis-mora', state: 'APPROVED', body: 'Looks good.' }); },
      solution: ['git push'],
    },
    {
      id: 'approved',
      title: { en: 'See the approval', es: 'Mira la aprobación' },
      body: {
        en: 'Luis reviewed the PR again. Check what he said, in the terminal or in the GitHub panel:',
        es: 'Luis revisó el PR otra vez. Mira lo que dijo, en la terminal o en el panel de GitHub:',
      },
      command: 'gh pr view 57',
      hint: {
        en: 'Type `gh pr view 57`, or open pull request #57 in the GitHub panel.',
        es: 'Escribe `gh pr view 57`, o abre el pull request #57 en el panel de GitHub.',
      },
      check: ({ ev, pr }) => viewedPR(ev) && pr(57)?.reviews.some((r) => r.state === 'APPROVED'),
      explain: {
        en: 'The PR now has **2 commits** and Luis **approved** it: "Looks good." New commits on the same branch update the PR by themselves, so the whole conversation stays on one page.',
        es: 'El PR ahora tiene **2 commits** y Luis lo **aprobó**: "Looks good." Los commits nuevos en la misma rama actualizan el PR solos, así toda la conversación queda en una sola página.',
      },
      solution: ['gh pr view 57'],
    },
  ],
  outro: {
    en: 'That is the review loop: read the feedback, fix it on the same branch, commit, push, and the PR updates itself. On GitHub you can also reply to each comment or click **Resolve conversation**.\n\n**Review manners:** comment on the code, never the person. Say what you would change and why. As an author, a requested change is a normal part of the process and nothing to take personally.\n\nNext: merge the pull request and clean up.',
    es: 'Ese es el ciclo de revisión: lees los comentarios, corriges en la misma rama, haces commit y push, y el PR se actualiza solo. En GitHub también puedes responder cada comentario o hacer clic en **Resolve conversation**.\n\n**Buenas prácticas al revisar código:** comenta el código, nunca a la persona. Di qué cambiarías y por qué. Como autor, que te pidan un cambio es parte normal del proceso y no es nada personal.\n\nLo siguiente: fusionar (merge) el pull request y limpiar.',
  },
};
