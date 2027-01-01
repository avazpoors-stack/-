/**
 * script-budget.mjs — how long will this script actually run?
 *
 *   node tools/script-budget.mjs docs/series/ep-01.md
 *   node tools/script-budget.mjs docs/series        # every episode, in order
 *
 * An 8.5-minute episode is 510 seconds of picture, and the words fill only part
 * of it: the bubbles have to appear, the quiz has to wait, the narrator has to
 * breathe. Episode 3 was measured — 236 s of spoken Persian and English inside
 * a 515 s film — so the ratio is 2.18. That number is the calibration, not a
 * guess, and it will be replaced by real timings as each episode is recorded.
 *
 * Where a script lands outside 7:30–9:30, this says so and exits 1, so a season
 * that promises six 8.5-minute films cannot quietly deliver a nine-minute one.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { estimate, beatsOf, mmss } from './lib/estimate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const MIN = 450; // 7:30
const MAX = 570; // 9:30

function budget(file) {
  const src = fs.readFileSync(file, 'utf8');
  const { lines, speech, film } = estimate(src);
  const beats = beatsOf(src);
  const ok = film >= MIN && film <= MAX;
  const label = path.relative(root, file);
  console.log(
    `${ok ? '\u2713' : '\u2717'} ${label.padEnd(26)} ${String(lines).padStart(3)} lines \u00b7 ` +
      `speech ${mmss(speech)} \u00b7 film \u2248 ${mmss(film)}` +
      (beats.length ? ` \u00b7 ${beats.length} beats timed` : ' \u00b7 beats untimed'),
  );
  return ok;
}

const target = process.argv[2] || 'docs/series';
const abs = path.resolve(root, target);
const files = fs.statSync(abs).isDirectory()
  ? fs
      .readdirSync(abs)
      .filter((f) => /^ep-\d+\.md$/.test(f))
      .sort()
      .map((f) => path.join(abs, f))
  : [abs];

const results = files.map(budget);
if (results.includes(false)) process.exit(1);
