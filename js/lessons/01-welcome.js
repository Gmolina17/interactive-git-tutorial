// Lesson 1: what Git and GitHub are, and moving around in a terminal.
// Source: GitHub-from-Zero.pdf, chapters 1-2 (pages 3-8).
import { ran } from '../engine/lesson.js';

export default {
  id: 'welcome',
  chapter: 'basics',
  title: { en: 'Git and GitHub, and your terminal', es: 'Git y GitHub, y tu terminal' },
  summary: {
    en: 'Learn the difference between Git and GitHub, and find your way around folders with pwd, ls and cd.',
    es: 'Aprende la diferencia entre Git y GitHub, y muévete entre carpetas con pwd, ls y cd.',
  },
  minutes: 5,
  stage: 'configured',
  places: true, // show the four-places strip (empty until a project is cloned)
  steps: [
    {
      id: 'pwd',
      title: { en: 'Where am I?', es: '¿Dónde estoy?' },
      body: {
        en: {
          mac: 'Two names, two things. **Git** is a program on your computer that saves snapshots of your files. **GitHub** is a website that keeps a shared copy of that history for the team.\n\nYou talk to Git by typing commands in a terminal (on a Mac, the **Terminal** app). A terminal is always "standing" in one folder. Ask which one:',
          win: 'Two names, two things. **Git** is a program on your computer that saves snapshots of your files. **GitHub** is a website that keeps a shared copy of that history for the team.\n\nYou talk to Git by typing commands in a terminal (on Windows, **PowerShell**; `pwd`, `ls` and `cd` work there too). A terminal is always "standing" in one folder. Ask which one:',
          linux: 'Two names, two things. **Git** is a program on your computer that saves snapshots of your files. **GitHub** is a website that keeps a shared copy of that history for the team.\n\nYou talk to Git by typing commands in a terminal. A terminal is always "standing" in one folder. Ask which one:',
        },
        es: {
          mac: 'Dos nombres, dos cosas. **Git** es un programa en tu computadora que guarda fotos (snapshots) de tus archivos. **GitHub** es un sitio web que guarda una copia compartida de ese historial para el equipo.\n\nA Git le hablas escribiendo comandos en una terminal (en Mac, la app **Terminal**). Una terminal siempre está "parada" en una carpeta. Pregunta en cuál:',
          win: 'Dos nombres, dos cosas. **Git** es un programa en tu computadora que guarda fotos (snapshots) de tus archivos. **GitHub** es un sitio web que guarda una copia compartida de ese historial para el equipo.\n\nA Git le hablas escribiendo comandos en una terminal (en Windows, **PowerShell**; ahí también funcionan `pwd`, `ls` y `cd`). Una terminal siempre está "parada" en una carpeta. Pregunta en cuál:',
          linux: 'Dos nombres, dos cosas. **Git** es un programa en tu computadora que guarda fotos (snapshots) de tus archivos. **GitHub** es un sitio web que guarda una copia compartida de ese historial para el equipo.\n\nA Git le hablas escribiendo comandos en una terminal. Una terminal siempre está "parada" en una carpeta. Pregunta en cuál:',
        },
      },
      command: 'pwd',
      hint: {
        en: 'Type `pwd` and press Enter. It stands for "print working directory".',
        es: 'Escribe `pwd` y presiona Enter. Significa "print working directory" (mostrar la carpeta actual).',
      },
      check: ({ ev }) => ran(ev, 'pwd'),
      explain: {
        en: {
          mac: 'That is your **home folder**, `/Users/ana`. The terminal writes it as `~` for short.',
          win: 'PowerShell shows the answer under **Path**: `C:\\Users\\ana`, your home folder. You can also write it as `~`.',
          linux: 'That is your **home folder**, `/home/ana`. The terminal writes it as `~` for short.',
        },
        es: {
          mac: 'Esa es tu **carpeta personal** (home), `/Users/ana`. La terminal la abrevia como `~`.',
          win: 'PowerShell muestra la respuesta debajo de **Path**: `C:\\Users\\ana`, tu carpeta personal (home). También puedes escribirla como `~`.',
          linux: 'Esa es tu **carpeta personal** (home), `/home/ana`. La terminal la abrevia como `~`.',
        },
      },
      solution: ['pwd'],
    },
    {
      id: 'ls',
      title: { en: 'What is here?', es: '¿Qué hay aquí?' },
      body: {
        en: '`ls` lists the files and folders where you are standing. Look for a folder called `projects`: that is where you will keep every repository.\n\nA **repository** ("repo") is a project folder plus its complete history.',
        es: '`ls` lista los archivos y carpetas de la carpeta donde estás. Busca una carpeta llamada `projects`: ahí vas a guardar todos tus repositorios.\n\nUn **repositorio** ("repo") es una carpeta de proyecto más todo su historial.',
      },
      command: 'ls',
      hint: {
        en: { mac: 'Type `ls` (lowercase L, S).', linux: 'Type `ls` (lowercase L, S).', win: 'Type `ls`. In PowerShell `dir` does the same thing.' },
        es: { mac: 'Escribe `ls` (L y S minúsculas).', linux: 'Escribe `ls` (L y S minúsculas).', win: 'Escribe `ls`. En PowerShell `dir` hace lo mismo.' },
      },
      check: ({ ev, cwdIs }) => ran(ev, 'ls') && cwdIs('~'),
      solution: ['ls'],
    },
    {
      id: 'cd',
      title: { en: 'Step into projects', es: 'Entra a projects' },
      body: {
        en: '`cd` means "change directory". Move into the `projects` folder.\n\nTip: type `cd pro` and press **Tab**; the terminal finishes the name for you.',
        es: '`cd` significa "change directory" (cambiar de carpeta). Entra a la carpeta `projects`.\n\nTruco: escribe `cd pro` y presiona **Tab**; la terminal completa el nombre por ti.',
      },
      command: 'cd projects',
      hint: {
        en: 'Type `cd projects`. Spelling counts: it is the folder name you saw in `ls`.',
        es: 'Escribe `cd projects`. La ortografía importa: es el nombre de carpeta que viste con `ls`.',
      },
      check: ({ cwdIs }) => cwdIs('~/projects'),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'cd' && ev.code !== 0
        ? { en: 'That folder does not exist here. Check the spelling: `cd projects`.', es: 'Esa carpeta no existe aquí. Revisa la ortografía: `cd projects`.' }
        : null),
      explain: {
        en: 'Look at the prompt: it now shows `projects`. You moved without opening any window.',
        es: 'Mira el prompt (la línea donde escribes): ahora muestra `projects`. Te moviste sin abrir ninguna ventana.',
      },
      solution: ['cd projects'],
    },
    {
      id: 'ls-empty',
      title: { en: 'Look inside', es: 'Mira adentro' },
      body: {
        en: 'Run `ls` again. Your work can live in four places:\n\n- **Working folder**: the files you see and edit, what `ls` shows\n- **Staging**: changes picked for the next snapshot\n- **Local repository**: the snapshots saved on your computer\n- **origin**: the team\'s copy on GitHub\n\nThe strip below shows all four. You have no project on this computer yet, so the first three have nothing in them.',
        es: 'Ejecuta `ls` otra vez. Tu trabajo puede estar en cuatro lugares:\n\n- **Carpeta de trabajo**: los archivos que ves y editas, lo que muestra `ls`\n- **Preparación (staging)**: los cambios elegidos para la próxima foto\n- **Repositorio local**: las fotos guardadas en tu computadora\n- **origin**: la copia del equipo en GitHub\n\nLa franja de abajo muestra los cuatro. Todavía no tienes ningún proyecto en esta computadora, así que en los tres primeros no hay nada.',
      },
      command: 'ls',
      hint: { en: 'Type `ls` while you are inside `projects`.', es: 'Escribe `ls` mientras estás dentro de `projects`.' },
      check: ({ ev, cwdIs }) => ran(ev, 'ls') && cwdIs('~/projects'),
      explain: {
        en: 'Nothing printed: the folder is empty. That is normal. In a later lesson you will **clone** the team\'s project into it.',
        es: 'No salió nada: la carpeta está vacía. Es normal. En una lección más adelante vas a **clonar** (clone) el proyecto del equipo aquí.',
      },
      solution: ['ls'],
    },
    {
      id: 'cd-up',
      title: { en: 'Go back up', es: 'Vuelve hacia arriba' },
      body: {
        en: '`..` means "the folder above this one". Go back to your home folder.',
        es: '`..` significa "la carpeta de arriba". Vuelve a tu carpeta personal.',
      },
      command: 'cd ..',
      hint: {
        en: 'Type `cd ..` with a space between `cd` and the two dots. `cd ~` also works.',
        es: 'Escribe `cd ..` con un espacio entre `cd` y los dos puntos. `cd ~` también funciona.',
      },
      check: ({ ev, cwdIs }) => ev.kind === 'cmd' && ev.tool === 'cd' && cwdIs('~'),
      solution: ['cd ..'],
    },
    {
      id: 'version',
      title: { en: 'Is Git installed?', es: '¿Está instalado Git?' },
      body: {
        en: 'Git is a program, so you can ask it for its version. It runs entirely on your machine: no internet, no account.\n\nGitHub is the website it talks to. You reach GitHub through the browser or the `gh` command, which comes later.',
        es: 'Git es un programa, así que puedes preguntarle su versión. Funciona completamente en tu máquina: sin internet y sin cuenta.\n\nGitHub es el sitio web con el que habla. A GitHub llegas con el navegador o con el comando `gh`, que verás más adelante.',
      },
      command: 'git --version',
      hint: {
        en: 'Type `git --version` (two dashes before `version`).',
        es: 'Escribe `git --version` (dos guiones antes de `version`).',
      },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'git' && ev.code === 0 && ['--version', '-v', 'version'].includes(ev.argv[1]),
      wrong: ({ ev }) => (ev.kind === 'cmd' && ev.tool === 'git' && ev.argv[1] === '-version'
        ? { en: 'Use two dashes: `git --version`.', es: 'Usa dos guiones: `git --version`.' }
        : null),
      explain: {
        en: 'Git answered with its version number. Yours may differ on a real computer; anything from the last few years is fine.',
        es: 'Git respondió con su número de versión. En una computadora real el tuyo puede ser otro; cualquiera de los últimos años sirve.',
      },
      solution: ['git --version'],
    },
  ],
  outro: {
    en: 'You know the difference: **Git** is the program on your computer, **GitHub** is the website that holds the team\'s copy. You can also find your way around with `pwd`, `ls` and `cd`. Next: set Git up with your name and sign in to GitHub.',
    es: 'Ya sabes la diferencia: **Git** es el programa en tu computadora y **GitHub** es el sitio web que guarda la copia del equipo. También sabes moverte con `pwd`, `ls` y `cd`. Lo siguiente: configurar Git con tu nombre e iniciar sesión en GitHub.',
  },
};
