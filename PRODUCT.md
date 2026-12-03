# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS with ES modules, no build step. Hosted on GitHub Pages from the repository `Gmolina17/interactive-git-tutorial` (public). Progress is kept in the browser (localStorage); there is no backend.

## Users

Anyone learning Git and GitHub for the first time, a mixed audience: analysts and database people who have never used version control (the audience of the source guide), and junior developers who code but have used Git little. They come to practise the real commands safely before doing them at work, usually at a desk on a laptop or desktop, on macOS, Windows or Linux.

## Product Purpose

An interactive Git tutorial in which the learner types real `git` and `gh` commands into a simulated terminal and watches the effect on a simulated GitHub. They walk the full team workflow end to end: one-time setup, clone, pick an issue, branch, edit files, `git status`, stage, commit, push, open a pull request, review, merge, pull, clean up, resolve a merge conflict, and undo mistakes. Success means a learner who finishes can do the same workflow on a real repository without a guide.

## Positioning

Nothing is real and nothing can break: the terminal, the file system, the remote and the GitHub website are all simulated in the page, so a learner can make every mistake (push rejected, conflict, committed to main) and recover from it. The lessons follow one consistent made-up project end to end, and the terminal adapts to the learner's own operating system so the shell, prompt and paths look like what they will see.

## Operating Context

- Simulated terminal themed per OS: macOS (zsh, Terminal), Windows (PowerShell, Windows Terminal), Linux (bash, GNOME terminal). Auto-detected, with a manual switch.
- Simulated GitHub website (named and styled as GitHub, per the user's explicit request) where the learner clicks "Compare & pull request", reviews, and merges. The same steps are also taught through the `gh` CLI.
- Simulated editor tours (VS Code, PyCharm source-control panels) mapping buttons back to commands.
- Lesson text in English and Spanish with a toggle; commands and Git output stay in English as they really are.

## Capabilities and Constraints

- Fictional data only: organisation `acme`, repository `acme/sales-reports` (SQL queries and Python scripts), issue #42 "Add monthly revenue query", PR #57, teammates Ana Rojas and Luis Mora. All of it is made up.
- No real network calls, no real accounts, no password or token fields anywhere. Sign-in steps are shown as simulated output only.
- Must run as static files under a GitHub Pages project path (relative URLs).

## Brand Commitments

The simulated hosting site is named GitHub and should look like GitHub (user decision). The tutorial itself is clearly a practice simulation, not GitHub.

## Evidence on Hand

- `GitHub-from-Zero.pdf`: the source guide (8 chapters: what GitHub is, concepts, setup, the ten-step workflow, merge conflicts, GitHub CLI, editors, cheat sheet). Lesson content is based on it.
- No testimonials, metrics or user counts exist; none may be invented.

## Product Principles

1. Type the real command. Every step is a real `git` or `gh` command with realistic output, never a button that does it for you.
2. Always show where the work is: working folder, staging area, local repository, remote. The learner should see each command move work between them.
3. Mistakes are lessons. Wrong commands get a helpful, specific hint, not a dead end.
4. One project, one story, from clone to merged PR.
5. Plain language first, depth on request, for a mixed audience.

## Accessibility & Inclusion

Keyboard-first (the terminal is the main input), visible focus, readable contrast in both terminal and guide, respects reduced motion, bilingual EN/ES.
