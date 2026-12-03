// Headless lesson runner: replays every lesson's `solution` items on every OS
// and asserts each step completes in order. Usage:
//   node tests/run-lessons.mjs            (all lessons)
//   node tests/run-lessons.mjs clone -v   (one lesson, print terminal output)
import { LESSONS as REGISTERED } from '../js/lessons/index.js';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { LessonRun, t } from '../js/engine/lesson.js';
import { plain } from '../js/sim/util.js';

const args = process.argv.slice(2);
const verbose = args.includes('-v');
const fileArgs = args.filter((a) => a.endsWith('.js'));
const only = args.filter((a) => !a.startsWith('-') && !a.endsWith('.js'));
// `node tests/run-lessons.mjs js/lessons/03-clone.js` tests a lesson file that is not registered yet
const LESSONS = fileArgs.length
  ? await Promise.all(fileArgs.map(async (f) => (await import(pathToFileURL(resolve(f)).href)).default))
  : REGISTERED;
const OSES = ['mac', 'win', 'linux'];
let failures = 0;
let checked = 0;

function lint(lesson) {
  const problems = [];
  const need = ['id', 'title', 'summary', 'steps'];
  for (const k of need) if (!lesson[k]) problems.push(`missing ${k}`);
  for (const lang of ['en', 'es']) {
    for (const os of OSES) {
      const ctx = { lang, os };
      if (!t(lesson.title, ctx)) problems.push(`title empty for ${lang}`);
      lesson.steps.forEach((s, i) => {
        if (!t(s.title, ctx)) problems.push(`step ${i + 1} title empty (${lang}/${os})`);
        if (!t(s.body, ctx)) problems.push(`step ${i + 1} body empty (${lang}/${os})`);
        if (!t(s.hint, ctx)) problems.push(`step ${i + 1} hint empty (${lang}/${os})`);
      });
      if (!t(lesson.outro, ctx)) problems.push(`outro empty (${lang})`);
    }
  }
  lesson.steps.forEach((s, i) => {
    if (typeof s.check !== 'function') problems.push(`step ${i + 1} has no check()`);
    if (!Array.isArray(s.solution) || !s.solution.length) problems.push(`step ${i + 1} has no solution`);
  });
  return [...new Set(problems)];
}

for (const lesson of LESSONS) {
  if (only.length && !only.includes(lesson.id)) continue;
  const lintProblems = lint(lesson);
  if (lintProblems.length) { failures++; console.log(`✗ ${lesson.id}: ${lintProblems.join('; ')}`); continue; }
  for (const os of OSES) {
    checked++;
    const runr = new LessonRun(lesson, { os, lang: 'en' });
    const out = [];
    const io = { out: (l) => out.push(plain(l)), err: (l) => out.push(plain(l)), clear() {} };
    let ok = true;
    for (let i = 0; i < lesson.steps.length; i++) {
      const step = lesson.steps[i];
      const sol = typeof step.solution === 'function' ? step.solution({ os }) : step.solution;
      for (const item of sol) {
        if (verbose) out.push(`$ ${typeof item === 'string' ? item : JSON.stringify(item).slice(0, 90)}`);
        try { runr.apply(item, io); } catch (e) { out.push('THROW ' + e.stack); }
      }
      if (runr.index <= i) {
        ok = false;
        console.log(`✗ ${lesson.id} [${os}] step ${i + 1} "${t(step.title, { lang: 'en', os })}" did not complete after its solution`);
        console.log(out.slice(-25).map((l) => '    | ' + l).join('\n'));
        break;
      }
    }
    if (ok && !runr.done) { ok = false; console.log(`✗ ${lesson.id} [${os}] finished solutions but lesson not done`); }
    if (ok) console.log(`✓ ${lesson.id} [${os}] ${lesson.steps.length} steps`);
    else failures++;
    if (verbose && os === 'mac') console.log(out.map((l) => '    | ' + l).join('\n'));
  }
}
console.log(`\n${checked} lesson runs, ${failures} failure${failures === 1 ? '' : 's'}`);
process.exit(failures ? 1 : 0);
