// Course registry. Order here is the order in the course drawer.
import welcome from './01-welcome.js';
import setup from './02-setup.js';
import clone from './03-clone.js';
import issueBranch from './04-issue-branch.js';
import firstCommit from './05-first-commit.js';
import push from './06-push.js';
import pullRequest from './07-pull-request.js';
import codeReview from './08-code-review.js';
import mergeCleanup from './09-merge-cleanup.js';
import mergeConflict from './10-merge-conflict.js';
import ghCli from './11-gh-cli.js';
import reviewer from './12-reviewer.js';
import undoLocal from './13-undo-local.js';
import stash from './14-stash.js';
import rescue from './15-rescue.js';
import vscode from './16-vscode.js';
import pycharm from './17-pycharm.js';

export const CHAPTERS = [
  { id: 'basics', title: { en: 'Basics', es: 'Lo básico' } },
  { id: 'setup', title: { en: 'One-time setup', es: 'Configuración inicial' } },
  { id: 'loop', title: { en: 'The everyday loop', es: 'El ciclo de cada día' } },
  { id: 'conflicts', title: { en: 'When work collides', es: 'Cuando el trabajo choca' } },
  { id: 'cli', title: { en: 'GitHub CLI', es: 'GitHub CLI' } },
  { id: 'undo', title: { en: 'Undo and rescue', es: 'Deshacer y rescatar' } },
  { id: 'editors', title: { en: 'In your editor', es: 'En tu editor' } },
];

export const LESSONS = [
  welcome,
  setup,
  clone,
  issueBranch,
  firstCommit,
  push,
  pullRequest,
  codeReview,
  mergeCleanup,
  mergeConflict,
  ghCli,
  reviewer,
  undoLocal,
  stash,
  rescue,
  vscode,
  pycharm,
];
