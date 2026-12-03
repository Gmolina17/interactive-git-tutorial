// Cheat sheet (course chapter 8), EN/ES. Commands stay in English.
const S = [
  {
    title: { en: 'Everyday Git', es: 'Git de todos los días' },
    rows: [
      ['git status', 'What changed? Where am I?', '¿Qué cambió? ¿Dónde estoy?'],
      ['git pull', 'Get the latest from GitHub', 'Traer lo último de GitHub'],
      ['git switch my-branch', 'Move to a branch', 'Moverte a una rama'],
      ['git switch -c my-branch', 'Create a branch and move to it', 'Crear una rama y moverte a ella'],
      ['git add file.sql', 'Stage one file', 'Preparar (stage) un archivo'],
      ['git add .', 'Stage everything changed here', 'Preparar todo lo que cambió aquí'],
      ['git commit -m "Message"', 'Save the staged changes', 'Guardar los cambios preparados'],
      ['git push', 'Upload your commits', 'Subir tus commits'],
      ['git push -u origin my-branch', 'First push of a new branch', 'Primer push de una rama nueva'],
    ],
  },
  {
    title: { en: 'Looking around', es: 'Para revisar' },
    rows: [
      ['git diff', 'Unstaged changes, line by line', 'Cambios sin preparar, línea por línea'],
      ['git diff --staged', 'What the next commit will contain', 'Lo que llevará el próximo commit'],
      ['git log --oneline', 'History, one line per commit', 'Historial, una línea por commit'],
      ['git log --oneline --graph --all', 'History drawn as a branch graph', 'Historial dibujado como grafo de ramas'],
      ['git log -p file.sql', 'Every change ever made to a file', 'Todos los cambios de un archivo'],
      ['git blame file.sql', 'Who last changed each line', 'Quién cambió por última vez cada línea'],
      ['git branch', 'List local branches', 'Listar ramas locales'],
      ['git branch -a', 'List local and remote branches', 'Listar ramas locales y remotas'],
      ['git remote -v', 'Which GitHub repository am I tied to?', '¿A qué repositorio de GitHub estoy conectado?'],
    ],
  },
  {
    title: { en: 'Branches and merging', es: 'Ramas y fusiones' },
    rows: [
      ['git pull origin main', 'Bring the latest main into my branch', 'Traer lo último de main a mi rama'],
      ['git merge other-branch', 'Merge a branch into the current one', 'Fusionar una rama en la actual'],
      ['git merge --abort', 'Cancel a merge that has conflicts', 'Cancelar una fusión con conflictos'],
      ['git branch -d my-branch', 'Delete a merged local branch', 'Borrar una rama local ya fusionada'],
      ['git fetch --prune', 'Forget branches deleted on GitHub', 'Olvidar ramas borradas en GitHub'],
      ['git stash', 'Put unfinished changes aside', 'Guardar a un lado cambios sin terminar'],
      ['git stash pop', 'Bring them back', 'Recuperarlos'],
    ],
  },
  {
    title: { en: 'GitHub CLI', es: 'GitHub CLI' },
    rows: [
      ['gh auth login', 'Sign in (once)', 'Iniciar sesión (una vez)'],
      ['gh auth status', 'Am I signed in?', '¿Tengo la sesión iniciada?'],
      ['gh repo clone owner/repo', 'Clone', 'Clonar'],
      ['gh issue list', 'Open issues', 'Issues abiertos'],
      ['gh issue create', 'New issue', 'Nuevo issue'],
      ['gh issue develop 42 --checkout', 'Branch linked to issue 42', 'Rama vinculada al issue 42'],
      ['gh pr create --fill', 'Open a PR from this branch', 'Abrir un PR desde esta rama'],
      ['gh pr status', 'My PRs and review requests', 'Mis PR y solicitudes de revisión'],
      ['gh pr checkout 57', "Get someone's PR locally", 'Traer el PR de alguien a tu computadora'],
      ['gh pr review 57 --approve', 'Approve', 'Aprobar'],
      ['gh pr merge 57 --squash --delete-branch', 'Merge and clean up', 'Fusionar y limpiar'],
      ['gh pr view --web', "Open this branch's PR in the browser", 'Abrir el PR de esta rama en el navegador'],
      ['gh browse', 'Open the repository in the browser', 'Abrir el repositorio en el navegador'],
    ],
  },
  {
    title: { en: 'Undo', es: 'Deshacer' },
    rows: [
      ['git restore file.sql', 'Throw away unsaved edits to a file. They cannot be recovered', 'Descartar cambios sin guardar de un archivo. No se pueden recuperar'],
      ['git restore --staged file.sql', 'Unstage, keep the edits', 'Quitar de staging, conservar los cambios'],
      ['git commit --amend -m "New"', 'Fix the last commit message (before pushing)', 'Corregir el mensaje del último commit (antes del push)'],
      ['git reset --soft HEAD~1', 'Undo the last commit, keep its changes staged (before pushing)', 'Deshacer el último commit y dejar sus cambios preparados (antes del push)'],
      ['git revert a1b2c3d', 'New commit that reverses an old one. Safe after pushing', 'Commit nuevo que revierte uno viejo. Seguro después del push'],
      ['git reflog', 'Everywhere HEAD has been. Finds "lost" commits', 'Todo lugar por donde pasó HEAD. Encuentra commits "perdidos"'],
    ],
  },
  {
    title: { en: 'Link a PR to an issue', es: 'Vincular un PR a un issue' },
    rows: [
      ['Closes #42', 'Write it in the PR description. The issue closes when the PR merges. Fixes #42 and Resolves #42 work too', 'Escríbelo en la descripción del PR. El issue se cierra al fusionar el PR. También sirven Fixes #42 y Resolves #42'],
    ],
  },
  {
    title: { en: 'When something goes wrong', es: 'Cuando algo sale mal' },
    rows: [
      ['rejected … fetch first', "GitHub has commits you don't. git pull, fix any conflict, push again", 'GitHub tiene commits que tú no. git pull, resuelve conflictos y vuelve a hacer push'],
      ['local changes would be overwritten', 'Uncommitted edits are in the way. Commit them or git stash, then retry', 'Hay cambios sin commit en el camino. Haz commit o git stash y reintenta'],
      ['CONFLICT (content)', 'Edit the file, git add, git commit', 'Edita el archivo, git add, git commit'],
      ['Authentication failed', 'Run gh auth login again and answer Yes to "Authenticate Git"', 'Ejecuta gh auth login de nuevo y responde Yes a "Authenticate Git"'],
      ['not a git repository', 'Wrong folder. cd into the cloned project', 'Carpeta equivocada. Entra con cd al proyecto clonado'],
      ['403 on push', "You don't have write access. Ask the repository's admin", 'No tienes permiso de escritura. Pídelo a quien administra el repositorio'],
      ['detached HEAD', "You're on an old commit, not a branch. git switch main", 'Estás en un commit viejo, no en una rama. git switch main'],
      ['Committed to main by mistake', 'git switch -c my-branch, then git switch main and git reset --hard origin/main', 'git switch -c mi-rama, luego git switch main y git reset --hard origin/main'],
    ],
  },
];

const HABITS = {
  en: ['Pull main before you start anything.', 'One task, one branch, one pull request.', 'Commit small and often, with messages that say what changed.', "Run git status whenever you're unsure.", 'Never commit passwords, tokens or connection strings.', 'Avoid --force and reset --hard until you know exactly what they discard.'],
  es: ['Haz pull de main antes de empezar cualquier cosa.', 'Una tarea, una rama, un pull request.', 'Commits pequeños y frecuentes, con mensajes que digan qué cambió.', 'Ejecuta git status cuando tengas dudas.', 'Nunca hagas commit de contraseñas, tokens ni cadenas de conexión.', 'Evita --force y reset --hard hasta saber exactamente qué descartan.'],
};

export function cheatsheet(lang) {
  const i = lang === 'es' ? 2 : 1;
  const out = S.map((s) => ({ title: s.title[lang] || s.title.en, rows: s.rows.map((r) => [r[0], r[i]]) }));
  out.push({ title: lang === 'es' ? 'Seis hábitos' : 'Six habits', rows: HABITS[lang === 'es' ? 'es' : 'en'].map((x, k) => [String(k + 1), x]) });
  return out;
}
