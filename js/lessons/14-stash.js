// Put unfinished work aside with git stash, look at main, bring the work back.
import { ran } from '../engine/lesson.js';
import { buildWorld, repoPath, REPO, MONTHLY_REVENUE, BRANCH, FILES } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';
// Half-way through adding the 2026 filter: no ORDER BY yet.
const HALF_DONE = MONTHLY_REVENUE.replace("WHERE o.status = 'paid'\n", "WHERE o.status = 'paid'\n  AND o.order_date >= '2026-01-01'\n");
const LUIS_FIX = FILES['scripts/export.py'].replace(
  '        writer = csv.writer(f)\n',
  '        writer = csv.writer(f)\n        if not rows:\n            writer.writerow(["no data"])  # empty month: keep the file valid\n',
);

export default {
  id: 'stash',
  chapter: 'undo',
  title: { en: 'Put work aside with stash', es: 'Guarda trabajo a un lado con stash' },
  summary: {
    en: 'Park a half-finished edit, check something on main, and bring your edit back exactly as it was.',
    es: 'Aparta una edición a medias, revisa algo en main y recupera tu edición tal como estaba.',
  },
  minutes: 6,
  setup: ({ os }) => {
    const w = buildWorld('pushed', { os });
    w.writeFile(repoPath(w, FILE), HALF_DONE);
    w.server.teammateCommit(REPO, 'main', { author: 'luis-mora', message: 'Handle empty months in export', changes: { 'scripts/export.py': LUIS_FIX } });
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'status',
      title: { en: 'Where are you?', es: '¿Dónde estás?' },
      body: {
        en: `You are half-way through adding the 2026 filter to \`${FILE}\`. Nothing is committed yet.\n\nLuis writes: "I just merged a fix for the export on main. Can you check it right now?" First, see where your work stands.`,
        es: `Estás a mitad de agregar el filtro de 2026 en \`${FILE}\`. Todavía no hay commit.\n\nLuis te escribe: "Acabo de subir un arreglo del export a main. ¿Puedes revisarlo ya?". Primero, mira cómo está tu trabajo.`,
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev }) => ran(ev, 'git status'),
      explain: {
        en: 'Your file is under **Changes not staged for commit**: an unfinished edit that only lives in your working folder.',
        es: 'Tu archivo aparece en **Changes not staged for commit** (cambios sin preparar): una edición sin terminar que solo existe en tu carpeta de trabajo.',
      },
      solution: ['git status'],
    },
    {
      id: 'blocked',
      title: { en: 'Try to switch to main', es: 'Intenta cambiar a main' },
      body: {
        en: 'Try to jump to `main` anyway. This is expected to fail: read the message.',
        es: 'Intenta cambiarte a `main` de todos modos. Se espera que falle: lee el mensaje.',
      },
      command: 'git switch main',
      hint: { en: 'Type `git switch main`.', es: 'Escribe `git switch main`.' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'git' && (ev.sub === 'switch' || ev.sub === 'checkout') && ev.code !== 0,
      wrong: ({ ev, branch }) => (ev.kind === 'cmd' && branch() === 'main' ? { en: 'You got to main, so your edit was put aside some other way. Reset the lesson to see the error.', es: 'Llegaste a main, así que tu edición se apartó de otra forma. Reinicia la lección para ver el error.' } : null),
      explain: {
        en: '**Your local changes would be overwritten**: the file you are editing does not exist on `main` yet, so switching would wipe out your edit. Git refuses and suggests two ways out: commit, or stash.',
        es: '**Your local changes would be overwritten** (tus cambios locales se sobrescribirían): el archivo que editas aún no existe en `main`, así que cambiar de rama borraría tu edición. Git se niega y te da dos salidas: hacer commit o hacer stash.',
      },
      solution: ['git switch main'],
    },
    {
      id: 'stash',
      title: { en: 'Stash your edit', es: 'Guarda tu edición con stash' },
      body: {
        en: '`git stash` puts your uncommitted changes on a shelf and leaves the folder clean, as of your last commit.\n\nThe other option is to commit the half-done work with a message like "WIP: monthly revenue filter" (WIP = work in progress). Stash is handier for a quick detour.',
        es: '`git stash` pone tus cambios sin commit en un estante y deja la carpeta limpia, como en tu último commit.\n\nLa otra opción es hacer commit del trabajo a medias con un mensaje como "WIP: monthly revenue filter" (WIP = trabajo en curso). Stash es más práctico para un desvío corto.',
      },
      command: 'git stash',
      hint: { en: 'Type `git stash`.', es: 'Escribe `git stash`.' },
      check: ({ repo, clean }) => clean() && repo()?.stash.length > 0,
      explain: {
        en: 'Saved. Your working folder is clean, and the filter you were writing is safe on the stash shelf.',
        es: 'Guardado. Tu carpeta de trabajo está limpia y el filtro que escribías está a salvo en el estante del stash.',
      },
      solution: ['git stash'],
    },
    {
      id: 'switch-main',
      title: { en: 'Now switch to main', es: 'Ahora cambia a main' },
      body: {
        en: 'With nothing in the way, the switch works.',
        es: 'Sin nada en el camino, el cambio funciona.',
      },
      command: 'git switch main',
      hint: { en: 'Type `git switch main`.', es: 'Escribe `git switch main`.' },
      check: ({ branch }) => branch() === 'main',
      solution: ['git switch main'],
    },
    {
      id: 'pull',
      title: { en: "Get Luis's fix", es: 'Trae el arreglo de Luis' },
      body: {
        en: 'Your local `main` does not have Luis\'s fix yet: it is only on GitHub. Pull it.',
        es: 'Tu `main` local todavía no tiene el arreglo de Luis: solo está en GitHub. Tráelo con pull.',
      },
      command: 'git pull',
      hint: { en: 'Type `git pull`.', es: 'Escribe `git pull`.' },
      check: ({ branch, pushedHead }) => branch() === 'main' && pushedHead('main'),
      explain: {
        en: '"Handle empty months in export" arrived. You can now open `scripts/export.py`, run it, and answer Luis.',
        es: 'Llegó "Handle empty months in export". Ya puedes abrir `scripts/export.py`, probarlo y responderle a Luis.',
      },
      solution: ['git pull'],
    },
    {
      id: 'back',
      title: { en: 'Go back to your branch', es: 'Vuelve a tu rama' },
      body: {
        en: 'Done with the detour. Return to your task branch.',
        es: 'Terminaste el desvío. Vuelve a la rama de tu tarea.',
      },
      command: `git switch ${BRANCH}`,
      hint: { en: `Type \`git switch ${BRANCH}\`. Tab completes the branch name.`, es: `Escribe \`git switch ${BRANCH}\`. Tab completa el nombre de la rama.` },
      check: ({ branch }) => branch() === BRANCH,
      solution: [`git switch ${BRANCH}`],
    },
    {
      id: 'pop',
      title: { en: 'Bring your edit back', es: 'Recupera tu edición' },
      body: {
        en: '`git stash pop` takes the newest entry off the shelf and puts the changes back in your working folder.',
        es: '`git stash pop` saca la entrada más reciente del estante y devuelve los cambios a tu carpeta de trabajo.',
      },
      command: 'git stash pop',
      hint: { en: 'Type `git stash pop`.', es: 'Escribe `git stash pop`.' },
      check: ({ repo, file }) => repo()?.stash.length === 0 && file(FILE) === HALF_DONE,
      wrong: ({ ev, repo, file }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'stash' && repo()?.stash.length > 0 && file(FILE) === HALF_DONE ? { en: 'Your edit is back, but the stash entry is still on the shelf. `pop` restores it and removes the entry.', es: 'Tu edición volvió, pero la entrada sigue en el estante. `pop` la recupera y la quita.' } : null),
      solution: ['git stash pop'],
    },
    {
      id: 'status2',
      title: { en: 'Check your work is back', es: 'Verifica que tu trabajo volvió' },
      body: {
        en: 'One more look to be sure.',
        es: 'Un vistazo más para asegurarte.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev, file }) => ran(ev, 'git status') && file(FILE) === HALF_DONE,
      explain: {
        en: `\`${FILE}\` is modified again, with your half-written filter, exactly where you left it.`,
        es: `\`${FILE}\` vuelve a aparecer modificado, con tu filtro a medias, justo donde lo dejaste.`,
      },
      solution: ['git status'],
    },
  ],
  outro: {
    en: 'Switching tasks with unfinished work: `git stash`, switch branch, do what you need, switch back, `git stash pop`. Or commit it as "WIP" and tidy up later.\n\nWhen Git says **Your local changes would be overwritten**, those are the two answers: commit them, or stash them, then retry.',
    es: 'Para cambiar de tarea con trabajo sin terminar: `git stash`, cambia de rama, haz lo que necesites, vuelve y `git stash pop`. O haz commit como "WIP" y lo ordenas después.\n\nCuando Git dice **Your local changes would be overwritten**, esas son las dos respuestas: hacer commit o hacer stash, y volver a intentar.',
  },
};
