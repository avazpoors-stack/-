/**
 * vo-assemble.mjs — place a directory of one-line voice clips onto the film clock.
 *
 * Recording is per line, not per take: a text-to-speech take that contains many
 * lines has no reliable way to tell you where one line ends (it breathes inside
 * sentences too), and a mis-cut line is worse than no line at all. One file per
 * line means the only unknowns are duration and level, and both are measurable.
 *
 *   projects/nowruz/audio/lines/<scene>-<nn>.mp3  →  renders/voice.wav (504 s, mono 48k)
 *
 * A line that is longer than its window is tempo-fitted up to 1.45×; if it still
 * does not fit, it is allowed to run into the following gap rather than lose a
 * word. Anything that had to be squeezed is reported — silence is not a QA pass.
 *
 *   node tools/vo-assemble.mjs [--project projects/nowruz] [--out renders/voice.wav]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { ffmpegPath, REPO_ROOT } from '../studio/lib/ffmpeg.mjs';

const args = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};

const projectDir = path.resolve(REPO_ROOT, flag('project', 'projects/nowruz'));
const voDir = path.resolve(REPO_ROOT, flag('vo', 'renders/vo'));
// Clips live in the repo, not in renders/: a recording costs a speech
// generation and cannot be rebuilt by re-running a command.
const linesDir = path.resolve(REPO_ROOT, flag('lines', path.join(path.relative(REPO_ROOT, projectDir), 'audio/lines')));
const segDir = path.join(voDir, 'seg');
const outFile = path.resolve(REPO_ROOT, flag('out', 'renders/voice.wav'));
const flagTotal = Number(flag('total', 0));
fs.mkdirSync(segDir, { recursive: true });

const ff = ffmpegPath();
const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'vo.json'), 'utf8'));
// The film's length lives in vo.json so the voice track cannot drift from the picture.
// The film's length lives in vo.json, so the voice track cannot drift from the picture.
const totalDur = flagTotal || manifest.duration;
if (!totalDur) throw new Error('no --total and no duration in vo.json');
const ordered = [...manifest.lines].sort((a, b) => a.at - b.at);

const ffReport = (a) => spawnSync(ff, a, { encoding: 'utf8' }).stderr || '';
function durationOf(file) {
  const m = ffReport(['-hide_banner', '-i', file, '-f', 'null', '-']).match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!m) throw new Error(`cannot read duration of ${file}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

const pieces = [];
const missing = [];
const squeezed = [];

ordered.forEach((line, i) => {
  const file = path.join(linesDir, line.file ?? '');
  if (!line.file || !fs.existsSync(file)) {
    missing.push(line);
    return;
  }
  const spoke = durationOf(file);
  const win = line.to - line.at;
  const next = ordered[i + 1];
  const room = Math.min(9, Math.max(win, (next ? next.at : totalDur) - line.at - 0.12));
  const target = Math.min(room, Math.max(win, spoke / 1.45));
  // A clip that is much shorter than its window is nudged slower (never more
  // than 6 %) so the character is not silently mouthing the last third of it.
  const tempo = Math.min(1.45, Math.max(0.94, spoke / target));
  const placed = Math.min(spoke / tempo, target);

  const seg = path.join(segDir, `${String(i).padStart(3, '0')}-${line.scene}.wav`);
  const chain = [
    `atempo=${tempo.toFixed(4)}`,
    'afade=t=in:st=0:d=0.012',
    `afade=t=out:st=${Math.max(0, placed - 0.03).toFixed(3)}:d=0.03`,
    'aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=mono',
  ].join(',');
  execFileSync(ff, ['-y', '-hide_banner', '-loglevel', 'error', '-i', file, '-af', chain, '-t', placed.toFixed(3), seg]);
  pieces.push({ seg, at: line.at, line, spoke, win, tempo, placed });
  if (tempo > 1.08) squeezed.push({ line, spoke, win, tempo });
});

if (!pieces.length) throw new Error(`no voice clips found in ${linesDir}`);
if (missing.length) console.log(`  ${missing.length} line(s) not recorded yet — silent for now`);
if (squeezed.length) {
  console.log(`  ${squeezed.length} line(s) squeezed to fit their window:`);
  for (const s of squeezed) console.log(`   ${s.line.scene} ${String(s.line.at).padStart(6)}s  win ${s.win.toFixed(1)}s  spoke ${s.spoke.toFixed(1)}s  ×${s.tempo.toFixed(2)}  «${s.line.text.slice(0, 34)}…»`);
}

const inputs = pieces.flatMap((p) => ['-i', p.seg]);
const filters = pieces.map((p, i) => `[${i + 1}:a]adelay=${Math.round(p.at * 1000)}|${Math.round(p.at * 1000)}[p${i}]`);
filters.push(`[0:a]atrim=0:${totalDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=mono[base]`);
filters.push(`[base]${pieces.map((_, i) => `[p${i}]`).join('')}amix=inputs=${pieces.length + 1}:duration=first:normalize=0[out]`);

execFileSync(ff, [
  '-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono',
  ...inputs,
  '-filter_complex', filters.join(';'),
  '-map', '[out]', '-t', String(totalDur), '-c:a', 'pcm_s24le', outFile,
]);

fs.writeFileSync(
  path.join(voDir, 'timing.json'),
  JSON.stringify(pieces.map((p) => ({ scene: p.line.scene, speaker: p.line.speaker, at: p.line.at, win: +p.win.toFixed(2), spoke: +p.spoke.toFixed(2), tempo: +p.tempo.toFixed(2), text: p.line.text })), null, 2),
);
// The picture needs to know how long each line *sounds*, so the mouth stops with
// the recording instead of running to the end of the caption. Keyed by text, so
// the scenes carry nothing about the audio.
fs.writeFileSync(
  path.join(projectDir, 'vo-timing.json'),
  JSON.stringify(
    {
      _note: 'Written by tools/vo-assemble.mjs — spoken length of each recorded line, keyed by text. Read by projects/nowruz/timing.mjs for lip-sync.',
      lines: pieces.map((p) => ({ scene: p.line.scene, speaker: p.line.speaker, at: p.line.at, speak: +p.placed.toFixed(3), text: p.line.text })),
    },
    null,
    1,
  ),
);
console.log(`✓ ${path.relative(REPO_ROOT, outFile)} — ${pieces.length}/${ordered.length} lines placed`);
console.log(`✓ ${path.relative(REPO_ROOT, path.join(projectDir, 'vo-timing.json'))}`);
