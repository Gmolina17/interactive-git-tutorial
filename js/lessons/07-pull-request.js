// Open pull request #57 for issue #42 in the GitHub panel (guide page 7, PR concept; page 13, step 6).
import { ran } from '../engine/lesson.js';
import { BRANCH, REPO } from '../sim/fixtures.js';

const GH = `https://github.com/${REPO}`;
const isRepoPage = (url) => new RegExp(`^${GH.replace(/\./g, '\\.')}/?$`).test(url || '');

export default {
  id: 'pull-request',
  chapter: 'loop',
  title: { en: 'Open a pull request', es: 'Abre un pull request' },
  summary: {
    en: 'Ask the team to review your branch and merge it into main, linked to issue #42.',
    es: 'Pídele al equipo que revise tu rama y la integre en main, vinculada al issue #42.',
  },
  minutes: 7,
  stage: 'pushed',
  steps: [
    {
      id: 'repo',
      title: { en: 'Find the yellow banner', es: 'Encuentra el aviso amarillo' },
      body: {
        en: `Your branch \`${BRANCH}\` is on GitHub. Now you ask for it to be merged into \`main\` with a **pull request** (PR): a page on GitHub that says "I'd like the commits on my branch merged into main. Please look at them first."\n\nThe name is historical: you ask the project to *pull* your changes in. It has little to do with the \`git pull\` command.\n\nOpen the repository page and find the yellow banner with **Compare & pull request**. Don\'t click it yet: that is the next step.`,
        es: `Tu rama \`${BRANCH}\` está en GitHub. Ahora pides que se integre en \`main\` con un **pull request** (PR, solicitud de integración): una página en GitHub que dice "Me gustaría que los commits de mi rama se integren en main. Por favor, revísenlos primero".\n\nEl nombre es histórico: le pides al proyecto que *jale* (pull) tus cambios. Tiene poco que ver con el comando \`git pull\`.\n\nAbre la página del repositorio y busca el aviso amarillo con **Compare & pull request**. Todavía no hagas clic: eso es el siguiente paso.`,
      },
      panel: 'github',
      url: GH,
      command: 'gh browse',
      hint: {
        en: 'Type `gh browse` in the terminal, or click the **Code** tab in the GitHub panel.',
        es: 'Escribe `gh browse` en la terminal, o haz clic en la pestaña **Code** del panel de GitHub.',
      },
      check: ({ ev }) => ran(ev, 'gh browse') || (ev.kind === 'action' && ev.name === 'gh.navigate' && isRepoPage(ev.args?.url)),
      solution: ['gh browse'],
    },
    {
      id: 'compare',
      title: { en: 'Click Compare & pull request', es: 'Haz clic en Compare & pull request' },
      body: {
        en: 'Click **Compare & pull request** in the yellow banner. GitHub opens the compare page: your branch on one side, `main` on the other, and a form for the PR.',
        es: 'Haz clic en **Compare & pull request** en el aviso amarillo. GitHub abre la página de comparación: tu rama de un lado, `main` del otro, y un formulario para el PR.',
      },
      panel: 'github',
      hint: {
        en: 'The button is in the yellow banner at the top of the repository page. From the terminal, `gh pr create --web` opens the same page.',
        es: 'El botón está en el aviso amarillo arriba de la página del repositorio. Desde la terminal, `gh pr create --web` abre la misma página.',
      },
      explain: {
        en: `At the top, check the two branches: **base: main** ← **compare: ${BRANCH}**. Base is where the changes go; compare is where they come from. On real GitHub, the commits and files that would be merged are listed below the form.`,
        es: `Arriba, revisa las dos ramas: **base: main** ← **compare: ${BRANCH}**. Base es adonde van los cambios; compare es de donde vienen. En GitHub real, los commits y archivos que se integrarían aparecen debajo del formulario.`,
      },
      check: ({ url }) => /\/compare\//.test(url() || ''),
      solution: [{ action: 'gh.navigate', args: { url: `${GH}/compare/main...${BRANCH}?expand=1` } }],
    },
    {
      id: 'create',
      title: { en: 'Fill in the PR and create it', es: 'Completa el PR y créalo' },
      body: {
        en: 'Fill in the form:\n\n- **Title**: `Add monthly revenue query`\n- **Description**: what changed and how to test it, plus the line `Closes #42`\n- **Reviewers** (right sidebar): `luis-mora`\n\nThen click **Create pull request**.\n\n`Closes #42` is what links the PR to the issue: when the PR is merged, GitHub closes issue #42 for you. `Fixes #42` and `Resolves #42` work too.',
        es: 'Completa el formulario:\n\n- **Title** (título): `Add monthly revenue query`\n- **Description** (descripción): qué cambió y cómo probarlo, más la línea `Closes #42`\n- **Reviewers** (revisores, barra lateral derecha): `luis-mora`\n\nLuego haz clic en **Create pull request**.\n\n`Closes #42` es lo que vincula el PR con el issue: cuando el PR se integre, GitHub cerrará el issue #42 por ti. `Fixes #42` y `Resolves #42` también funcionan.',
      },
      panel: 'github',
      hint: {
        en: 'Make sure the description contains `Closes #42` exactly (with the `#`), and pick `luis-mora` under Reviewers before you click **Create pull request**.',
        es: 'Asegúrate de que la descripción tenga exactamente `Closes #42` (con el `#`), y elige a `luis-mora` en Reviewers antes de hacer clic en **Create pull request**.',
      },
      explain: {
        en: 'Pull request **#57** is open and linked to issue #42. On real GitHub, the issue page lists it under **Development**.\n\nThe same from the terminal:\n\n`gh pr create --title "Add monthly revenue query" --body "Adds queries/monthly_revenue.sql. Closes #42" --reviewer luis-mora`\n\nNot finished but want early feedback? Create a **draft**: `gh pr create --draft`, or the dropdown arrow next to **Create pull request**. A draft cannot be merged until you mark it ready.',
        es: 'El pull request **#57** está abierto y vinculado al issue #42. En GitHub real, la página del issue lo muestra en **Development**.\n\nLo mismo desde la terminal:\n\n`gh pr create --title "Add monthly revenue query" --body "Adds queries/monthly_revenue.sql. Closes #42" --reviewer luis-mora`\n\n¿No terminaste pero quieres comentarios pronto? Crea un **borrador** (draft): `gh pr create --draft`, o la flecha junto a **Create pull request**. Un borrador no se puede integrar hasta que lo marques como listo.',
      },
      check: ({ pr }) => pr(57)?.state === 'open' && pr(57).head === BRANCH && pr(57).linkedIssues.includes(42),
      wrong: ({ pr }) => (pr(57) && !pr(57).linkedIssues.includes(42)
        ? {
          en: 'The PR was created, but its description has no `Closes #42`, so it is not linked to the issue and merging it would leave #42 open. On real GitHub you would click **…** → **Edit** on the description and add the line. This practice panel cannot edit a description, so restart the lesson and include `Closes #42` this time.',
          es: 'El PR se creó, pero su descripción no tiene `Closes #42`, así que no está vinculado al issue y al integrarlo el #42 quedaría abierto. En GitHub real harías clic en **…** → **Edit** sobre la descripción y agregarías la línea. Este panel de práctica no puede editar la descripción, así que reinicia la lección e incluye `Closes #42` esta vez.',
        }
        : null),
      solution: [{ action: 'gh.createPR', args: { head: BRANCH, base: 'main', title: 'Add monthly revenue query', body: 'Adds queries/monthly_revenue.sql.\n\nCloses #42', reviewers: ['luis-mora'] } }],
    },
    {
      id: 'files',
      title: { en: 'Open Files changed', es: 'Abre Files changed' },
      body: {
        en: 'You are on the PR page. It has three tabs: **Conversation**, **Commits** and **Files changed**. Click **Files changed**: this is what Luis will read, line by line.',
        es: 'Estás en la página del PR. Tiene tres pestañas: **Conversation** (conversación), **Commits** y **Files changed** (archivos cambiados). Haz clic en **Files changed**: esto es lo que Luis va a leer, línea por línea.',
      },
      panel: 'github',
      url: `${GH}/pull/57`,
      hint: {
        en: 'Click the **Files changed** tab under the PR title.',
        es: 'Haz clic en la pestaña **Files changed** debajo del título del PR.',
      },
      explain: {
        en: 'Every added line is green with a `+`. Removed lines would be red with a `-`. Reviewers can click any line to leave a comment on it.',
        es: 'Cada línea agregada aparece en verde con un `+`. Las líneas eliminadas aparecerían en rojo con un `-`. Los revisores pueden hacer clic en cualquier línea para dejar un comentario.',
      },
      check: ({ url }) => /\/pull\/57\/files\/?$/.test(url() || ''),
      solution: [{ action: 'gh.navigate', args: { url: `${GH}/pull/57/files` } }],
    },
    {
      id: 'view',
      title: { en: 'See the PR from the terminal', es: 'Mira el PR desde la terminal' },
      body: {
        en: 'Everything on that page is also available in the terminal. Back in the terminal, view the PR by its number:',
        es: 'Todo lo de esa página también está disponible en la terminal. De vuelta en la terminal, mira el PR por su número:',
      },
      panel: 'terminal',
      command: 'gh pr view 57',
      hint: { en: 'Type `gh pr view 57`.', es: 'Escribe `gh pr view 57`.' },
      explain: {
        en: '**Open**, 1 commit from your branch into `main`, `luis-mora (Requested)` as reviewer, and your description with `Closes #42`. Add `--web` to open the same PR in the browser.',
        es: '**Open** (abierto), 1 commit de tu rama hacia `main`, `luis-mora (Requested)` como revisor, y tu descripción con `Closes #42`. Agrega `--web` para abrir el mismo PR en el navegador.',
      },
      check: ({ ev }) => ran(ev, 'gh pr view'),
      solution: ['gh pr view 57'],
    },
    {
      id: 'status',
      title: { en: 'Your PR dashboard', es: 'Tu panel de PRs' },
      body: {
        en: '`gh pr status` sums up the pull requests that matter to you: the one for your current branch, the ones you opened, and the ones waiting for your review.',
        es: '`gh pr status` resume los pull requests que te importan: el de tu rama actual, los que abriste y los que esperan tu revisión.',
      },
      command: 'gh pr status',
      hint: { en: 'Type `gh pr status`.', es: 'Escribe `gh pr status`.' },
      explain: {
        en: '#57 is listed under **Current branch** with **Review required**: it now waits for Luis. Nobody has reviewed it yet, so there is nothing for you to do but wait or start another task.',
        es: 'El #57 aparece en **Current branch** con **Review required** (revisión requerida): ahora espera a Luis. Nadie lo ha revisado todavía, así que solo te queda esperar o empezar otra tarea.',
      },
      check: ({ ev }) => ran(ev, 'gh pr status'),
      solution: ['gh pr status'],
    },
  ],
  outro: {
    en: 'You opened pull request #57: your branch, a clear title, a description with `Closes #42`, and Luis as reviewer. Next comes **code review**: Luis may approve it or ask for changes, and new commits you push to the same branch appear in the PR automatically.',
    es: 'Abriste el pull request #57: tu rama, un título claro, una descripción con `Closes #42` y Luis como revisor. Lo siguiente es la **revisión de código** (code review): Luis puede aprobarlo o pedir cambios, y los commits nuevos que subas a la misma rama aparecen en el PR automáticamente.',
  },
};
