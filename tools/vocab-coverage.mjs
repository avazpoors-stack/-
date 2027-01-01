/**
 * vocab-coverage.mjs — did the season actually use the book, or only pass it?
 *
 *   node tools/vocab-coverage.mjs            # report
 *   node tools/vocab-coverage.mjs --strict   # exit 1 if a lesson's words are unused
 *
 * vocab-check.mjs asks "is every word allowed?" — this asks the opposite
 * question: of the words the book does teach, how many did the series actually
 * say? A season that flags a stranger but skips half of lesson 4's word list is
 * obeying the law and failing the purpose.
 *
 * A ledger item counts as covered when it appears, whole, in an episode whose
 * number is at least its lesson. Inflected forms are matched from their base
 * (cooks → cook, watched → watch).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dir = path.join(root, 'docs/series');
const strict = process.argv.includes('--strict');

const ledger = fs
  .readFileSync(path.join(dir, 'vocabulary.csv'), 'utf8')
  .split('\n')
  .slice(1)
  .map((l) => l.match(/^(\d+),(.*),([^,]*),([^,]*)$/))
  .filter(Boolean)
  .flatMap((m) =>
    m[2]
      .split('|')
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean)
      .map((item) => ({ lesson: Number(m[1]), item, kind: m[3].trim() })),
  );

const episodes = fs
  .readdirSync(dir)
  .filter((f) => /^ep-\d+\.md$/.test(f))
  .sort()
  .map((f) => {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    // what is spoken is a `**name:**` line; what is only printed (cards, bubbles, vocabulary
    // blocks) is everything else, and it counts differently
    const spoken = text.split('\n').filter((l) => /^\*\*[^*]+:\*\*/.test(l)).join('\n');
    return { n: Number(f.match(/\d+/)[0]), text, spoken };
  });

const norm = (txt) =>
  ' ' + txt.toLowerCase().replace(/\u2019/g, "'").replace(/[^a-z'\- ]+/g, ' ').replace(/\s+/g, ' ') + ' ';

/** Everything from episode n onward — a word is available once its lesson has passed. */
const hayOf = (n, key) => norm(episodes.filter((e) => e.n >= n).map((e) => e[key]).join(' '));

/** does `item` appear, allowing the usual inflections of its last word? */
function used(item, hay) {
  if (hay.includes(` ${item} `)) return true;
  const words = item.split(' ');
  const last = words.pop();
  const head = words.length ? items(words) : '';
  const stem = last.replace(/(ing|ed|es|s)$/, '');
  for (const form of [last, `${last}s`, `${last}es`, `${last}ed`, `${last}ing`, stem, `${stem}e`, `${stem}ed`, `${stem}ing`]) {
    if (hay.includes(` ${head}${form} `)) return true;
  }
  return false;
}
const items = (arr) => arr.join(' ') + ' ';

const lessons = [0, 1, 2, 3, 4, 5, 6];
let missingTotal = 0;
const rows = [];

for (const l of lessons) {
  const pool = ledger.filter((r) => r.lesson === l && r.kind !== 'برچسب دستور');
  const spoken = hayOf(Math.max(l, 1), 'spoken');
  const shown = hayOf(Math.max(l, 1), 'text');
  const missing = pool.filter((r) => !used(r.item, shown));
  const silent = pool.filter((r) => !used(r.item, spoken));
  rows.push({ l, size: pool.length, covered: pool.length - missing.length, pct: Math.round(((pool.length - missing.length) / (pool.length || 1)) * 100), said: pool.length - silent.length, missing, silent });
  missingTotal += missing.length;
}

console.log(`\n  ${'lesson'.padEnd(8)} ${'items'.padStart(6)} ${'spoken'.padStart(7)} ${'shown'.padStart(6)} ${'%'.padStart(4)}`);
console.log('  ' + '─'.repeat(38));
for (const r of rows)
  console.log(`  ${String(r.l).padEnd(8)} ${String(r.size).padStart(6)} ${String(r.said).padStart(7)} ${String(r.covered).padStart(6)} ${String(r.pct).padStart(4)}`);

const report = [`# پوششِ واژگان (خودکار)\n`,
  `هر واژهٔ دفترچه که تا قسمتِ درسِ خودش **گفته شده** باشد، پوشش دارد. این عدد پاسخِ یک`,
  `سؤال است: سریال از کتاب استفاده کرد یا فقط از کنارش رد شد؟\n`,
  `| درس | واژه | در دیالوگ | روی صفحه | پوشش |`,
  `|---|---|---|---|---|`,
  ...rows.map((r) => `| ${r.l} | ${r.size} | ${r.said} | ${r.covered} | ${r.pct}٪ |`),
  ''];

for (const r of rows) {
  if (!r.missing.length) continue;
  report.push(`## درس ${r.l} — ${r.missing.length} واژهٔ استفاده‌نشده، ${r.silent.length} واژهٔ ناگفته\n`);
  if (r.silent.length)
    report.push(`**روی صفحه هست، در دیالوگ نیست:** ${r.silent.map((m) => `\`${m.item}\``).join(' · ')}\n`);
  const never = r.missing.map((m) => `\`${m.item}\``).join(' · ');
  if (never) report.push(`**هیچ‌جا نیست:** ${never}\n`);
}

const unused = rows.flatMap((r) => r.missing);
if (unused.length) {
  console.log(`\n  ${unused.length} واژه در هیچ قسمتی گفته نشده؛ فهرستش در docs/series/coverage.md`);
  const show = { 1: 24, 2: 24, 3: 20, 4: 24, 5: 20, 6: 16 };
  for (const r of rows.filter((x) => x.missing.length)) {
    console.log(`\n  درس ${r.l} (${r.missing.length}): ${r.missing.slice(0, show[r.l] || 12).map((m) => m.item).join('، ')}${r.missing.length > (show[r.l] || 12) ? ' …' : ''}`);
  }
}

fs.writeFileSync(path.join(dir, 'coverage.md'), report.join('\n'), 'utf8');
console.log('');
if (strict && unused.length) process.exit(1);
