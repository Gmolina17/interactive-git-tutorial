// Lesson 2: one-time setup on a fresh machine: identity, default branch, GitHub sign-in.
// Source: GitHub-from-Zero.pdf, chapter 3 (pages 9-10) and chapter 6 "Sign in" (pages 18-19).
import { ran } from '../engine/lesson.js';

/** Global git config value, matching the key case-insensitively like real Git. */
const cfg = (w, key) => {
  const hit = Object.entries(w.config).find(([k]) => k.toLowerCase() === key.toLowerCase());
  return hit ? String(hit[1]).trim() : '';
};

/** Shared feedback for a `git config` set that forgot --global (outside a repo it fails). */
const noGlobal = ({ ev }) => {
  if (ev.kind === 'cmd' && ev.error === 'quote') return { en: 'A quote is missing. Put the value between two double quotes.', es: 'Falta una comilla. Pon el valor entre dos comillas dobles.' };
  if (ev.kind !== 'cmd' || ev.tool !== 'git' || ev.sub !== 'config') return null;
  if (ev.code !== 0 && !ev.argv.includes('--global')) {
    return { en: 'Add `--global` right after `git config`. Without it Git looks for a repository, and you are not in one.', es: 'Añade `--global` justo después de `git config`. Sin eso Git busca un repositorio, y no estás en uno.' };
  }
  return null;
};

export default {
  id: 'setup',
  chapter: 'setup',
  title: { en: 'One-time setup', es: 'Configuración inicial' },
  summary: {
    en: 'Tell Git who you are, set main as the default branch, and sign in to GitHub. Once per computer.',
    es: 'Dile a Git quién eres, usa main como rama por defecto e inicia sesión en GitHub. Una sola vez por computadora.',
  },
  minutes: 6,
  stage: 'blank',
  steps: [
    {
      id: 'version',
      title: { en: 'Check that Git is installed', es: 'Comprueba que Git está instalado' },
      body: {
        en: {
          mac: 'This is a fresh computer. On a real Mac you install Git with `brew install git`, or by running `git --version` and accepting the prompt to install Apple\'s command line tools.\n\nHere Git is already installed. Confirm it:',
          win: 'This is a fresh computer. On a real Windows machine you install Git with `winget install --id Git.Git -e` (or the installer from git-scm.com). It also brings Git Credential Manager, which handles signing in.\n\nHere Git is already installed. Confirm it:',
          linux: 'This is a fresh computer. On real Debian or Ubuntu you install Git with `sudo apt install git` (on Fedora, `sudo dnf install git`).\n\nHere Git is already installed. Confirm it:',
        },
        es: {
          mac: 'Esta es una computadora nueva. En una Mac real instalas Git con `brew install git`, o ejecutando `git --version` y aceptando la instalación de las herramientas de línea de comandos de Apple.\n\nAquí Git ya está instalado. Compruébalo:',
          win: 'Esta es una computadora nueva. En un Windows real instalas Git con `winget install --id Git.Git -e` (o con el instalador de git-scm.com). También trae Git Credential Manager, que se encarga de iniciar sesión.\n\nAquí Git ya está instalado. Compruébalo:',
          linux: 'Esta es una computadora nueva. En Debian o Ubuntu reales instalas Git con `sudo apt install git` (en Fedora, `sudo dnf install git`).\n\nAquí Git ya está instalado. Compruébalo:',
        },
      },
      command: 'git --version',
      hint: { en: 'Type `git --version` (two dashes).', es: 'Escribe `git --version` (dos guiones).' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'git' && ev.code === 0 && ['--version', '-v', 'version'].includes(ev.argv[1]),
      solution: ['git --version'],
    },
    {
      id: 'name',
      title: { en: 'Tell Git your name', es: 'Dile a Git tu nombre' },
      body: {
        en: 'Every commit is stamped with a name and an email. You set them once and Git uses them from then on.\n\n`--global` means "for every repository on this computer". Use Ana\'s name, or type your own between the quotes.',
        es: 'Cada commit lleva un nombre y un correo. Los configuras una vez y Git los usa desde entonces.\n\n`--global` significa "para todos los repositorios de esta computadora". Usa el nombre de Ana o escribe el tuyo entre las comillas.',
      },
      command: 'git config --global user.name "Ana Rojas"',
      hint: {
        en: 'Keep the double quotes, because the name has a space: `git config --global user.name "Ana Rojas"`.',
        es: 'Deja las comillas dobles, porque el nombre tiene un espacio: `git config --global user.name "Ana Rojas"`.',
      },
      check: ({ w }) => cfg(w, 'user.name') !== '',
      wrong: noGlobal,
      solution: ['git config --global user.name "Ana Rojas"'],
    },
    {
      id: 'email',
      title: { en: 'Tell Git your email', es: 'Dile a Git tu correo' },
      body: {
        en: 'Use the email of your GitHub account. That is how GitHub links your commits to your profile.',
        es: 'Usa el correo de tu cuenta de GitHub. Así GitHub vincula tus commits con tu perfil.',
      },
      command: 'git config --global user.email "ana.rojas@acme.com"',
      hint: {
        en: 'Same shape as the name: `git config --global user.email "ana.rojas@acme.com"`.',
        es: 'Igual que el nombre: `git config --global user.email "ana.rojas@acme.com"`.',
      },
      check: ({ w }) => cfg(w, 'user.email').includes('@'),
      wrong: (c) => noGlobal(c) || (c.ev.kind === 'cmd' && c.ev.sub === 'config' && c.ev.code === 0 && cfg(c.w, 'user.email') && !cfg(c.w, 'user.email').includes('@')
        ? { en: 'That does not look like an email address. Run it again with an address that has an `@`.', es: 'Eso no parece un correo. Ejecútalo otra vez con una dirección que tenga `@`.' }
        : null),
      solution: ['git config --global user.email "ana.rojas@acme.com"'],
    },
    {
      id: 'default-branch',
      title: { en: 'Name the main branch main', es: 'Llama main a la rama principal' },
      body: {
        en: 'A **branch** is a line of work. The main line is called `main`, and GitHub uses that name too. This setting makes every new repository start on `main`.',
        es: 'Una **rama** (branch) es una línea de trabajo. La línea principal se llama `main`, y GitHub también usa ese nombre. Este ajuste hace que cada repositorio nuevo empiece en `main`.',
      },
      command: 'git config --global init.defaultBranch main',
      hint: {
        en: 'Type `git config --global init.defaultBranch main`. No quotes needed: the value has no spaces.',
        es: 'Escribe `git config --global init.defaultBranch main`. No hacen falta comillas: el valor no tiene espacios.',
      },
      check: ({ w }) => cfg(w, 'init.defaultBranch') === 'main',
      wrong: noGlobal,
      solution: ['git config --global init.defaultBranch main'],
    },
    {
      id: 'list',
      title: { en: 'Check what is set', es: 'Revisa lo que configuraste' },
      body: {
        en: '`--list` prints every global setting, one `key=value` per line. Use it whenever you are not sure what Git thinks your name is.',
        es: '`--list` muestra cada ajuste global, uno por línea con la forma `clave=valor`. Úsalo cuando tengas dudas sobre qué nombre cree Git que tienes.',
      },
      command: 'git config --global --list',
      hint: { en: 'Type `git config --global --list`.', es: 'Escribe `git config --global --list`.' },
      check: ({ ev }) => ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'config' && ev.code === 0 && (ev.argv.includes('--list') || ev.argv.includes('-l')),
      explain: {
        en: 'Your three settings are there. Git saved them in a file called `.gitconfig` in your home folder.',
        es: 'Ahí están tus tres ajustes. Git los guardó en un archivo llamado `.gitconfig` en tu carpeta personal.',
      },
      solution: ['git config --global --list'],
    },
    {
      id: 'login',
      title: { en: 'Sign in to GitHub', es: 'Inicia sesión en GitHub' },
      body: {
        en: 'GitHub does not accept your account password from the terminal. The easy way in is the GitHub CLI, `gh`: it signs you in through the browser.\n\nOn a real computer it asks four questions (answer with the arrow keys and Enter), shows a **one-time code**, and opens github.com/login/device. You paste the code there, approve, and come back. Here the answers are filled in for you.',
        es: 'GitHub no acepta la contraseña de tu cuenta desde la terminal. La forma fácil de entrar es GitHub CLI, `gh`: inicia sesión a través del navegador.\n\nEn una computadora real te hace cuatro preguntas (respondes con las flechas y Enter), muestra un **código de un solo uso** y abre github.com/login/device. Pegas el código ahí, apruebas y vuelves. Aquí las respuestas ya vienen elegidas.',
      },
      command: 'gh auth login',
      hint: { en: 'Type `gh auth login`.', es: 'Escribe `gh auth login`.' },
      check: ({ w }) => !!w.gh.authed,
      explain: {
        en: 'Look at the third question, **Authenticate Git with your GitHub credentials? Yes**. That Yes matters: it lets plain `git push` and `git pull` use this same sign-in, so you never type a password or token.',
        es: 'Mira la tercera pregunta, **Authenticate Git with your GitHub credentials? Yes**. Ese Yes importa: hace que `git push` y `git pull` usen este mismo inicio de sesión, así nunca escribes una contraseña ni un token.',
      },
      solution: ['gh auth login'],
    },
    {
      id: 'status',
      title: { en: 'Confirm you are signed in', es: 'Confirma que iniciaste sesión' },
      body: {
        en: '`gh auth status` tells you which GitHub account this computer is using. Run it whenever a push is refused.',
        es: '`gh auth status` te dice qué cuenta de GitHub usa esta computadora. Ejecútalo cuando un push sea rechazado.',
      },
      command: 'gh auth status',
      hint: { en: 'Type `gh auth status`.', es: 'Escribe `gh auth status`.' },
      check: ({ ev }) => ran(ev, 'gh auth status'),
      explain: {
        en: '**Logged in to github.com account ana-rojas** and **Git operations protocol: https**: Git and `gh` are both ready.',
        es: '**Logged in to github.com account ana-rojas** y **Git operations protocol: https**: Git y `gh` están listos.',
      },
      solution: ['gh auth status'],
    },
  ],
  outro: {
    en: 'Setup is done, and you only do it once per computer.\n\nTwo habits before your first project:\n\n- A file named `.gitignore` at the top of a repository lists what Git must never track: local settings, exported data, `.env` files with credentials.\n- **Never commit secrets.** Passwords, connection strings and API keys do not belong in a repository. Once pushed, they stay in the history even if you delete the file, and the only real fix is to change the password.',
    es: 'La configuración está lista, y solo se hace una vez por computadora.\n\nDos hábitos antes de tu primer proyecto:\n\n- Un archivo llamado `.gitignore` en la raíz de un repositorio lista lo que Git nunca debe seguir: ajustes locales, datos exportados, archivos `.env` con credenciales.\n- **Nunca hagas commit de secretos.** Contraseñas, cadenas de conexión y claves de API no van en un repositorio. Una vez que haces push, quedan en el historial aunque borres el archivo, y la única solución real es cambiar la contraseña.',
  },
};
