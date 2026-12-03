// Undo on your own machine: discard an edit, unstage, fix the last message, undo the last commit.
import { ran } from '../engine/lesson.js';
import { buildWorld, sh, repoPath, MONTHLY_REVENUE, BRANCH } from '../sim/fixtures.js';

const FILE = 'queries/monthly_revenue.sql';
const SCRATCH = 'queries/scratch.sql';
const SCRATCH_SQL = `-- quick checks, do not commit
SELECT COUNT(*) FROM orders WHERE status = 'paid';
`;
const BAD_EDIT = `oops: pasted the wrong thing here
`;

export default {
  id: 'undo-local',
  chapter: 'undo',
  title: { en: 'Undo before you push', es: 'Deshacer antes de hacer push' },
  summary: {
    en: 'Throw away an edit, unstage a file, fix a commit message and undo a commit, all before anything leaves your computer.',
    es: 'Descarta una edición, quita un archivo de preparación, corrige un mensaje de commit y deshaz un commit, todo antes de que algo salga de tu computadora.',
  },
  minutes: 8,
  setup: ({ os }) => {
    const w = buildWorld('branched', { os });
    w.writeFile(repoPath(w, FILE), MONTHLY_REVENUE);
    sh(w, `git add ${FILE}`);
    sh(w, 'git commit -m "Add montly revenue query"');
    w.writeFile(repoPath(w, SCRATCH), SCRATCH_SQL);
    sh(w, `git add ${SCRATCH}`);
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'open',
      title: { en: 'Open the README', es: 'Abre el README' },
      body: {
        en: `You are on \`${BRANCH}\`. You already committed the monthly revenue query, but nothing is pushed yet. Everything in this lesson happens only on your computer.\n\nFirst, a classic accident: you change a file you did not mean to touch. Open the README:`,
        es: `Estás en \`${BRANCH}\`. Ya hiciste commit de la consulta de ingresos mensuales, pero aún no hiciste push. Todo en esta lección pasa solo en tu computadora.\n\nPrimero, un accidente clásico: cambias un archivo que no querías tocar. Abre el README:`,
      },
      command: 'code README.md',
      hint: { en: 'Type `code README.md` and press Enter.', es: 'Escribe `code README.md` y presiona Enter.' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'code' && ev.code === 0 && /README\.md$/i.test(ev.argv[1] || ''),
      solution: ['code README.md'],
    },
    {
      id: 'bad-edit',
      title: { en: 'Make a bad edit and save', es: 'Haz una edición equivocada y guarda' },
      body: {
        en: 'Break the file on purpose: delete a few lines, type some nonsense, or use **Insert snippet**. Then press **Save**.\n\nThe README in your working folder is now different from the last commit.',
        es: 'Rompe el archivo a propósito: borra unas líneas, escribe cualquier cosa o usa **Insertar fragmento**. Luego haz clic en **Guardar**.\n\nAhora el README de tu carpeta de trabajo es distinto al del último commit.',
      },
      snippet: BAD_EDIT,
      hint: { en: 'Change anything in README.md, then press Save.', es: 'Cambia cualquier cosa en README.md y haz clic en Guardar.' },
      check: ({ ev, file, headCommit }) => ev.kind === 'action' && ev.name === 'editor.save' && /README\.md$/.test(ev.args?.path || '') && file('README.md') !== headCommit()?.tree['README.md'],
      wrong: ({ ev, file, headCommit }) => (ev.kind === 'action' && ev.name === 'editor.save' && file('README.md') === headCommit()?.tree['README.md'] ? { en: 'Saved, but the README is unchanged. Change something first.', es: 'Guardado, pero el README no cambió. Cambia algo primero.' } : null),
      solution: [{ edit: { path: 'README.md', content: BAD_EDIT } }],
    },
    {
      id: 'restore',
      title: { en: 'Throw the edit away', es: 'Descarta la edición' },
      body: {
        en: '`git restore <file>` puts the file back exactly as it was in the last commit. Use it when an edit went wrong and you want a clean start.\n\n**Careful:** the discarded edit is gone for good. It was never committed, so Git cannot bring it back.',
        es: '`git restore <archivo>` deja el archivo exactamente como estaba en el último commit. Úsalo cuando una edición salió mal y quieres empezar limpio.\n\n**Cuidado:** la edición descartada se pierde para siempre. Nunca tuvo commit, así que Git no la puede recuperar.',
      },
      command: 'git restore README.md',
      hint: { en: 'Type `git restore README.md`.', es: 'Escribe `git restore README.md`.' },
      check: ({ ev, file, headCommit }) => ev.kind === 'cmd' && file('README.md') === headCommit()?.tree['README.md'],
      explain: {
        en: 'The README is back to the committed version. Look at the editor: your nonsense is gone.',
        es: 'El README volvió a la versión del commit. Mira el editor: lo que escribiste ya no está.',
      },
      solution: ['git restore README.md'],
    },
    {
      id: 'status',
      title: { en: 'Check what is staged', es: 'Revisa qué está preparado' },
      body: {
        en: 'Earlier today you ran `git add .`, and it picked up more than you wanted. Ask Git what is waiting for the next commit.',
        es: 'Hoy temprano ejecutaste `git add .` y se llevó más de lo que querías. Pregúntale a Git qué está esperando el próximo commit.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev }) => ran(ev, 'git status'),
      explain: {
        en: `\`${SCRATCH}\` is under **Changes to be committed**. It is a scratch file with quick checks: it should not be in any commit.`,
        es: `\`${SCRATCH}\` aparece en **Changes to be committed**. Es un archivo borrador con pruebas rápidas: no debería entrar en ningún commit.`,
      },
      solution: ['git status'],
    },
    {
      id: 'unstage',
      title: { en: 'Unstage, but keep the file', es: 'Quítalo de preparación, pero conserva el archivo' },
      body: {
        en: '`git restore --staged <file>` takes a file out of staging (unstage) and leaves your edits untouched. Nothing is lost: the file stays in your working folder.',
        es: '`git restore --staged <archivo>` saca un archivo de preparación (unstage) y no toca tus cambios. No se pierde nada: el archivo sigue en tu carpeta de trabajo.',
      },
      command: `git restore --staged ${SCRATCH}`,
      hint: { en: `Type \`git restore --staged ${SCRATCH}\`.`, es: `Escribe \`git restore --staged ${SCRATCH}\`.` },
      check: ({ isStaged, file }) => !isStaged(SCRATCH) && file(SCRATCH) !== undefined,
      wrong: ({ ev, file }) => (ev.kind === 'cmd' && file(SCRATCH) === undefined ? { en: 'The scratch file was deleted. Reset the lesson and use `git restore --staged`, which keeps the file.', es: 'El archivo borrador se borró. Reinicia la lección y usa `git restore --staged`, que conserva el archivo.' } : null),
      explain: {
        en: 'The scratch file moved back from **Staging** to the **Working folder**. It is now untracked, and still there if you need it.',
        es: 'El archivo borrador volvió de **Preparación** a la **Carpeta de trabajo**. Ahora no tiene seguimiento, y sigue ahí si lo necesitas.',
      },
      solution: [`git restore --staged ${SCRATCH}`],
    },
    {
      id: 'log',
      title: { en: 'Spot the typo', es: 'Encuentra el error de tipeo' },
      body: {
        en: 'Look at your last commit message.',
        es: 'Mira el mensaje de tu último commit.',
      },
      command: 'git log --oneline',
      hint: { en: 'Type `git log --oneline`.', es: 'Escribe `git log --oneline`.' },
      check: ({ ev }) => ran(ev, 'git log'),
      explain: {
        en: 'The top line says "Add **montly** revenue query". Your teammates will read that message for years. Better fix it now.',
        es: 'La primera línea dice "Add **montly** revenue query". Tu equipo va a leer ese mensaje por años. Mejor corrígelo ahora.',
      },
      solution: ['git log --oneline'],
    },
    {
      id: 'amend',
      title: { en: 'Fix the last message', es: 'Corrige el último mensaje' },
      body: {
        en: '`git commit --amend` replaces your last commit with a corrected one. Do it **before pushing**: once others have the commit, changing it causes trouble.\n\nAmend also takes whatever is staged, which is why you unstaged the scratch file first.',
        es: '`git commit --amend` reemplaza tu último commit por uno corregido. Hazlo **antes de hacer push**: cuando otros ya tienen el commit, cambiarlo causa problemas.\n\nAmend también incluye lo que esté preparado; por eso primero quitaste el archivo borrador.',
      },
      command: 'git commit --amend -m "Add monthly revenue query"',
      hint: {
        en: 'Type `git commit --amend -m "Add monthly revenue query"`.',
        es: 'Escribe `git commit --amend -m "Add monthly revenue query"`.',
      },
      check: ({ repo, headCommit, headMessage }) => headCommit()?.parents[0] === repo()?.remoteRefs['origin/main'] && /monthly/i.test(headMessage() || '') && !/montly/i.test(headMessage() || ''),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'commit' && !ev.argv.includes('--amend') ? { en: 'Add `--amend` so Git replaces the last commit instead of making a new one.', es: 'Agrega `--amend` para que Git reemplace el último commit en vez de crear uno nuevo.' } : null),
      explain: {
        en: 'Same changes, new message. Notice the commit ID changed too: an amended commit is a brand-new commit.',
        es: 'Los mismos cambios, mensaje nuevo. Fíjate que el ID del commit también cambió: un commit corregido es un commit nuevo.',
      },
      solution: ['git commit --amend -m "Add monthly revenue query"'],
    },
    {
      id: 'reset-soft',
      title: { en: 'Undo the last commit, keep the work', es: 'Deshaz el último commit, conserva el trabajo' },
      body: {
        en: 'Now you realise the query is not finished: it still needs the 2026 filter. You want to un-commit it and keep working.\n\n`git reset --soft HEAD~1` removes the last commit (`HEAD~1` means "one commit before the current one") and leaves its changes staged. Again: only **before pushing**.',
        es: 'Ahora te das cuenta de que la consulta no está terminada: le falta el filtro de 2026. Quieres deshacer el commit y seguir trabajando.\n\n`git reset --soft HEAD~1` quita el último commit (`HEAD~1` significa "un commit antes del actual") y deja sus cambios preparados. De nuevo: solo **antes de hacer push**.',
      },
      command: 'git reset --soft HEAD~1',
      hint: { en: 'Type `git reset --soft HEAD~1`.', es: 'Escribe `git reset --soft HEAD~1`.' },
      check: ({ repo, isStaged }) => !!repo() && repo().head === repo().remoteRefs['origin/main'] && isStaged(FILE),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'reset' && ev.argv.includes('--hard') ? { en: '`--hard` also throws your changes away. Use `--soft` to keep them.', es: '`--hard` también descarta tus cambios. Usa `--soft` para conservarlos.' } : null),
      solution: ['git reset --soft HEAD~1'],
    },
    {
      id: 'status2',
      title: { en: 'Confirm nothing was lost', es: 'Confirma que no se perdió nada' },
      body: {
        en: 'Check where your query is now.',
        es: 'Revisa dónde está tu consulta ahora.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev, isStaged }) => ran(ev, 'git status') && isStaged(FILE),
      explain: {
        en: `\`${FILE}\` is back under **Changes to be committed**. The commit is gone, the work is not. Finish the query and commit again when it is ready.`,
        es: `\`${FILE}\` volvió a **Changes to be committed**. El commit ya no está, el trabajo sí. Termina la consulta y haz commit de nuevo cuando esté lista.`,
      },
      solution: ['git status'],
    },
  ],
  outro: {
    en: 'Your undo kit, for work that has **not been pushed** yet:\n\n- `git restore <file>`: throw away an unsaved edit (cannot be recovered)\n- `git restore --staged <file>`: unstage, keep the edit\n- `git commit --amend -m "..."`: fix the last commit\n- `git reset --soft HEAD~1`: undo the last commit, keep its changes staged\n\nYou will see `--force` and `reset --hard` online. Avoid them until you know exactly what they discard. For commits already pushed, use `git revert` (next lessons).',
    es: 'Tu kit para deshacer, para trabajo que **todavía no tiene push**:\n\n- `git restore <archivo>`: descarta una edición sin guardar en Git (no se puede recuperar)\n- `git restore --staged <archivo>`: quita de preparación, conserva la edición\n- `git commit --amend -m "..."`: corrige el último commit\n- `git reset --soft HEAD~1`: deshace el último commit y deja sus cambios preparados\n\nEn internet verás `--force` y `reset --hard`. Evítalos hasta saber exactamente qué descartan. Para commits que ya tienen push, usa `git revert` (próximas lecciones).',
  },
};
