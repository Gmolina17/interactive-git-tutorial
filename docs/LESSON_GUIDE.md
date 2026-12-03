# Writing a lesson

The tutorial is a static site. The learner types real `git` / `gh` commands into a simulated terminal (themed for macOS zsh, Windows PowerShell or Linux bash), edits files in a practice editor, and clicks a simulated GitHub web panel. Everything runs in one shared simulated world in `js/sim/`. Nothing is real: no network, no accounts.

**Read first:** `js/lessons/05-first-commit.js` (the golden lesson: copy its shape exactly), `js/sim/fixtures.js` (starting worlds and the made-up project), `js/engine/lesson.js` (`helpers()` and `ran()` available to checks), `js/sim/actions.js` (clickable actions), and skim `js/sim/git.js` / `js/sim/gh.js` to see which commands and flags exist and what they print.

**Source content:** `GitHub-from-Zero.pdf` in the project root (read it with the Read tool and a `pages` range). Lessons follow its made-up project: repository `acme/sales-reports`, issue #42 "Add monthly revenue query", issue #39 "Export fails on empty months", next PR number 57, the learner is Ana Rojas (`ana-rojas`), teammate Luis Mora (`luis-mora`). Keep to it. Invent no real people or companies.

## File and test

- One lesson per file: `js/lessons/NN-id.js`, `export default { ... }`. Edit only your own lesson files. Do **not** edit `js/lessons/index.js` or anything in `js/sim/`, `js/engine/`, `tests/`.
- Test it: `node tests/run-lessons.mjs js/lessons/NN-id.js` (add `-v` to see the terminal output). It replays every step's `solution` on mac, win and linux and checks each step completes. It must print `0 failures` before you are done.

## Lesson shape

```js
export default {
  id: 'clone',                 // kebab-case, matches the file name after the number
  chapter: 'loop',             // basics | setup | loop | conflicts | cli | undo | editors
  title: { en, es },
  summary: { en, es },         // one sentence, shown on the lesson card
  minutes: 5,
  stage: 'configured',         // a fixtures STAGES value, OR:
  setup: ({ os }) => world,    // custom start: call buildWorld(stage, { os }) then adjust (sh(w, 'git ...'), w.server.teammateCommit(...), w.server.addReview(...)); end with `w.log = []`
  steps: [ ... ],
  outro: { en, es },
};
```

Step fields:

| field | required | meaning |
|---|---|---|
| `id` | yes | short id |
| `title` | yes | `{en, es}` |
| `body` | yes | `{en, es}`, the explanation shown before the task |
| `command` | when a command is typed | the exact suggested command, shown in a "Type this" chip |
| `hint` | yes | `{en, es}`, shown when the learner asks for help or gets it wrong |
| `check` | yes | `(c) => boolean`, run after every command (`c.ev.kind === 'cmd'`) and every click (`c.ev.kind === 'action'`). `c` has `ev`, `os`, and all of `helpers(w)` |
| `solution` | yes | array of items the test replays: a command string, `{ edit: { path, content | append | replace: [from, to] } }` (path relative to the repo root), or `{ action: 'gh.createPR', args: {...} }` |
| `wrong` | no | `(c) => ({en, es}) or null`: specific feedback when an event did not pass the check |
| `explain` | no | `{en, es}` shown after the step completes (what just happened) |
| `snippet` | no | text the practice editor's "Insert snippet" button pastes |
| `panel` | no | `'terminal' | 'github' | 'editor'`: which panel to bring forward when the step starts |
| `url` | no | GitHub panel URL to show when the step starts, e.g. `https://github.com/acme/sales-reports/pull/57` |
| `after` | no | `(w, c) => void`: runs once the step completes; use it for teammate activity (`w.server.addReview(REPO, 57, { by: 'luis-mora', state: 'CHANGES_REQUESTED', body })`, `w.server.teammateCommit(REPO, 'main', {...})`, `w.server.addComment(...)`) |

Text values are `{ en, es }`. Any value may instead be `{ mac, win, linux }` (per OS) or a function `(ctx) => value` with `ctx = { os, lang }`. Markup in body/hint/explain/outro: blank line = new paragraph, `` `code` ``, `**bold**`, lines starting `- ` are a list.

## Writing checks

- Prefer **state** checks (`isStaged(path)`, `branch() === '...'`, `pushedHead()`, `pr(57)?.state === 'merged'`, `cwdIs('~/projects/sales-reports')`) so any valid command passes (`git add .` and `git add file` both work).
- Commands that change no state (`git status`, `git log`, `gh pr view`) need `ran(c.ev, 'git status')`. `ran` ignores flags unless you name them: `ran(ev, 'git push -u')`.
- A step that wants a command to **fail on purpose** (to teach the error) checks `ev.kind === 'cmd' && ev.tool === 'git' && ev.sub === 'push' && ev.code !== 0` and explains the error in `explain`.
- Clicks in the GitHub panel emit `ev.kind === 'action'` with `ev.name` one of: `gh.navigate {url}`, `gh.createIssue {title, body}`, `gh.createBranchFromIssue {number}`, `gh.createPR {head, base, title, body, reviewers, draft}`, `gh.review {number, state: 'APPROVED'|'CHANGES_REQUESTED'|'COMMENTED', body}`, `gh.comment {number, body}`, `gh.merge {number, method: 'merge'|'squash'|'rebase'}`, `gh.deleteBranch {number}`, `gh.updateBranch {number}`, `gh.markReady {number}`, `gh.editPR {number, title, body}` (Edit on the PR description; `gh pr edit 57 --body "..."` does the same). The editor emits `editor.save {path (absolute), content}`. In checks, prefer the resulting state (`pr(57)?.state === 'merged'`) over the event.

## What the UI offers (you can refer to these in the text)

- **Terminal**: history with up/down arrows, Tab completion, `clear`/`cls`.
- **Practice editor**: opens with `code <file>`; has **Save**, **Insert snippet** (pastes the step's `snippet`). A file with conflict markers shows **Accept current**, **Accept incoming**, **Accept both** above each conflict, like VS Code.
- **GitHub panel** (looks like GitHub): repository page with **Code / Issues / Pull requests** tabs and a branch picker; after a push, a yellow banner with **Compare & pull request**; the compare page has title, description, reviewers, **Create pull request** (dropdown: draft); a PR page with **Conversation / Commits / Files changed** tabs, reviews, the **Merge pull request** button with its dropdown (**Create a merge commit**, **Squash and merge**, **Rebase and merge**) and **Confirm**, then **Delete branch**; on someone else's PR, **Review changes** (Comment / Approve / Request changes); an issue page with **Development → Create a branch**.
- A **four places** strip (Working folder, Staging, Local repo, origin/GitHub) and a commit-history rail update live.

## Rules

- Mixed audience: analysts and SQL people new to Git, and junior developers. Plain language first; one idea per step; 4 to 9 steps per lesson; each body 1 to 3 short paragraphs.
- Spanish: neutral Latin American, natural, not a word-for-word copy. Keep Git terms in English and explain them once (e.g. "preparar (stage)"). Commands and Git output always stay in English.
- **One command per step.** No `&&`, no `touch`, no `echo >`: they break or differ on Windows PowerShell. To create or change a file, use `code <file>` and an `{ edit }` solution. Forward-slash paths work on every OS.
- Use OS-specific text only where it genuinely differs (installing Git: `brew install git` / `winget install --id Git.Git -e` / `sudo apt install git`).
- Never put a password, token or secret field or value in a lesson. Sign-in (`gh auth login`) is output only.
- Every step must be completable by typing the `command` exactly as shown, on all three OSes.
- If the engine is missing a command, flag, or behaviour you need, or prints something unrealistic, do **not** patch it: work around it, and list it under "ENGINE ISSUES" in your final report with the exact command and what real Git/gh would do.

## Final report

Reply with: the files you wrote, one line per lesson (id, steps, what it teaches), the test output's last line, and ENGINE ISSUES (or "none").

## Editor-tour lessons (VS Code, PyCharm)

Set `ide: 'vscode'` or `ide: 'pycharm'` on the lesson and `panel: 'ide'` on steps that use it. The panel then shows a practice copy of that editor (`js/ui/ide.js`; read it to see exactly which buttons exist and which git command each runs). Every button runs a real command through `act('ide.run', { command })`, so the world changes exactly as if the learner typed it, a `{kind:'cmd'}` event fires with the usual `tool`/`sub`, and the IDE's bottom console lists the command. Checks stay state-based (`isStaged`, `headMessage()`, `pushedHead()`, `branch()`), so a learner who uses the terminal instead still passes.

- **VS Code** (Source Control view): message box; **Commit** button (smart commit: with nothing staged it runs `git add -A` first) with a dropdown (**Commit**, **Commit & Push**, **Commit & Sync**); groups **Staged Changes** (− Unstage → `git restore --staged <f>`), **Changes** (+ Stage → `git add <f>`, ↺ Discard → `git restore <f>`, header + Stage All → `git add .`); after a commit the button becomes **Publish Branch** (`git push -u origin <b>`) or **Sync Changes 1↑** (`git pull` if behind, then `git push`); `···` menu with Pull/Push/Fetch; status bar branch name opens a quick pick (**Create new branch…** → `git switch -c <name>`, or pick a branch → `git switch <b>`). Clicking a file opens it in the practice editor.
- **PyCharm** (Commit tool window, ⌘K / Ctrl+K): changed files with checkboxes (tracked files checked, **Unversioned Files** unchecked by default); commit message; **Commit** (runs `git add <checked files>` then `git commit -m`) and **Commit and Push…** (commit, then the **Push Commits** dialog → **Push** runs `git push`, or `git push -u origin <b>` for a new branch); the branch widget in the toolbar opens a popup with **Update Project…** (`git pull`), **Push…**, **New Branch…** (`git switch -c`), and local/remote branches (`git switch`). Clicking a file name opens it in the practice editor.
- Solutions for button steps: `{ action: 'ide.run', args: { command: 'git add queries/monthly_revenue.sql' } }` (the exact command that button runs). File edits are still `{ edit: {...} }`.
- In the step text, name the buttons exactly as above and say which command each one runs, so the learner connects the click to the command they already know.
