// Clickable actions (GitHub web panel, practice editor, IDE tours). They mutate
// the same world as the terminal and emit {kind:'action'} events lessons check.
import { run } from './shell.js';
import { REPO } from './fixtures.js';

const silent = () => ({ lines: [], out(l) { this.lines.push(l); }, err(l) { this.lines.push(l); }, clear() {} });

export function act(w, name, args = {}) {
  const key = args.key || REPO;
  let result = {};
  switch (name) {
    case 'editor.save': {
      w.writeFile(args.path, args.content);
      break;
    }
    case 'editor.open': { w.editor.open = args.path; break; }
    case 'editor.close': { w.editor.open = null; break; }
    case 'gh.navigate': { w.navigate(args.url); break; }
    case 'gh.createIssue': {
      result.issue = w.server.addIssue(key, { title: args.title, body: args.body || '', author: w.me.login });
      break;
    }
    case 'gh.createBranchFromIssue': {
      const n = args.number;
      const nameB = args.branch || w.server.developBranchName(key, n);
      const srv = w.server.repo(key);
      if (!(nameB in srv.branches)) w.server.pushBranch(key, nameB, srv.branches[srv.defaultBranch]);
      const iss = w.server.issue(key, n);
      if (!iss.linkedBranches.includes(nameB)) iss.linkedBranches.push(nameB);
      result.branch = nameB;
      break;
    }
    case 'gh.createPR': {
      const srv = w.server.repo(key);
      result = w.server.createPull(key, { head: args.head, base: args.base || srv.defaultBranch, title: args.title, body: args.body || '', draft: !!args.draft, reviewers: args.reviewers || [] });
      if (result.pr) w.navigate(`https://github.com/${key}/pull/${result.pr.number}`);
      break;
    }
    case 'gh.review': {
      result.review = w.server.addReview(key, args.number, { by: w.me.login, state: args.state, body: args.body || '' });
      break;
    }
    case 'gh.comment': { w.server.addComment(key, args.number, { by: w.me.login, body: args.body }); break; }
    case 'gh.merge': {
      result = w.server.mergePull(key, args.number, { method: args.method || 'merge', deleteBranch: false });
      break;
    }
    case 'gh.deleteBranch': {
      const pr = args.number ? w.server.pull(key, args.number) : null;
      w.server.deleteBranch(key, args.branch || pr?.head);
      if (pr) pr.headDeleted = true;
      break;
    }
    case 'gh.restoreBranch': {
      const pr = w.server.pull(key, args.number);
      const head = pr.commitsAtMerge?.[pr.commitsAtMerge.length - 1]?.hash;
      if (head) { w.server.pushBranch(key, pr.head, head); pr.headDeleted = false; }
      break;
    }
    case 'gh.editPR': {
      const pr = w.server.pull(key, args.number);
      if (args.title !== undefined) pr.title = args.title;
      if (args.body !== undefined) { pr.body = args.body; pr.linkedIssues = w.server.linkedIssues(args.body); }
      break;
    }
    case 'gh.markReady': { w.server.markReady(key, args.number); break; }
    case 'gh.updateBranch': {
      // "Update branch" button: merge base into head on the server
      const pr = w.server.pull(key, args.number);
      const srv = w.server.repo(key);
      const headH = srv.branches[pr.head];
      const baseH = srv.branches[pr.base];
      const mb = w.mergeBase(headH, baseH);
      const m = w.mergeTrees(mb, headH, baseH, {});
      if (m.conflicts.length) { result.error = 'conflicts'; break; }
      const commit = w.makeCommit({ tree: m.tree, parents: [headH, baseH], message: `Merge branch '${pr.base}' into ${pr.head}` });
      w.server.pushBranch(key, pr.head, commit.hash);
      break;
    }
    // ----- IDE tours: buttons that run the same git commands -----
    case 'ide.run': {
      const io = silent();
      result.code = run(w, args.command, io);
      result.lines = io.lines;
      break;
    }
    default:
      throw new Error('unknown action ' + name);
  }
  w.emit({ kind: 'action', name, args, result });
  return result;
}
