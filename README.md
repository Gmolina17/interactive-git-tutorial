# GitHub from Zero: interactive practice

A static, in-browser course for learning Git and GitHub by doing. You type real `git` and `gh` commands into a terminal themed for your system (macOS zsh, Windows PowerShell or Ubuntu bash), edit files in a practice editor, and click through a practice copy of GitHub. English and Spanish.

Everything is simulated in the page: there are no accounts and no network requests. The project, people and issues (`acme/sales-reports`, Ana Rojas, Luis Mora) are made up.

## What it covers

17 lessons in seven chapters:

- **Basics:** what Git and GitHub are, finding your way around folders.
- **One-time setup:** installing Git, `git config`, `gh auth login`.
- **The everyday loop:** clone; an issue and a branch; edit, check, stage, commit; push; pull request; code review; merge, pull and clean up.
- **When work collides:** a merge conflict, resolved line by line.
- **GitHub CLI:** the whole loop in `gh` commands; reviewing a teammate's pull request.
- **Undo and rescue:** `restore`, `reset`, `amend`, `stash`, `reflog`, `revert`.
- **In your editor:** the same loop from VS Code's Source Control view and PyCharm's Commit window.

A short guide, **How it works**, opens on the first visit: a map of the screen, how a step works, and the system and language settings. It stays one click away in the sidebar. Plus a cheat sheet of every command.

## Run it locally

It is plain HTML, CSS and JavaScript modules with no build step. Serve the folder with any static server, for example:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Tests

Each lesson is replayed headlessly on all three systems:

```bash
npm test
```

## Layout

- `js/sim/`: the simulated world: file system, Git engine, practice GitHub server, shells, `gh`.
- `js/engine/`: the lesson runner.
- `js/lessons/`: one file per lesson (see `docs/LESSON_GUIDE.md` to write one).
- `js/ui/` and `js/app.js`: terminal, GitHub panel, editor, IDE windows, and the course shell.
- `css/`: the course shell and the terminal, GitHub and editor themes.
