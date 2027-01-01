/**
 * voice-check.mjs — are these eight people actually different people?
 *
 *   node tools/voice-check.mjs docs/series
 *
 * It reads every `**name:** line` in the episodes and asks three questions the
 * eye is bad at answering:
 *
 *  1. Does every character in the cast speak, and roughly how much?
 *  2. Does each one use their own verbal tic at least once (voices.md §9.2)?
 *  3. Do any two of them sound the same — same line length, same favourite
 *     words, same opening? Those are the lines a reader cannot attribute.
 *
 * Exit code 1 if a cast member never speaks, or if two profiles overlap enough
 * that a name-blind reader could not tell them apart.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const target = path.resolve(root, process.argv[2] || 'docs/series');

const CAST = {
  'سارا': ['یعنی', 'فکر می‌کنم', 'می‌شود بپرسم'],
  'الکس': ['تقریباً', 'صبر کن', 'من بلدم', 'خانم!'],
  'مادر': ['تقریباً', 'حالا', 'خودت بگو', 'دیرت نشود'],
  'آموزگار': ['دقت کنید', 'همین را می‌گوییم', 'سه چیز', 'آفرین'],
  'رضا': ['ببین', 'تا شب', 'خودت گفتی'],
  'خانم رضایی': ['در خدمتم', 'بفرمایید', 'متوجه شدم'],
  'مادربزرگ': ['جانِ دلم', 'خدا بده برکت', 'همین را می‌گفت'],
  'راوی': ['برگ', 'و این‌طور شد', 'قسمتِ بعد'],
};

const STOP = new Set(
  ('و که را به از در این آن است بود هست می‌شود می‌کنم نمی‌دانم یک دو سه با برای هم بی ' +
    'همه هر چه چی کی من تو او ما شما آن‌ها خودش اگر تا یا ولی پس دیگر خیلی').split(/\s+/),
);

const files = fs
  .readdirSync(target)
  .filter((f) => /^ep-\d+\.md$/.test(f))
  .sort()
  .map((f) => path.join(target, f));

if (!files.length) {
  console.error(`no episodes in ${target}`);
  process.exit(2);
}

const stats = new Map(); // name -> { lines: [], words: Map, tics: Map, eps: Set }
for (const f of files) {
  const ep = path.basename(f, '.md');
  for (const raw of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = raw.match(/^\*\*([^*:]+?)(?:\s*\([^)]*\))?:\*\*\s*(.+)$/);
    if (!m) continue;
    const name = m[1].trim();
    if (!CAST[name]) continue;
    const text = m[2].replace(/`[^`]*`/g, ' ').replace(/[«»—…،.:؟!]/g, ' ');
    if (!stats.has(name)) stats.set(name, { lines: [], words: new Map(), eps: new Set() });
    const s = stats.get(name);
    s.lines.push({ ep, text: text.trim(), chars: m[2].length });
    s.eps.add(ep);
    for (const w of text.split(/\s+/)) {
      if (w.length > 2 && !STOP.has(w)) s.words.set(w, (s.words.get(w) || 0) + 1);
    }
  }
}

const present = [...stats.keys()];
const missing = Object.keys(CAST).filter((n) => !present.includes(n));
const allNames = Object.keys(CAST);

console.log(`\n  ${'character'.padEnd(14)} ${'lines'.padStart(6)} ${'avg'.padStart(5)} ${'tics'.padStart(6)}  signature`);
console.log('  ' + '─'.repeat(74));

const problems = [];
for (const name of allNames) {
  const s = stats.get(name);
  if (!s) {
    console.log(`  ✗ ${name.padEnd(12)} ${'—'.padStart(6)} ${''.padStart(5)} ${''.padStart(6)}  never speaks`);
    continue;
  }
  const avg = Math.round(s.lines.reduce((n, l) => n + l.chars, 0) / s.lines.length);
  const used = CAST[name].filter((t) => s.lines.some((l) => l.text.replace(/\u200c/g, '').includes(t.replace(/\u200c/g, ''))));
  const freq = [...s.words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w);
  console.log(
    `  ${(used.length ? '✓' : '·')} ${name.padEnd(12)} ${String(s.lines.length).padStart(6)} ` +
      `${String(avg).padStart(5)} ${(`${used.length}/${CAST[name].length}`).padStart(6)}  ${freq.join(' · ')}`,
  );
  s.avg = avg;
  if (used.length === 0) problems.push(`${name}: هیچ‌کدام از تیک‌هایش را نمی‌گوید`);
}

// pairwise similarity on favourite words
const profile = (name) =>
  new Set([...stats.get(name).words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([w]) => w));
const sims = [];
for (let i = 0; i < present.length; i++)
  for (let j = i + 1; j < present.length; j++) {
    const a = profile(present[i]);
    const b = profile(present[j]);
    const inter = [...a].filter((w) => b.has(w)).length;
    const jac = inter / (a.size + b.size - inter || 1);
    if (jac >= 0.5) sims.push({ a: present[i], b: present[j], jac });
  }

if (missing.length) problems.push(`این کاراکترها در هیچ قسمتی حرف نمی‌زنند: ${missing.join('، ')}`);
if (sims.length)
  for (const s of sims) problems.push(`${s.a} و ${s.b} پروفایلِ واژگانیِ نزدیک دارند (${Math.round(s.jac * 100)}٪)`);

if (problems.length) {
  console.log('\n  ✗ ' + problems.join('\n  ✗ '));
  process.exit(1);
}
console.log('\n  ✓ eight voices, no two of them the same\n');
