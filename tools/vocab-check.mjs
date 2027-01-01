/**
 * vocab-check.mjs — the series' vocabulary contract, enforced.
 *
 *   node tools/vocab-check.mjs projects/nowruz/script.md --episode 3
 *
 * A season that promises "every English word comes from the book" is only
 * honest if a machine checks it. This reads docs/series/vocabulary.csv, keeps
 * every item whose `lesson` is at or below the episode number (lesson 0 is the
 * base vocabulary the pupils already have), and reports any Latin-script word in
 * the script that is not covered.
 *
 * Inflection is not a free pass in either direction: `cooks`, `played` and
 * `watching` are checked against their base form, and the book's irregular past
 * forms (broke, fell, hurt…) map back to the base verb they were taught with.
 *
 * Exit code 1 if anything is missing — a film with an unbudgeted word in it is
 * not done.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const args = process.argv.slice(2);
const flag = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const scriptPath = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const episode = Number(flag('episode', 0));
if (!scriptPath) {
  console.error('usage: node tools/vocab-check.mjs <script.md> --episode N [--ledger docs/series/vocabulary.csv]');
  process.exit(2);
}

const ledgerPath = path.resolve(root, flag('ledger', 'docs/series/vocabulary.csv'));
const rows = fs
  .readFileSync(ledgerPath, 'utf8')
  .split('\n')
  .slice(1)
  .filter(Boolean)
  .map((line) => {
    // the source column may itself contain commas, so split from the right
    const m = line.match(/^(\d+),(.*),([^,]*),([^,]*)$/);
    if (!m) return null;
    return { lesson: Number(m[1]), item: m[2].trim().toLowerCase(), kind: m[3].trim() };
  })
  .filter(Boolean);

/** Every word the season is allowed to speak up to and including `episode`. */
const allowed = new Set();
const owed = [];
for (const r of rows) {
  if (r.lesson > episode) continue;
  allowed.add(r.item);
  if (r.kind === 'نیازمندِ صفحه') owed.push(r.item);
  // a phrase makes its words available too: "check the timetable" -> check, the, timetable
  for (const w of r.item.split(/[^a-z']+/)) if (w) allowed.add(w);
}

const IRREGULAR = {
  broke: 'break', broken: 'break', fell: 'fall', fell: 'fall', hurt: 'hurt', bled: 'bleed',
  burnt: 'burn', burned: 'burn', cut: 'cut', hit: 'hit', had: 'have', has: 'have', was: 'be',
  were: 'be', been: 'be', went: 'go', gone: 'go', did: 'do', does: 'do', done: 'do', got: 'get',
  made: 'make', said: 'say', saw: 'see', seen: 'see', took: 'take', taken: 'take', told: 'tell',
  thought: 'think', wore: 'wear', worn: 'wear', wrote: 'write', written: 'write', ate: 'eat',
  eaten: 'eat', drank: 'drink', drunk: 'drink', bought: 'buy', brought: 'bring', built: 'build',
  chose: 'choose', came: 'come', drew: 'draw', drove: 'drive', fed: 'feed', felt: 'feel',
  found: 'find', forgot: 'forget', gave: 'give', heard: 'hear', kept: 'keep', knew: 'know',
  left: 'leave', lost: 'lose', met: 'meet', paid: 'pay', put: 'put', read: 'read', rode: 'ride',
  ran: 'run', sold: 'sell', sent: 'send', sang: 'sing', sat: 'sit', slept: 'sleep', spoke: 'speak',
  stood: 'stand', stuck: 'stick', swam: 'swim', taught: 'teach', understood: 'understand',
  woke: 'wake', won: 'win', wore: 'wear', hung: 'hang', grew: 'grow', flown: 'fly', flew: 'fly',
};

function candidates(w) {
  const out = new Set([w]);
  if (IRREGULAR[w]) out.add(IRREGULAR[w]);
  if (w.endsWith("n't")) out.add(w.slice(0, -3));
  if (w.endsWith("'s")) out.add(w.slice(0, -2));
  for (const suf of ["'m", "'re", "'ve", "'ll", "'d"]) if (w.endsWith(suf)) out.add(w.slice(0, -suf.length));
  if (w.endsWith('ies')) out.add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) out.add(w.slice(0, -2));
  if (w.endsWith('ed')) {
    out.add(w.slice(0, -2));
    out.add(w.slice(0, -1));
  }
  if (w.endsWith('ing')) {
    out.add(w.slice(0, -3));
    out.add(w.slice(0, -3) + 'e');
    out.add(w.slice(0, -4));
  }
  if (w.endsWith('s')) out.add(w.slice(0, -1));
  return [...out];
}

const isKnown = (w) => candidates(w).some((c) => allowed.has(c));

const src = fs.readFileSync(path.resolve(root, scriptPath), 'utf8');
const lines = src.split('\n');

// Only what is spoken or shown counts: the header before the first rule, and
// the indented production notes, are prose about the film, not the film.
const firstRule = lines.findIndex((l) => l.trim() === '---');
const isProse = (line, i) =>
  (firstRule > 0 && i < firstRule) || /^\s{2,}[-*]\s/.test(line) || /^\s*>/.test(line) || !line.includes('**') && !line.includes('`');

const unknown = new Map(); // word -> first line number
lines.forEach((line, i) => {
  if (isProse(line, i)) return;
  // Latin words only; Persian text is the narration layer and is not budgeted here
  const words = line.toLowerCase().replace(/\u2019/g, "'").match(/[a-z][a-z'-]*/g) || [];
  for (const raw of words) {
    const w = raw.replace(/^[-']+|[-']+$/g, '');
    if (!w || w.length === 1) continue;
    const parts = w.split('-').filter(Boolean);
    const allKnown = parts.length > 1 ? parts.every((p) => isKnown(p)) || isKnown(w) : isKnown(w);
    if (!allKnown && !unknown.has(w)) unknown.set(w, i + 1);
  }
});

const label = path.relative(root, path.resolve(root, scriptPath));
if (owed.length) console.log(`  ⚠ ${owed.length} allowed word(s) still owe a page reference: ${owed.join(', ')}`);
if (!unknown.size) {
  console.log(`✓ ${label} — every English word is inside the book, up to lesson ${episode}`);
} else {
  console.log(`✗ ${label} — ${unknown.size} word(s) outside the book's vocabulary for lesson ${episode}:`);
  for (const [w, ln] of [...unknown].sort((a, b) => a[1] - b[1])) console.log(`   line ${String(ln).padStart(4)}  ${w}`);
  process.exit(1);
}
