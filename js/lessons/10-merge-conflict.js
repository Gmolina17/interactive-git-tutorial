// Resolve a merge conflict: the PDF's chapter 5, same line changed on both sides.
import { ran } from '../engine/lesson.js';
import { buildWorld, sh, REPO, MONTHLY_REVENUE, BRANCH } from '../sim/fixtures.js';
import { hasConflictMarkers } from '../sim/diff.js';

const FILE = 'queries/monthly_revenue.sql';
const IN_LINE = "WHERE o.status IN ('paid', 'shipped')";
const RESOLVED = MONTHLY_REVENUE.replace("WHERE o.status = 'paid'", IN_LINE);
const hasIn = (text) => /WHERE o\.status IN \('paid',\s*'shipped'\)/.test(text || '');
const hasPaidOnly = (text) => /o\.status = 'paid'/.test(text || '');
const NOT_MERGING = {
  en: 'Git is not in the middle of a merge any more (did you run `git merge --abort`?). Run `git pull origin main` again to bring the conflict back.',
  es: 'Git ya no está a mitad de un merge (¿ejecutaste `git merge --abort`?). Ejecuta `git pull origin main` otra vez para volver al conflicto.',
};

export default {
  id: 'merge-conflict',
  chapter: 'conflicts',
  title: { en: 'Resolve a merge conflict', es: 'Resuelve un conflicto de merge' },
  summary: {
    en: 'You and Luis changed the same line. Bring main into your branch, pick the final line, and finish the merge.',
    es: 'Tú y Luis cambiaron la misma línea. Trae main a tu rama, elige la línea final y termina el merge.',
  },
  minutes: 8,
  // main had a first draft of the query (WHERE o.status = 'active', as in the guide's figure 5).
  // Ana changed that line to 'paid' on her branch and pushed; then Luis changed the same line on main.
  setup: ({ os }) => {
    const w = buildWorld('cloned', { os });
    w.server.teammateCommit(REPO, 'main', { message: 'Add first draft of monthly revenue query', changes: { [FILE]: MONTHLY_REVENUE.replace("WHERE o.status = 'paid'", "WHERE o.status = 'active'") } });
    sh(w, 'git pull');
    sh(w, `git switch -c ${BRANCH}`);
    w.writeFile(w.cwd + '/' + FILE, MONTHLY_REVENUE);
    sh(w, `git add ${FILE}`);
    sh(w, 'git commit -m "Count only paid orders"');
    sh(w, `git push -u origin ${BRANCH}`);
    w.server.teammateCommit(REPO, 'main', { message: 'Count shipped orders as revenue', changes: { [FILE]: RESOLVED } });
    w.browser.url = `https://github.com/${REPO}`;
    w.log = [];
    return w;
  },
  places: true,
  steps: [
    {
      id: 'pull',
      title: { en: 'Bring main into your branch', es: 'Trae main a tu rama' },
      body: {
        en: `You are on \`${BRANCH}\`. On it, you changed the \`WHERE\` line of the revenue query to \`WHERE o.status = 'paid'\` and pushed. Meanwhile Luis changed **the same line** on \`main\` to \`${IN_LINE}\`.\n\nBring the latest \`main\` into your branch:`,
        es: `Estás en \`${BRANCH}\`. Ahí cambiaste la línea \`WHERE\` de la consulta de ingresos a \`WHERE o.status = 'paid'\` e hiciste push. Mientras tanto, Luis cambió **la misma línea** en \`main\` a \`${IN_LINE}\`.\n\nTrae lo último de \`main\` a tu rama:`,
      },
      command: 'git pull origin main',
      panel: 'terminal',
      hint: {
        en: 'Type `git pull origin main`: fetch `main` from GitHub and merge it into the branch you are on.',
        es: 'Escribe `git pull origin main`: descarga `main` de GitHub y lo fusiona en la rama en la que estás.',
      },
      check: ({ ev, merging }) => ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'pull' && ev.code !== 0 && merging(),
      explain: {
        en: '**CONFLICT**: two branches changed the same lines of the same file in different ways. Git will not guess which version is right, so it stopped halfway through the merge and is asking you. Conflicts are normal and do not mean anything is broken.',
        es: '**CONFLICT** (conflicto): dos ramas cambiaron las mismas líneas del mismo archivo de formas distintas. Git no va a adivinar cuál versión es la correcta, así que se detuvo a mitad del merge (fusión) y te pregunta a ti. Los conflictos son normales y no significan que algo esté roto.',
      },
      solution: ['git pull origin main'],
    },
    {
      id: 'status',
      title: { en: 'See what is unmerged', es: 'Mira qué falta por fusionar' },
      body: {
        en: '`git status` lists every file Git could not merge by itself.',
        es: '`git status` lista cada archivo que Git no pudo fusionar por sí solo.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev, merging }) => ran(ev, 'git status') && merging(),
      explain: {
        en: 'Your file is under **Unmerged paths**, marked **both modified**.\n\n**Escape hatch:** if you get lost halfway, `git merge --abort` puts everything back to how it was before the merge started. Nothing is lost, and you can try again.',
        es: 'Tu archivo aparece en **Unmerged paths** (rutas sin fusionar), marcado como **both modified** (modificado en ambos lados).\n\n**Salida de emergencia:** si te pierdes a mitad de camino, `git merge --abort` deja todo como estaba antes de empezar el merge. No se pierde nada y puedes intentarlo de nuevo.',
      },
      solution: ['git status'],
    },
    {
      id: 'open',
      title: { en: 'Open the conflicted file', es: 'Abre el archivo en conflicto' },
      body: {
        en: 'Git wrote both versions into the file and wrapped them in markers. Open it:',
        es: 'Git escribió las dos versiones en el archivo y las encerró entre marcadores. Ábrelo:',
      },
      command: `code ${FILE}`,
      hint: { en: 'Type `code queries/monthly_revenue.sql`.', es: 'Escribe `code queries/monthly_revenue.sql`.' },
      check: ({ ev, merging }) => merging() && ev.kind === 'cmd' && ev.tool === 'code' && ev.code === 0 && /monthly_revenue\.sql$/.test(ev.argv[1] || ''),
      wrong: ({ merging }) => (merging() ? null : NOT_MERGING),
      explain: {
        en: 'What the markers mean:\n\n- From `<<<<<<< HEAD` to `=======`: **your version**, what is on the branch you are standing on. Editors call it "current" or "yours".\n- From `=======` to `>>>>>>> main`: **the other version**, what is coming in from `main`. Editors call it "incoming" or "theirs".',
        es: 'Qué significan los marcadores:\n\n- De `<<<<<<< HEAD` a `=======`: **tu versión**, lo que hay en la rama donde estás. Los editores la llaman "current" (actual) o "yours" (tuya).\n- De `=======` a `>>>>>>> main`: **la otra versión**, lo que llega desde `main`. Los editores la llaman "incoming" (entrante) o "theirs" (de ellos).',
      },
      solution: [`code ${FILE}`],
    },
    {
      id: 'resolve',
      title: { en: 'Decide and edit', es: 'Decide y edita' },
      body: {
        en: `First **decide** what the line should be. You ask Luis why he changed it: shipped orders are already paid, so they count as revenue. The final line is his: \`${IN_LINE}\`.\n\nThen **edit** the file so only the final text remains and all three marker lines are gone. Click **Accept incoming** above the conflict (or edit by hand), then **Save**.`,
        es: `Primero **decide** cómo debe quedar la línea. Le preguntas a Luis por qué la cambió: los pedidos enviados ya están pagados, así que cuentan como ingreso. La línea final es la suya: \`${IN_LINE}\`.\n\nLuego **edita** el archivo para que solo quede el texto final y desaparezcan las tres líneas de marcadores. Haz clic en **Accept incoming** sobre el conflicto (o edítalo a mano) y luego en **Guardar**.`,
      },
      snippet: RESOLVED,
      hint: {
        en: '**Accept incoming** keeps the `main` version of the line. Or use "Insert snippet" to paste the resolved file. Then Save.',
        es: '**Accept incoming** conserva la versión de `main` de la línea. O usa "Insertar fragmento" para pegar el archivo resuelto. Luego Guardar.',
      },
      check: ({ ev, file, merging }) => {
        if (!merging() || ev.kind !== 'action' || ev.name !== 'editor.save') return false;
        const f = file(FILE) || '';
        return !hasConflictMarkers(f) && hasIn(f) && !hasPaidOnly(f);
      },
      wrong: ({ ev, file, merging }) => {
        if (!merging()) return NOT_MERGING;
        if (ev.kind !== 'action' || ev.name !== 'editor.save') return null;
        const f = file(FILE) || '';
        if (hasConflictMarkers(f)) return { en: 'Conflict markers are still in the file. Delete every `<<<<<<<`, `=======` and `>>>>>>>` line, or click **Accept incoming**.', es: 'Todavía hay marcadores de conflicto en el archivo. Borra cada línea `<<<<<<<`, `=======` y `>>>>>>>`, o haz clic en **Accept incoming**.' };
        if (hasIn(f) && hasPaidOnly(f)) return { en: 'Both `WHERE` lines are in the file now. Keep only the `IN (\'paid\', \'shipped\')` one.', es: 'Ahora están las dos líneas `WHERE` en el archivo. Deja solo la de `IN (\'paid\', \'shipped\')`.' };
        return { en: `The final line should be \`${IN_LINE}\`. Click **Accept incoming**, or use "Insert snippet".`, es: `La línea final debe ser \`${IN_LINE}\`. Haz clic en **Accept incoming**, o usa "Insertar fragmento".` };
      },
      solution: [{ edit: { path: FILE, content: RESOLVED } }],
    },
    {
      id: 'add',
      title: { en: 'Mark it resolved', es: 'Márcalo como resuelto' },
      body: {
        en: 'Staging a conflicted file tells Git "this one is resolved".',
        es: 'Preparar (stage) un archivo en conflicto le dice a Git "este ya está resuelto".',
      },
      command: `git add ${FILE}`,
      hint: { en: 'Type `git add queries/monthly_revenue.sql`.', es: 'Escribe `git add queries/monthly_revenue.sql`.' },
      check: ({ merging, status, file }) => merging() && status()?.unmerged.length === 0 && !hasConflictMarkers(file(FILE)),
      wrong: ({ merging, file }) => (!merging() ? NOT_MERGING : hasConflictMarkers(file(FILE)) ? { en: 'The file still has conflict markers. Open it with `code queries/monthly_revenue.sql`, fix it and Save, then `git add` again.', es: 'El archivo todavía tiene marcadores de conflicto. Ábrelo con `code queries/monthly_revenue.sql`, corrígelo y guarda, y luego haz `git add` otra vez.' } : null),
      solution: [`git add ${FILE}`],
    },
    {
      id: 'status2',
      title: { en: 'Check again', es: 'Revisa otra vez' },
      body: {
        en: 'Run `git status` once more before you commit.',
        es: 'Ejecuta `git status` una vez más antes de hacer commit.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev, merging, status }) => ran(ev, 'git status') && merging() && status()?.unmerged.length === 0,
      explain: {
        en: '**All conflicts fixed but you are still merging.** The file is resolved, but the merge itself is not finished until you commit.',
        es: '**All conflicts fixed but you are still merging.** (conflictos resueltos, pero el merge sigue en curso). El archivo está resuelto, pero el merge no termina hasta que hagas commit.',
      },
      solution: ['git status'],
    },
    {
      id: 'commit',
      title: { en: 'Commit the merge', es: 'Haz commit del merge' },
      body: {
        en: 'This commit finishes the merge. It has two parents: your branch and `main`.',
        es: 'Este commit termina el merge. Tiene dos padres: tu rama y `main`.',
      },
      command: `git commit -m "Merge main into ${BRANCH}"`,
      hint: {
        en: `Type \`git commit -m "Merge main into ${BRANCH}"\`.`,
        es: `Escribe \`git commit -m "Merge main into ${BRANCH}"\`.`,
      },
      check: ({ merging, headCommit }) => !merging() && headCommit()?.parents.length === 2,
      solution: [`git commit -m "Merge main into ${BRANCH}"`],
    },
    {
      id: 'push',
      title: { en: 'Push the result', es: 'Haz push del resultado' },
      body: {
        en: 'Send the merge to GitHub so your branch, and any pull request open from it, includes Luis\'s change.',
        es: 'Envía el merge a GitHub para que tu rama, y cualquier pull request abierto desde ella, incluya el cambio de Luis.',
      },
      command: 'git push',
      hint: { en: 'Type `git push`.', es: 'Escribe `git push`.' },
      check: ({ pushedHead }) => pushedHead(),
      explain: {
        en: 'Done. Your branch now has both your work and the latest `main`, so it merges cleanly.',
        es: 'Listo. Tu rama ya tiene tu trabajo y lo último de `main`, así que se puede fusionar sin conflictos.',
      },
      solution: ['git push'],
    },
  ],
  outro: {
    en: 'Every conflict is the same four moves: **decide** what the lines should be, **edit** so only the final text remains, **stage** the file, **commit** (then push). If you get lost, `git merge --abort`.\n\n**Having fewer of them:** pull `main` into your branch every day or two. Keep branches short-lived and PRs small. Tell teammates when you are about to rework a file everyone touches.',
    es: 'Todo conflicto se resuelve con los mismos cuatro pasos: **decidir** cómo deben quedar las líneas, **editar** para que solo quede el texto final, **preparar** (stage) el archivo y hacer **commit** (y luego push). Si te pierdes, `git merge --abort`.\n\n**Para tener menos conflictos:** trae `main` a tu rama cada uno o dos días. Mantén las ramas cortas y los PR pequeños. Avisa a tus compañeros cuando vayas a rehacer un archivo que todos tocan.',
  },
};
