// Lesson 3: clone the team's repository and look around it.
// Source: GitHub-from-Zero.pdf, chapter 4 step 1 (page 11), plus "Repository" and "Commit" from chapter 2.
import { ran } from '../engine/lesson.js';
import { URL } from '../sim/fixtures.js';

const DEST = '~/projects/sales-reports';

export default {
  id: 'clone',
  chapter: 'loop',
  title: { en: 'Clone the project', es: 'Clona el proyecto' },
  summary: {
    en: 'Copy the team\'s sales-reports repository from GitHub to your computer, with its whole history.',
    es: 'Copia el repositorio sales-reports del equipo desde GitHub a tu computadora, con todo su historial.',
  },
  minutes: 5,
  stage: 'configured',
  places: true, // show the four-places strip
  steps: [
    {
      id: 'cd-projects',
      title: { en: 'Go to your projects folder', es: 'Ve a tu carpeta de proyectos' },
      body: {
        en: 'This is the team\'s repository on GitHub, `acme/sales-reports`. The green **Code** button gives you its HTTPS address; you will use it in the next step.\n\nFirst, in the terminal, go to the folder where you keep projects:',
        es: 'Este es el repositorio del equipo en GitHub, `acme/sales-reports`. El botón verde **Code** te da su dirección HTTPS; la usarás en el siguiente paso.\n\nPrimero, en la terminal, ve a la carpeta donde guardas tus proyectos:',
      },
      panel: 'github',
      url: 'https://github.com/acme/sales-reports',
      command: 'cd projects',
      hint: {
        en: 'Type `cd projects`. `cd ~/projects` works from anywhere.',
        es: 'Escribe `cd projects`. `cd ~/projects` funciona desde cualquier carpeta.',
      },
      check: ({ cwdIs }) => cwdIs('~/projects'),
      solution: ['cd projects'],
    },
    {
      id: 'clone',
      title: { en: 'Clone the repository', es: 'Clona el repositorio' },
      body: {
        en: '**Cloning** downloads the project: every file and its complete history. You clone a project once; after that you only pull new changes.',
        es: '**Clonar** (clone) descarga el proyecto: todos los archivos y todo su historial. Un proyecto se clona una sola vez; después solo traes los cambios nuevos con pull.',
      },
      command: `git clone ${URL}`,
      hint: {
        en: `Type \`git clone\` followed by the address from the Code button: \`git clone ${URL}\`. Tab completion does not know web addresses, so type it in full.`,
        es: `Escribe \`git clone\` seguido de la dirección del botón Code: \`git clone ${URL}\`. Tab no completa direcciones web, así que escríbela completa.`,
      },
      check: ({ w }) => w.repos.has(w.resolve(DEST)),
      wrong: ({ ev, cwdIs }) => {
        if (ev.kind !== 'cmd' || ev.tool !== 'git' || ev.sub !== 'clone') return null;
        if (!cwdIs('~/projects')) return { en: 'You are not in `projects`. Run `cd ~/projects` and clone there.', es: 'No estás en `projects`. Ejecuta `cd ~/projects` y clona ahí.' };
        if (ev.code !== 0) return { en: 'Git could not find that repository. Check the address letter by letter: it ends in `sales-reports.git`.', es: 'Git no encontró ese repositorio. Revisa la dirección letra por letra: termina en `sales-reports.git`.' };
        return null;
      },
      explain: {
        en: 'Git created a folder named `sales-reports` and filled it.\n\nWith the GitHub CLI the same thing is `gh repo clone acme/sales-reports`.\n\nLook at the **Where your work is** strip at the bottom: it now shows your project in four boxes, left to right: your folder, staging, your local repository and GitHub. Each time work moves, the box that changed lights up and stays marked, and the note under the strip\'s title says what moved.',
        es: 'Git creó una carpeta llamada `sales-reports` y la llenó.\n\nCon GitHub CLI lo mismo se hace con `gh repo clone acme/sales-reports`.\n\nMira la franja **Dónde está tu trabajo**, abajo: ya muestra tu proyecto en cuatro cajas, de izquierda a derecha: tu carpeta, staging, tu repositorio local y GitHub. Cada vez que algo se mueva, la caja que cambió se ilumina y queda marcada, y la nota bajo el título de la franja dice qué se movió.',
      },
      solution: [`git clone ${URL}`],
    },
    {
      id: 'cd-repo',
      title: { en: 'Step into the project', es: 'Entra al proyecto' },
      body: {
        en: 'Cloning does not move you. Step into the new folder: from now on, Git commands work on this project.',
        es: 'Clonar no te mueve de carpeta. Entra a la carpeta nueva: desde ahora, los comandos de Git trabajan sobre este proyecto.',
      },
      command: 'cd sales-reports',
      hint: {
        en: 'Type `cd sales-reports`. Try `cd sa` and Tab.',
        es: 'Escribe `cd sales-reports`. Prueba `cd sa` y Tab.',
      },
      check: ({ cwdIs }) => cwdIs(DEST),
      solution: ['cd sales-reports'],
    },
    {
      id: 'ls',
      title: { en: 'See the files', es: 'Mira los archivos' },
      body: {
        en: 'These are the files in your **working folder**: the ones you open and edit.',
        es: 'Estos son los archivos de tu **carpeta de trabajo**: los que abres y editas.',
      },
      command: 'ls',
      hint: { en: 'Type `ls`.', es: 'Escribe `ls`.' },
      check: ({ ev, cwdIs }) => ran(ev, 'ls') && cwdIs(DEST),
      explain: {
        en: {
          mac: '`queries/` holds the SQL, `scripts/` the Python helpers, and `README.md` explains the project.\n\nThe history lives in a hidden folder, `.git`. `ls -a` shows it, with `.gitignore`. Never edit `.git` by hand.',
          linux: '`queries/` holds the SQL, `scripts/` the Python helpers, and `README.md` explains the project.\n\nThe history lives in a hidden folder, `.git`. `ls -a` shows it, with `.gitignore`. Never edit `.git` by hand.',
          win: '`queries` holds the SQL, `scripts` the Python helpers, `README.md` explains the project, and `.gitignore` lists what Git must ignore.\n\nThe history lives in a hidden folder, `.git`. `ls -Force` shows it. Never edit `.git` by hand.',
        },
        es: {
          mac: '`queries/` tiene el SQL, `scripts/` los ayudantes en Python y `README.md` explica el proyecto.\n\nEl historial vive en una carpeta oculta, `.git`. `ls -a` la muestra, junto con `.gitignore`. Nunca edites `.git` a mano.',
          linux: '`queries/` tiene el SQL, `scripts/` los ayudantes en Python y `README.md` explica el proyecto.\n\nEl historial vive en una carpeta oculta, `.git`. `ls -a` la muestra, junto con `.gitignore`. Nunca edites `.git` a mano.',
          win: '`queries` tiene el SQL, `scripts` los ayudantes en Python, `README.md` explica el proyecto y `.gitignore` lista lo que Git debe ignorar.\n\nEl historial vive en una carpeta oculta, `.git`. `ls -Force` la muestra. Nunca edites `.git` a mano.',
        },
      },
      solution: ['ls'],
    },
    {
      id: 'log',
      title: { en: 'Read the history', es: 'Lee el historial' },
      body: {
        en: 'A **commit** is one saved snapshot, with an ID and a message. Each commit remembers the one before it, so the history is a chain. Show it, one line per commit:',
        es: 'Un **commit** es una foto guardada del proyecto, con un ID y un mensaje. Cada commit recuerda al anterior, así que el historial es una cadena. Muéstralo, una línea por commit:',
      },
      command: 'git log --oneline',
      hint: { en: 'Type `git log --oneline`.', es: 'Escribe `git log --oneline`.' },
      check: ({ ev }) => ran(ev, 'git log'),
      explain: {
        en: 'Newest first. The chain starts at `a1b2c3d` (Ana, "Create customers table"), then Luis\'s `7e41f09`, then `b45e0d1`, up to `c09d2aa`.\n\n**HEAD** is Git\'s name for "the commit you are standing on". `origin/main` is where `main` was on GitHub when you cloned.',
        es: 'Lo más nuevo primero. La cadena empieza en `a1b2c3d` (Ana, "Create customers table"), sigue con `7e41f09` de Luis, luego `b45e0d1`, hasta `c09d2aa`.\n\n**HEAD** es el nombre que usa Git para "el commit en el que estás ahora". `origin/main` es donde estaba `main` en GitHub cuando clonaste.',
      },
      solution: ['git log --oneline'],
    },
    {
      id: 'remote',
      title: { en: 'Meet origin', es: 'Conoce a origin' },
      body: {
        en: 'Your copy is the **local** repository. The copy on GitHub is the **remote**, and Git gave it a nickname when you cloned. See it:',
        es: 'Tu copia es el repositorio **local**. La copia en GitHub es el **remoto** (remote), y Git le puso un apodo cuando clonaste. Míralo:',
      },
      command: 'git remote -v',
      hint: {
        en: 'Type `git remote -v`. `-v` means "verbose": show the addresses too.',
        es: 'Escribe `git remote -v`. `-v` significa "verbose" (detallado): muestra también las direcciones.',
      },
      check: ({ ev }) => ran(ev, 'git remote -v') || ran(ev, 'git remote --verbose'),
      wrong: ({ ev }) => (ran(ev, 'git remote')
        ? { en: 'That printed only the name. Add `-v` to see the address: `git remote -v`.', es: 'Eso solo mostró el nombre. Agrega `-v` para ver la dirección: `git remote -v`.' }
        : null),
      explain: {
        en: '`origin` is the nickname for the GitHub copy. **fetch** is where you download from, **push** is where you upload to; here both are the same address. Commands like `git push origin` use this name.',
        es: '`origin` es el apodo de la copia en GitHub. **fetch** es de donde descargas y **push** es a donde subes; aquí las dos son la misma dirección. Comandos como `git push origin` usan este nombre.',
      },
      solution: ['git remote -v'],
    },
    {
      id: 'status',
      title: { en: 'Check the status', es: 'Revisa el estado' },
      body: {
        en: 'Finish with the command you will use most. It tells you which branch you are on and whether anything changed.',
        es: 'Termina con el comando que más vas a usar. Te dice en qué rama estás y si algo cambió.',
      },
      command: 'git status',
      hint: { en: 'Type `git status`.', es: 'Escribe `git status`.' },
      check: ({ ev }) => ran(ev, 'git status'),
      explain: {
        en: 'You are on `main`, **up to date with \'origin/main\'**, and the working tree is **clean**: nothing changed yet. Your copy matches the team\'s.\n\nNote: "up to date" compares with what you last downloaded. Git does not check GitHub again until you fetch or pull.',
        es: 'Estás en `main`, **up to date with \'origin/main\'** (al día con origin/main), y el árbol de trabajo está **clean** (limpio): nada cambió todavía. Tu copia es igual a la del equipo.\n\nOjo: "up to date" compara con lo último que descargaste. Git no vuelve a revisar GitHub hasta que haces fetch o pull.',
      },
      solution: ['git status'],
    },
  ],
  outro: {
    en: 'You have the project on your computer: the files, the whole history, and `origin` pointing back to GitHub. You never clone this project again; from here on you **pull**. Next: pick issue #42 and make a branch for it.',
    es: 'Ya tienes el proyecto en tu computadora: los archivos, todo el historial y `origin` apuntando a GitHub. No vuelves a clonar este proyecto; desde ahora haces **pull**. Lo siguiente: tomar el issue #42 y crear una rama para él.',
  },
};
