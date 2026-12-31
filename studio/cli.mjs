#!/usr/bin/env node
/**
 * cli.mjs — the studio's single entry point.
 *
 *   node studio/cli.mjs doctor
 *   node studio/cli.mjs still  studio/scenes/demo.mjs --time 1.2 --out renders/still.png
 *   node studio/cli.mjs render studio/scenes/demo.mjs --out renders/demo.mp4 --scale 0.5
 *   node studio/cli.mjs timing studio/scenes/demo.mjs
 *   node studio/cli.mjs sheet  renders/demo.mp4 --out renders/demo-sheet.png
 *   node studio/cli.mjs probe  renders/demo.mp4 --json
 *   node studio/cli.mjs loudness renders/mix.wav
 *   node studio/cli.mjs normalize renders/vo.wav --out renders/vo_14lu.wav
 *   node studio/cli.mjs mix    --voice renders/vo.wav --music renders/bed.wav --out renders/mix.wav
 *   node studio/cli.mjs mux    --video renders/demo.mp4 --audio renders/mix.wav --out renders/demo-final.mp4
 *   node studio/cli.mjs temp-bed --out renders/bed.wav --duration 14
 *   node studio/cli.mjs verify renders/demo-final.mp4 --profile youtube --duration 14.4
 *   node studio/cli.mjs check
 *   node studio/cli.mjs new projects/my-film
 *
 * Every command prints machine-readable JSON with --json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpegPath, probe, measureLoudness, normalizeAudio, mux, mixVoiceAndMusic, tempMusicBed, contactSheet, verify, version, PROFILES, STUDIO_ROOT, REPO_ROOT } from './lib/ffmpeg.mjs';
import { loadScene, renderStill, renderVideo, timingReport, validateScene } from './lib/render.mjs';
import { board, loadProject, validateProject } from './lib/project.mjs';
import { PACES, planVoice, toSrt } from './lib/vo.mjs';

const argv = process.argv.slice(2);
const cmd = argv[0];
const flags = {};
const positional = [];
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) flags[key] = true;
    else {
      flags[key] = next;
      i++;
    }
  } else positional.push(a);
}

const num = (v, d) => (v === undefined || v === true ? d : Number(v));
const json = !!flags.json;
const out = (obj, human) => {
  if (json) console.log(JSON.stringify(obj, null, 2));
  else if (human) console.log(human);
};
const line = (s = '') => !json && console.log(s);

const HELP = `badane studio — deterministic vector animation pipeline

  doctor                       check node, ffmpeg, fonts, deps
  check                        validate skills + project templates + scenes
  still   <scene>              render a frame         --time 1.2 --out x.png [--scale 1] [--guides]
  render  <scene>              render a video         --out x.mp4 [--scale .5] [--fps 24] [--from 0] [--to 3] [--crf 18] [--preset slow] [--png-dir dir]
  timing  <scene>              frame-accurate shot report
  sheet   <file>               contact sheet          --out s.png [--cols 4] [--rows 2] [--every 2]
  probe   <file>               streams + duration + faststart
  loudness<file>               integrated LUFS + true peak
  normalize <file>             two-pass loudnorm      --out x.wav [--target -14]
  mix     --voice --music      ducked VO bed         --out x.wav [--duck 12]
  mux     --video --audio      final master          --out x.mp4 [--target -14] [--true-peak -1.5]
  temp-bed                     royalty-free temp bed --out bed.wav [--duration 14]
  verify  <file>               delivery QC           --profile youtube|reels|square|master|review [--duration 14.4]
  new     <dir>                scaffold a project from templates/project
  project <dir>                validate a project + shot list, print the board
  vo-plan --script f.txt       plan VO timing + visemes --wpm 145 --fps 24 [--srt out.srt]
`;

async function main() {
  switch (cmd) {
    case undefined:
    case 'help':
    case '--help':
      return line(HELP);

    case 'doctor': {
      const checks = [];
      const ok = (name, pass, detail) => checks.push({ name, ok: !!pass, detail });
      ok('node >= 20', Number(process.versions.node.split('.')[0]) >= 20, process.versions.node);
      try {
        ok('ffmpeg', true, await version());
      } catch (e) {
        ok('ffmpeg', false, e.message);
      }
      try {
        const { Resvg } = await import('@resvg/resvg-js');
        ok('@resvg/resvg-js', !!Resvg, `renders SVG offline`);
      } catch {
        ok('@resvg/resvg-js', false, 'run `npm install` in studio/');
      }
      const fonts = fs.existsSync(path.join(STUDIO_ROOT, 'assets', 'fonts'))
        ? fs.readdirSync(path.join(STUDIO_ROOT, 'assets', 'fonts')).filter((f) => /\.ttf$/i.test(f))
        : [];
      ok('fonts', fonts.length > 0, fonts.join(', ') || 'no TTF in studio/assets/fonts');
      const skills = fs.existsSync(path.join(REPO_ROOT, 'skills')) ? fs.readdirSync(path.join(REPO_ROOT, 'skills')).filter((d) => fs.existsSync(path.join(REPO_ROOT, 'skills', d, 'SKILL.md'))) : [];
      ok('skills', skills.length > 0, `${skills.length} skills installed`);
      if (json) return out({ ok: checks.every((c) => c.ok), checks });
      for (const c of checks) line(`  ${c.ok ? '✓' : '✗'} ${c.name.padEnd(20)} ${c.detail ?? ''}`);
      return;
    }

    case 'check':
      return check();

    case 'still': {
      const scene = await loadScene(positional[0] || 'studio/scenes/demo.mjs');
      const r = await renderStill(scene, {
        t: num(flags.time, 0),
        out: flags.out || 'renders/still.png',
        scale: num(flags.scale, 1),
        guides: !!flags.guides,
      });
      return out(r, `✓ ${r.out} (${(r.bytes / 1024).toFixed(1)} KB)`);
    }

    case 'render': {
      const scene = await loadScene(positional[0] || 'studio/scenes/demo.mjs');
      const r = await renderVideo(scene, {
        out: flags.out || 'renders/out.mp4',
        scale: num(flags.scale, 1),
        fps: num(flags.fps, scene.fps),
        from: num(flags.from, 0),
        to: num(flags.to, scene.duration),
        crf: num(flags.crf, 18),
        preset: flags.preset || 'medium',
        guides: !!flags.guides,
        pngDir: flags['png-dir'] || null,
      });
      return out(r, `✓ ${r.out} — ${r.frames} frames, ${r.width}x${r.height}@${r.fps}, ${(r.bytes / 1048576).toFixed(2)} MB in ${r.seconds.toFixed(1)}s`);
    }

    case 'timing': {
      const scene = await loadScene(positional[0] || 'studio/scenes/demo.mjs');
      const rep = { ...timingReport(scene), ...validateScene(scene, positional[0]) };
      if (json) return out(rep);
      line(`scene ${scene.id}  ${scene.width}x${scene.height}@${scene.fps}  ${scene.duration}s = ${rep.frames} frames`);
      line(`  ${'shot'.padEnd(18)}${'in'.padStart(6)}${'out'.padStart(7)}${'sec'.padStart(7)}${'frames'.padStart(8)}`);
      for (const r of rep.rows) line(`  ${r.id.padEnd(18)}${r.from.toFixed(2).padStart(6)}${r.to.toFixed(2).padStart(7)}${r.seconds.toFixed(2).padStart(7)}${String(r.frames).padStart(8)}`);
      if (rep.flashes.length) line(`  ! shots under 8 frames: ${rep.flashes.join(', ')}`);
      if (rep.gap) line(`  ! ${Math.abs(rep.gap)} frames ${rep.gap > 0 ? 'short of' : 'past'} the declared duration`);
      return;
    }

    case 'sheet': {
      const r = await contactSheet({
        input: positional[0],
        output: flags.out || 'renders/sheet.png',
        cols: num(flags.cols, 4),
        rows: num(flags.rows, 2),
        every: num(flags.every, 2),
        width: num(flags.width, 480),
        start: num(flags.start, 0),
      });
      return out(r, `✓ ${r.output} (${r.panels} panels)`);
    }

    case 'probe': {
      const p = await probe(positional[0]);
      return out(p, Object.entries(p).map(([k, v]) => `  ${k.padEnd(13)}${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n'));
    }

    case 'loudness': {
      const l = await measureLoudness(positional[0]);
      return out(l, `  integrated ${l.integrated} LUFS · true peak ${l.truePeak} dBTP · LRA ${l.lra}`);
    }

    case 'normalize': {
      const r = await normalizeAudio(positional[0], flags.out || 'renders/normalized.wav', {
        target: num(flags.target, -14),
        truePeak: num(flags.tp, -1),
      });
      return out(r, `✓ ${flags.out} — ${r.before.integrated} → ${r.after.integrated} LUFS (peak ${r.after.truePeak} dBTP)`);
    }

    case 'mix': {
      const r = await mixVoiceAndMusic({
        voice: flags.voice,
        music: flags.music,
        output: flags.out || 'renders/mix.wav',
        duckDb: num(flags.duck, 12),
        musicGainDb: num(flags.musicGain, -8),
      });
      const l = await measureLoudness(r);
      return out({ out: r, loudness: l }, `✓ ${r} (${l.integrated} LUFS, peak ${l.truePeak} dBTP) — run \`normalize\` next`);
    }

    case 'mux': {
      const r = await mux({
        video: flags.video,
        audio: flags.audio,
        output: flags.out || 'renders/final.mp4',
        target: num(flags.target, -14),
        // AAC adds inter-sample peaks on the way out, so aim a little under the
        // delivery ceiling instead of landing exactly on it.
        truePeak: num(flags['true-peak'], -1.5),
        crf: num(flags.crf, 18),
      });
      const p = await probe(r);
      return out({ out: r, probe: p }, `✓ ${r} — ${p.video?.width}x${p.video?.height} ${p.video?.fps}fps ${p.duration}s, audio ${p.audio?.codec ?? 'none'}`);
    }

    case 'temp-bed': {
      const r = await tempMusicBed({ output: flags.out || 'renders/bed.wav', duration: num(flags.duration, 14), key: num(flags.key, 110) });
      return out({ out: r }, `✓ ${r}`);
    }

    case 'verify': {
      const r = await verify(positional[0], { profile: flags.profile || 'youtube', expectedDuration: flags.duration ? Number(flags.duration) : null });
      if (json) return out(r);
      line(`profile: ${r.profile} ${r.ok ? '✓ PASS' : '✗ FAIL'}`);
      for (const c of r.checks) line(`  ${c.ok ? '✓' : '✗'} ${c.name.padEnd(26)} ${c.detail}`);
      if (!r.ok) process.exitCode = 1;
      return;
    }

    case 'project': {
      const { project, shots, root } = loadProject(positional[0] || '.');
      const v = validateProject({ project, shots, root });
      if (json) return out({ project: project.id, ...v });
      line(board({ project, shots }));
      line('');
      line(`  ${v.stats.shots} shots · ${v.stats.frames} frames · ${v.stats.seconds}s / target ${v.stats.target}s`);
      line(`  status: ${Object.entries(v.stats.statusCounts).map(([k, n]) => `${k}=${n}`).join(' ')}`);
      for (const w of v.warnings) line(`  ! ${w}`);
      for (const e of v.errors) line(`  ✗ ${e}`);
      line(v.ok ? '\n  ✓ project valid' : '\n  ✗ project has blocking errors');
      if (!v.ok) process.exitCode = 1;
      return;
    }

    case 'vo-plan': {
      const text = flags.script ? fs.readFileSync(flags.script, 'utf8') : flags.text;
      if (!text) throw new Error('usage: cli.mjs vo-plan --script script.txt [--wpm 145] [--fps 24] [--srt out.srt]');
      const plan = planVoice(text, {
        wpm: num(flags.wpm, PACES.conversational),
        fps: num(flags.fps, 24),
        start: num(flags.start, 0),
        pause: num(flags.pause, 0.35),
      });
      if (flags.srt) fs.writeFileSync(flags.srt, toSrt(plan), 'utf8');
      if (flags.csv) {
        const rows = [['line', 'start', 'end', 'frames', 'text']];
        for (const l of plan.lines) rows.push([l.index, l.start, l.end, l.frames, l.text]);
        fs.writeFileSync(flags.csv, rows.map((r) => r.join(',')).join('\n') + '\n', 'utf8');
      }
      if (json) return out(plan);
      line(`VO plan · ${plan.wpm} wpm · ${plan.fps} fps · total ${plan.total}s = ${plan.totalFrames} frames`);
      for (const l of plan.lines) line(`  ${String(l.index).padStart(2)} ${l.start.toFixed(2).padStart(6)}s → ${l.end.toFixed(2).padStart(6)}s  ${String(l.frames).padStart(4)}f  ${l.text.slice(0, 64)}`);
      for (const w of plan.warnings) line(`  ! ${w}`);
      if (flags.srt) line(`\n  → ${flags.srt}`);
      return;
    }

    case 'new': {
      const dest = positional[0];
      if (!dest) throw new Error('usage: cli.mjs new <dir>');
      const src = path.join(REPO_ROOT, 'templates', 'project');
      fs.cpSync(src, dest, { recursive: true });
      fs.mkdirSync(path.join(dest, 'renders'), { recursive: true });
      return line(`✓ project scaffolded at ${dest}\n  next: edit shotlist.csv, then \`node studio/cli.mjs render scenes/main.mjs\``);
    }

    default:
      throw new Error(`unknown command "${cmd}"\n\n${HELP}`);
  }
}

/* ------------------------------------------------------------------- check */

async function check() {
  const errors = [];
  const warnings = [];
  const skillsDir = path.join(REPO_ROOT, 'skills');
  const rows = [];

  const dirs = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir).filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory()) : [];
  for (const d of dirs.sort()) {
    const file = path.join(skillsDir, d, 'SKILL.md');
    if (!fs.existsSync(file)) {
      errors.push(`skills/${d}: missing SKILL.md`);
      continue;
    }
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw.startsWith('---\n')) {
      errors.push(`skills/${d}/SKILL.md: frontmatter must start on line 1`);
      continue;
    }
    const end = raw.indexOf('\n---', 4);
    if (end === -1) {
      errors.push(`skills/${d}/SKILL.md: unterminated frontmatter`);
      continue;
    }
    const fm = raw.slice(4, end);
    const body = raw.slice(end + 4);
    const name = /^name:\s*(.+)$/m.exec(fm)?.[1]?.trim();
    const description = /^description:\s*(.+)$/m.exec(fm)?.[1]?.trim();
    if (!name) errors.push(`skills/${d}: name is required`);
    else {
      if (name !== d) errors.push(`skills/${d}: name "${name}" must match folder name`);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) errors.push(`skills/${d}: name must be lowercase letters/numbers/hyphens`);
      if (name.length > 64) errors.push(`skills/${d}: name longer than 64 chars`);
      if (/(^|-)claude(-|$)|anthropic/.test(name)) errors.push(`skills/${d}: reserved word in name`);
    }
    if (!description) errors.push(`skills/${d}: description is required`);
    else {
      if (description.length > 1024) errors.push(`skills/${d}: description is ${description.length} chars (max 1024)`);
      if (!/use when|use this when|trigger/i.test(description)) warnings.push(`skills/${d}: description has no "Use when…" clause (hurts triggering)`);
    }
    const fmAll = fm;
    if (/[<>]/.test(fmAll)) errors.push(`skills/${d}: angle brackets are not allowed in frontmatter`);
    const bodyLines = body.split('\n').length;
    if (bodyLines > 500) warnings.push(`skills/${d}: body is ${bodyLines} lines (spec recommends < 500)`);

    // every relative link in the body must exist, one level deep
    for (const m of body.matchAll(/\]\(([^)#]+)\)/g)) {
      const target = m[1];
      if (/^https?:/.test(target) || target.startsWith('mailto:')) continue;
      const abs = path.resolve(path.dirname(file), target);
      if (!fs.existsSync(abs)) errors.push(`skills/${d}: broken link ${target}`);
      const depth = path.relative(path.join(skillsDir, d), abs).split(path.sep).length;
      if (depth > 2) warnings.push(`skills/${d}: nested reference ${target} (keep references one level deep)`);
    }
    rows.push({ skill: d, lines: bodyLines, description: description?.length ?? 0 });
  }

  // reserve 8 failures for stage assets
  const tpl = path.join(REPO_ROOT, 'templates', 'project');
  for (const f of ['project.json', 'shotlist.csv', 'bible/style-bible.md']) {
    if (!fs.existsSync(path.join(tpl, f))) errors.push(`templates/project: missing ${f}`);
  }
  // every real project in projects/ is a gate too: a shot list whose seconds no
  // longer add up to the target is the cheapest defect to catch and the most
  // expensive one to find after the mix.
  const projectsDir = path.join(REPO_ROOT, 'projects');
  const projectDirs = fs.existsSync(projectsDir)
    ? fs.readdirSync(projectsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => `projects/${d.name}`)
    : [];
  for (const dir of ['templates/project', ...projectDirs]) {
    const target = path.join(REPO_ROOT, dir);
    if (!fs.existsSync(path.join(target, 'project.json'))) continue;
    try {
      const loaded = loadProject(target);
      const v = validateProject(loaded);
      for (const e of v.errors) errors.push(`${dir} · ${e}`);
      for (const w of v.warnings) warnings.push(`${dir} · ${w}`);
    } catch (e) {
      errors.push(`${dir}: ${e.message}`);
    }
  }

  // docs must not contain dead relative links
  for (const doc of ['README.md', 'AGENTS.md', ...(fs.existsSync(path.join(REPO_ROOT, 'docs')) ? fs.readdirSync(path.join(REPO_ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`) : [])]) {
    const file = path.join(REPO_ROOT, doc);
    if (!fs.existsSync(file)) continue;
    for (const m of fs.readFileSync(file, 'utf8').matchAll(/\]\((?!https?:|#|mailto:)([^)#]+)\)/g)) {
      if (!fs.existsSync(path.resolve(path.dirname(file), m[1]))) errors.push(`${doc}: broken link ${m[1]}`);
    }
  }

  for (const sceneFile of ['studio/scenes/demo.mjs']) {
    try {
      const scene = await loadScene(path.join(REPO_ROOT, sceneFile));
      const rep = validateScene(scene, sceneFile);
      if (rep.gap) warnings.push(`${sceneFile}: ${Math.abs(rep.gap)} frames ${rep.gap > 0 ? 'short of' : 'past'} duration`);
      const t = timingReport(scene);
      if (t.flashes.length) warnings.push(`${sceneFile}: shots under 8 frames (${t.flashes.join(', ')}) read as flashes`);
    } catch (e) {
      errors.push(`${sceneFile}: ${e.message}`);
    }
  }

  const result = { ok: errors.length === 0, skills: rows.length, errors, warnings };
  if (json) return out(result);
  line(`skills: ${rows.length}`);
  for (const r of rows) line(`  ✓ ${r.skill.padEnd(34)} ${String(r.lines).padStart(3)} lines  desc ${r.description}b`);
  if (warnings.length) {
    line(`\nwarnings (${warnings.length}):`);
    for (const w of warnings) line(`  ! ${w}`);
  }
  if (errors.length) {
    line(`\nerrors (${errors.length}):`);
    for (const e of errors) line(`  ✗ ${e}`);
    process.exitCode = 1;
  } else line('\n✓ all checks passed');
  return result;
}

main().catch((e) => {
  console.error(`\n✗ ${e.message}\n`);
  process.exit(1);
});
