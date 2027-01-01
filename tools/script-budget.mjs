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

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const CALIBRATION = 2.18; // film seconds per second of speech (episode 3: 236 s → 515 s)
const CHARS_PER_SEC = 13.0; // Persian speech, measured on the episode-3 voice track
const GAP = 1.1; // air around each line, seconds
const MIN = 450; // 7:30
const MAX = 570; // 9:30

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function budget(file) {
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n').filter((l) => /^\*\*[^*]+:\*\*/.test(l));
  const chars = lines.reduce((n, l) => n + l.replace(/[`«»—…]/g, '').length, 0);
  const speech = chars / CHARS_PER_SEC + GAP * lines.length;
  const film = speech * CALIBRATION;

  const fa = (d) => d.replace(/[۰-۹]/g, (c) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
  const beats = [...src.matchAll(/^## [۰-۹\d]+\..*?—\s*([۰-۹\d]+:[۰-۹\d]+)–([۰-۹\d]+:[۰-۹\d]+)/gm)].map((m) => [
    fa(m[1]),
    fa(m[2]),
  ]);
  const ok = film >= MIN && film <= MAX;
  const label = path.relative(root, file);
  console.log(
    `${ok ? '✓' : '✗'} ${label.padEnd(26)} ${String(lines.length).padStart(3)} lines · ` +
      `speech ${mmss(speech)} · film ≈ ${mmss(film)}` +
      (beats.length ? ` · ${beats.length} beats timed` : ' · beats untimed'),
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
