// Shared, deterministic starting worlds for lessons. Every builder runs the
// real simulated commands, so fixtures can never drift from engine behaviour.
import { World } from './world.js';
import { run } from './shell.js';

export const REPO = 'acme/sales-reports';
export const URL = 'https://github.com/acme/sales-reports.git';
export const BRANCH = '42-add-monthly-revenue-query';

export const FILES = {
  'README.md': `# sales-reports

SQL queries and Python scripts behind the finance team's monthly reports.

- \`queries/\`  SQL, one file per report
- \`scripts/\`  Python helpers that run a query and export a CSV

Run a query from the repository, never from a scratch window, so every change is tracked.
`,
  '.gitignore': `.env
*.log
exports/
__pycache__/
.idea/
.vscode/
`,
  'queries/customers.sql': `SELECT c.id,
       c.name,
       c.country,
       c.created_at
FROM customers c
WHERE c.status = 'active'
ORDER BY c.created_at;
`,
  'queries/orders.sql': `SELECT o.id,
       o.customer_id,
       o.order_date,
       o.total,
       o.status
FROM orders o
ORDER BY o.order_date DESC;
`,
  'scripts/export.py': `import csv
import sys
from datetime import date

from db import run_query


def export(query_file, out_file):
    rows = run_query(open(query_file).read())
    with open(out_file, "w", newline="") as f:
        writer = csv.writer(f)
        for row in rows:
            writer.writerow([v.strftime("%Y-%m-%d") if isinstance(v, date) else v for v in row])


if __name__ == "__main__":
    export(sys.argv[1], sys.argv[2])
`,
};

export const MONTHLY_REVENUE = `SELECT DATE_TRUNC('month', o.order_date) AS month,
       SUM(o.total)                     AS revenue
FROM orders o
WHERE o.status = 'paid'
GROUP BY 1;
`;
export const MONTHLY_REVENUE_V2 = `SELECT DATE_TRUNC('month', o.order_date) AS month,
       SUM(o.total)                     AS revenue
FROM orders o
WHERE o.status = 'paid'
  AND o.order_date >= '2026-01-01'
GROUP BY 1
ORDER BY 1;
`;

/** Silent io for fixture commands. Throws if a fixture command fails, so broken fixtures are loud. */
function sh(w, line) {
  const errs = [];
  const code = run(w, line, { out() {}, err: (l) => errs.push(typeof l === 'string' ? l : JSON.stringify(l)), clear() {} });
  if (code !== 0) throw new Error(`fixture command failed: ${line}\n${errs.join('\n')}`);
}
export { sh };

/** The remote acme/sales-reports with the guide's history (a1b2c3d, 7e41f09, c09d2aa). */
export function seedRemote(w) {
  const srv = w.server.createRepo(REPO, { description: 'SQL queries and Python scripts for the finance reports' });
  const ana = { name: 'Ana Rojas', email: 'ana.rojas@acme.com', login: 'ana-rojas' };
  const luis = { name: 'Luis Mora', email: 'luis.mora@acme.com', login: 'luis-mora' };
  const day = 24 * 60 * 60000;
  const c1 = w.makeCommit({ tree: { 'README.md': FILES['README.md'], '.gitignore': FILES['.gitignore'], 'queries/customers.sql': FILES['queries/customers.sql'] }, message: 'Create customers table', author: ana, date: w.clock - 2 * day, forceHash: 'a1b2c3d' });
  const c2 = w.makeCommit({ tree: { ...c1.tree, 'queries/orders.sql': FILES['queries/orders.sql'] }, parents: [c1.hash], message: 'Add orders table', author: luis, date: w.clock - day, forceHash: '7e41f09' });
  const exportOld = FILES['scripts/export.py'].replace('v.strftime("%Y-%m-%d")', 'str(v)');
  const c2b = w.makeCommit({ tree: { ...c2.tree, 'scripts/export.py': exportOld }, parents: [c2.hash], message: 'Add CSV export script', author: ana, date: w.clock - day + 3600000, forceHash: 'b45e0d1' });
  const c3 = w.makeCommit({ tree: { ...c2b.tree, 'scripts/export.py': FILES['scripts/export.py'] }, parents: [c2b.hash], message: 'Fix date format in export', author: ana, date: w.clock - 6 * 3600000, forceHash: 'c09d2aa' });
  srv.branches.main = c3.hash;
  w.server.addIssue(REPO, { number: 39, title: 'Export fails on empty months', body: 'When a month has no orders, scripts/export.py writes an empty file and the finance sheet breaks.', labels: ['bug'], author: 'luis-mora', minutesAgo: 3 * 24 * 60 });
  w.server.addIssue(REPO, { number: 42, title: 'Add monthly revenue query', body: 'Finance needs revenue per month for 2026.\n\nOnly count paid orders. One row per month.', labels: ['enhancement'], author: 'luis-mora', minutesAgo: 120, assignees: ['ana-rojas'] });
  srv.next = 57;
  return srv;
}

/**
 * Build a starting world by stage. Stages build on each other:
 *  'blank'      fresh machine: git installed, nothing configured, not signed in
 *  'configured' git config + gh signed in, ~/projects exists, remote seeded
 *  'cloned'     sales-reports cloned, cwd inside it
 *  'branched'   on the issue branch 42-add-monthly-revenue-query
 *  'edited'     queries/monthly_revenue.sql written (untracked)
 *  'committed'  that file committed on the branch
 *  'pushed'     branch pushed with upstream
 *  'pr'         PR #57 open, Luis requested as reviewer
 *  'merged'     PR #57 squash-merged on GitHub, branch deleted remotely; local still on branch
 */
export const STAGES = ['blank', 'configured', 'cloned', 'branched', 'edited', 'committed', 'pushed', 'pr', 'merged'];

export function buildWorld(stage = 'configured', { os = 'mac' } = {}) {
  const w = new World({ os });
  w.mkdirp(w.home + '/projects');
  w.mkdirp(w.home + '/Documents');
  w.mkdirp(w.home + '/Downloads');
  seedRemote(w);
  const at = STAGES.indexOf(stage);
  if (at < 0) throw new Error('unknown stage ' + stage);
  if (at >= 1) {
    w.config['user.name'] = 'Ana Rojas';
    w.config['user.email'] = 'ana.rojas@acme.com';
    w.config['init.defaultBranch'] = 'main';
    w.config['pull.rebase'] = 'false';
    w.gh.authed = true;
    w.flags.credentialManager = true;
  }
  if (at >= 2) { sh(w, 'cd ~/projects'); sh(w, `git clone ${URL}`); sh(w, 'cd sales-reports'); }
  if (at >= 3) sh(w, `git switch -c ${BRANCH}`);
  if (at >= 4) w.writeFile(w.cwd + '/queries/monthly_revenue.sql', MONTHLY_REVENUE);
  if (at >= 5) { sh(w, 'git add queries/monthly_revenue.sql'); sh(w, 'git commit -m "Add monthly revenue query"'); }
  if (at >= 6) sh(w, `git push -u origin ${BRANCH}`);
  if (at >= 7) sh(w, 'gh pr create --title "Add monthly revenue query" --body "Adds queries/monthly_revenue.sql. Closes #42" --reviewer luis-mora');
  if (at >= 8) {
    w.server.addReview(REPO, 57, { by: 'luis-mora', state: 'APPROVED', body: 'Looks good.' });
    w.server.mergePull(REPO, 57, { method: 'squash', deleteBranch: true });
  }
  w.browser.url = `https://github.com/${REPO}`;
  w.log = [];
  return w;
}

/** Path helper: absolute path of a file in the cloned repo. */
export const repoPath = (w, rel) => w.home + '/projects/sales-reports/' + rel;
