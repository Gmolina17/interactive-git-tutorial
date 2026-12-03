// Push the issue branch to GitHub for the first time (guide page 13, step 5; page 6, figure 3).
import { ran } from '../engine/lesson.js';
import { BRANCH, REPO } from '../sim/fixtures.js';

const isRepoPage = (url) => new RegExp(`^https://github\\.com/${REPO}/?$`).test(url || '');

export default {
  id: 'push',
  chapter: 'loop',
  title: { en: 'Push your branch to GitHub', es: 'Sube tu rama a GitHub (push)' },
  summary: {
    en: 'Upload your commit so the team can see it, and learn why the first push needs `-u`.',
    es: 'Sube tu commit para que el equipo lo vea, y aprende por qué el primer push necesita `-u`.',
  },
  minutes: 5,
  stage: 'committed',
  places: true, // show the four-places strip
  steps: [
    {
      id: 'status',
      title: { en: 'Where is your commit?', es: '¿Dónde está tu commit?' },
      body: {
        en: `You committed the monthly revenue query on \`${BRANCH}\`. That commit is in your **local repository**, on your computer only.\n\nAsk Git what it knows:`,
        es: `Hiciste commit de la consulta de ingresos mensuales en \`${BRANCH}\`. Ese commit está en tu **repositorio local**, solo en tu computadora.\n\nPregúntale a Git qué sabe:`,
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      explain: {
        en: 'Clean, and something is missing: there is no "Your branch is up to date with…" or "ahead of…" line. Git only prints that when the branch has an **upstream**, a matching branch on GitHub to compare with. Yours does not have one yet: GitHub has never seen this branch.',
        es: 'Todo limpio, y falta algo: no hay ninguna línea "Your branch is up to date with…" ni "ahead of…". Git solo la muestra cuando la rama tiene un **upstream** (rama remota de seguimiento), una rama equivalente en GitHub con la cual compararse. La tuya todavía no lo tiene: GitHub nunca ha visto esta rama.',
      },
      check: ({ ev }) => ran(ev, 'git status'),
      solution: ['git status'],
    },
    {
      id: 'push-fails',
      title: { en: 'Try a plain git push', es: 'Prueba solo con git push' },
      body: {
        en: '`git push` uploads your commits to GitHub. Try it on its own first. It will **fail**, on purpose: the error is worth reading once, because you will meet it with every new branch.',
        es: '`git push` sube tus commits a GitHub. Pruébalo solo primero. Va a **fallar**, a propósito: vale la pena leer el error una vez, porque lo verás con cada rama nueva.',
      },
      command: 'git push',
      hint: { en: 'Type `git push` with nothing after it.', es: 'Escribe `git push` sin nada más.' },
      explain: {
        en: '"**has no upstream branch**": Git does not know where to send this branch, because it was created on your computer. It even prints the fix: `git push --set-upstream origin <branch>`.\n\n- `origin` is the nickname for the GitHub copy you cloned from.\n- `--set-upstream` (short form `-u`) tells Git to remember the answer, so next time a plain `git push` is enough.',
        es: '"**has no upstream branch**" (no tiene rama upstream): Git no sabe adónde enviar esta rama, porque la creaste en tu computadora. Hasta te muestra la solución: `git push --set-upstream origin <rama>`.\n\n- `origin` es el apodo de la copia en GitHub desde la que clonaste.\n- `--set-upstream` (forma corta `-u`) le dice a Git que recuerde la respuesta, así la próxima vez basta con `git push`.',
      },
      // Also accept an already-pushed branch, so typing the -u push here does not leave the learner stuck.
      check: ({ ev, pushedHead }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.code !== 0) || pushedHead(),
      solution: ['git push'],
    },
    {
      id: 'push-u',
      title: { en: 'Push and set the upstream', es: 'Haz push y define el upstream' },
      body: {
        en: 'Now say where it goes: to `origin`, under the same branch name. `-u` remembers it.',
        es: 'Ahora di adónde va: a `origin`, con el mismo nombre de rama. `-u` lo recuerda.',
      },
      command: `git push -u origin ${BRANCH}`,
      hint: {
        en: `Type \`git push -u origin ${BRANCH}\`. Press Tab to complete the branch name.`,
        es: `Escribe \`git push -u origin ${BRANCH}\`. Presiona Tab para completar el nombre de la rama.`,
      },
      explain: {
        en: 'What the output says:\n\n- `* [new branch]`: GitHub now has a branch with your name and your commit.\n- `set up to track \'origin/…\'`: the upstream is saved.\n- `remote: Create a pull request…`: GitHub already suggests the next step.\n\nIn the strip below, your commit reached **origin/GitHub**.',
        es: 'Qué dice la salida:\n\n- `* [new branch]`: GitHub ya tiene una rama con tu nombre y tu commit.\n- `set up to track \'origin/…\'`: el upstream quedó guardado.\n- `remote: Create a pull request…`: GitHub ya te sugiere el siguiente paso.\n\nEn la franja de abajo, tu commit llegó a **origin/GitHub**.',
      },
      check: ({ pushedHead, upstream }) => pushedHead() && !!upstream(),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.code !== 0 ? { en: `Still no upstream. Add \`-u origin ${BRANCH}\` after \`git push\`.`, es: `Todavía no hay upstream. Agrega \`-u origin ${BRANCH}\` después de \`git push\`.` } : null),
      solution: [`git push -u origin ${BRANCH}`],
    },
    {
      id: 'status2',
      title: { en: 'Check again', es: 'Revisa otra vez' },
      body: {
        en: 'Run `git status` once more and compare with the first time.',
        es: 'Ejecuta `git status` una vez más y compáralo con la primera vez.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      explain: {
        en: `New line: \`Your branch is up to date with 'origin/${BRANCH}'\`. Your branch and its copy on GitHub hold the same commits. From now on, after each commit \`git status\` will say "ahead of … by 1 commit" until you push, and a plain \`git push\` does it.`,
        es: `Línea nueva: \`Your branch is up to date with 'origin/${BRANCH}'\` (tu rama está al día). Tu rama y su copia en GitHub tienen los mismos commits. Desde ahora, después de cada commit \`git status\` dirá "ahead of … by 1 commit" (adelantada por 1 commit) hasta que hagas push, y basta con \`git push\`.`,
      },
      check: ({ ev, upstream }) => ran(ev, 'git status') && !!upstream(),
      solution: ['git status'],
    },
    {
      id: 'browse',
      title: { en: 'Look at it on GitHub', es: 'Míralo en GitHub' },
      body: {
        en: 'Open the repository page on GitHub. From the terminal, `gh browse` opens it in your browser (here, in the GitHub panel).\n\nLook for the yellow banner with your branch name and a **Compare & pull request** button. GitHub noticed your push. Don\'t click it yet: that is the next lesson.',
        es: 'Abre la página del repositorio en GitHub. Desde la terminal, `gh browse` la abre en tu navegador (aquí, en el panel de GitHub).\n\nBusca el aviso amarillo con el nombre de tu rama y un botón **Compare & pull request**. GitHub notó tu push. Todavía no hagas clic: eso es la próxima lección.',
      },
      panel: 'github',
      url: `https://github.com/${REPO}`,
      command: 'gh browse',
      hint: {
        en: 'Type `gh browse` in the terminal, or click the **Code** tab in the GitHub panel.',
        es: 'Escribe `gh browse` en la terminal, o haz clic en la pestaña **Code** del panel de GitHub.',
      },
      explain: {
        en: 'Your teammates can already see your branch in the branch picker. Opening the pull request from that banner is the next lesson.',
        es: 'Tus compañeros ya pueden ver tu rama en el selector de ramas. Abrir el pull request desde ese aviso es la próxima lección.',
      },
      check: ({ ev }) => ran(ev, 'gh browse') || (ev.kind === 'action' && ev.name === 'gh.navigate' && isRepoPage(ev.args?.url)),
      solution: ['gh browse'],
    },
  ],
  outro: {
    en: 'Your branch and commit are on GitHub. Remember the rule from the guide: **until you push, your work exists only on your machine**. If your laptop died before the push, the commit would be gone; now it is safe and visible to the team. Next, you will open a **pull request**.',
    es: 'Tu rama y tu commit están en GitHub. Recuerda la regla de la guía: **hasta que haces push, tu trabajo solo existe en tu máquina**. Si tu laptop se hubiera dañado antes del push, el commit se habría perdido; ahora está a salvo y el equipo lo ve. Lo siguiente es abrir un **pull request**.',
  },
};
