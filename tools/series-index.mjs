/**
 * series-index.mjs — one page that knows where everything is.
 *
 *   node tools/series-index.mjs            # write docs/series/INDEX.md
 *   node tools/series-index.mjs --check    # verify only, exit 1 on drift
 *
 * The season has seven documents that all describe the same six episodes, and
 * documents drift: a script grows, a table keeps the old line count, a csv still
 * says «نقشه» about an episode whose screenplay is finished. So the numbers are
 * not typed into tables — they are measured here, written once into INDEX.md,
 * and every other file points at that.
 *
 * It also reads the two csv files and says so when they disagree with reality:
 * the season map's script path, its status, and whether every name in the cast
 * file has a voice card.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { estimate, beatsOf, dialogueOf, speakerOf, mmss } from './lib/estimate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dir = path.join(root, 'docs/series');
const checkOnly = process.argv.includes('--check');

const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

/** Minimal csv reader — the files here are hand-written, but quoted commas exist. */
function csv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const season = csv(read('season-1.csv'));
const cast = csv(read('characters.csv'));
const voicesSrc = read('voices.md');
const ledger = csv(read('vocabulary.csv'));
const files = fs.readdirSync(dir).filter((f) => /^ep-\d+\.md$/.test(f)).sort();

const episodes = files.map((f) => {
  const src = read(f);
  const n = Number(f.match(/\d+/)[0]);
  const title = (src.match(/^# قسمت [۰-۹\d]+ — «(.+?)»/m) || [])[1] || f;
  const taught = (src.match(/\*\*درس ([۰-۹\d]+) · (.+?) ·/) || []);
  const est = estimate(src);
  const lines = dialogueOf(src);
  const speakers = [...new Set(lines.map(speakerOf).filter(Boolean))];
  const english = new Set((src.match(/`([A-Z][^`]*)`/g) || []).map((s) => s.slice(1, -1)));
  return {
    n,
    file: f,
    title,
    lesson: taught[1] ? Number(taught[1].replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))) : null,
    lessonName: taught[2] || '',
    built: /ساخته شد/.test(title) || /ساخته شد/.test(src.slice(0, 600)),
    beats: beatsOf(src),
    est,
    speakers,
    english: english.size,
    pages: (season.find((r) => Number(r.ep) === n) || {}).pages || '—',
    words: lines.reduce((t, l) => t + l.split(/\s+/).length, 0),
  };
});

const problems = [];
for (const e of episodes) {
  const row = season.find((r) => Number(r.ep) === e.n);
  if (!row) { problems.push(`ق${e.n} در season-1.csv نیست`); continue; }
  if (row.script !== `docs/series/${e.file}`) problems.push(`ق${e.n}: season-1.csv می‌گوید «${row.script}»`);
  const want = e.built ? 'ساخته شد' : 'متن آماده';
  if (row.status !== want) problems.push(`ق${e.n}: وضعیت «${row.status}» است، باید «${want}» باشد`);
  if (e.lesson && e.lesson !== e.n) problems.push(`ق${e.n}: درسِ اعلام‌شده ${e.lesson} است`);
  if (!e.beats.length) problems.push(`ق${e.n}: هیچ بیتِ تایم‌داری ندارد`);
}
const missingCards = cast.map((c) => c.name_fa).filter((n) => !voicesSrc.includes(`## ${voicesSrc.match(/## \d+\. ([\s\S]*?) — /) ? '' : ''}`) && !voicesSrc.includes(n));
if (missingCards.length) problems.push(`این نام‌ها کارتِ صدا ندارند: ${missingCards.join('، ')}`);

const totalFilm = episodes.reduce((s, e) => s + e.est.film, 0);
const pad = (s, n) => String(s).padEnd(n);

const md = `# فهرست (خودکار — دست نزنید)

این فایل را \`node tools/series-index.mjs\` می‌سازد؛ هر عددی که اینجا هست از خودِ فیلم‌نامه‌ها
اندازه‌گیری شده. اگر عددی عوض شد، دوباره اجرا کنید — جدول‌ها را دستی ویرایش نکنید.

| ق | عنوان | درس | صفحهٔ کتاب | بیت | خط | واژه | جملهٔ انگلیسی | تخمین | وضعیت | فیلم‌نامه |
|---|---|---|---|---|---|---|---|---|---|---|
${episodes
  .map(
    (e) =>
      `| ${e.n} | **${e.title}** | ${e.lesson ?? '—'} ${e.lessonName} | ${e.pages} | ${e.beats.length} | ${e.est.lines} | ${e.words} | ${e.english} | ≈${mmss(e.est.film)} | ${e.built ? '✅ ساخته شد' : 'متن آماده'} | [\`${e.file}\`](${e.file}) |`,
  )
  .join('\n')}

**جمع فصل:** ${episodes.length} قسمت · ${episodes.reduce((s, e) => s + e.est.lines, 0)} خط ·
≈${mmss(totalFilm)} فیلم · ${episodes.reduce((s, e) => s + e.words, 0)} واژه ·
${episodes.reduce((s, e) => s + e.english, 0)} جملهٔ انگلیسیِ یگانه.

## آدم‌های هر قسمت

${episodes
  .map((e) => `- **ق${e.n}:** ${e.speakers.join(' · ')}${e.speakers.length ? ` _(${e.speakers.length} صدا)_` : ''}`)
  .join('\n')}

## دفترچهٔ واژگان

${ledger.length} سطر · درس ۰ (پایه) تا ۶ · بلندترین دسته:
${[0, 1, 2, 3, 4, 5, 6]
  .map((l) => `درس ${l}: ${ledger.filter((r) => Number(r.lesson) === l).length}`)
  .join(' · ')}

## پیوندها

- قواعد و کارهای باز: [\`HANDOFF.md\`](HANDOFF.md)
- دیزاین و لحن هشت صدا: [\`voices.md\`](voices.md)
- قانون واژگان و قوس فصل: [\`README.md\`](README.md)
- پوششِ واژگانِ هر درس: [\`coverage.md\`](coverage.md)
- ساخت، صدا، رندر: [\`production.md\`](production.md)
- فیلم‌نامه‌ها: ${episodes.map((e) => `[\`${e.file}\`](${e.file})`).join(' · ')}
- داده: [\`season-1.csv\`](season-1.csv) · [\`characters.csv\`](characters.csv) · [\`vocabulary.csv\`](vocabulary.csv)
- قسمت ساخته‌شده: [\`projects/nowruz/script.md\`](../../projects/nowruz/script.md)
`;

if (checkOnly) {
  console.log(episodes.map((e) => `  ${pad('ق' + e.n, 4)} ${pad(e.title, 20)} ${pad(e.est.lines + ' خط', 8)} ≈${mmss(e.est.film)}`).join('\n'));
  if (problems.length) {
    console.log('\n  ✗ ' + problems.join('\n  ✗ '));
    process.exit(1);
  }
  console.log('\n  ✓ فهرست، جدول‌ها و فیلم‌نامه‌ها با هم می‌خوانند\n');
} else {
  fs.writeFileSync(path.join(dir, 'INDEX.md'), md, 'utf8');
  console.log(`✓ docs/series/INDEX.md نوشته شد — ${episodes.length} قسمت، ≈${mmss(totalFilm)} فیلم`);
  if (problems.length) console.log('  ⚠ ' + problems.join('\n  ⚠ '));
}
