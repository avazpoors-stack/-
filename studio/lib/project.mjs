/**
 * project.mjs — the contract that glues the stages together.
 *
 * A project folder (scaffolded by `cli.mjs new`) holds:
 *   project.json     single source of truth: id, spec, palette, fonts, gates
 *   shotlist.csv     one row per shot — the spine every department works from
 *   bible/           style bible + character/look references
 *   scenes/          the code that draws the shots
 *   audio/           vo/, music/, sfx/, mixes/
 *   renders/         proxies, stills, masters (git-ignored)
 *
 * Validating the shot list is a gate, not a nicety: if the durations do not add
 * up to the target, every downstream estimate is wrong.
 */

import fs from 'node:fs';
import path from 'node:path';

export const SHOT_COLUMNS = [
  'id', // S01 — never renumber mid-project
  'scene', // which scene/beat it belongs to
  'seconds', // planned duration; the sum must equal target_duration
  'shot_size', // WS / MS / MCU / CU / ECU / INSERT / OTS
  'camera', // static / push-in / pan / hand-held / whip
  'action', // what physically happens (one sentence, present tense)
  'dialogue', // VO line or "-"
  'assets', // characters/props on screen: merad, home, phone
  'sfx', // sound effect cues
  'status', // planned / layout / animated / comped / approved / retake
];

const REQUIRED = ['id', 'scene', 'seconds', 'shot_size', 'camera', 'action', 'status'];

/** Minimal RFC-4180-ish CSV parser (quoted fields, embedded commas). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

export function writeCsv(rows) {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = String(v ?? '');
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(','),
    )
    .join('\n') + '\n';
}

export function loadProject(dir) {
  const root = path.resolve(dir);
  const pjPath = path.join(root, 'project.json');
  if (!fs.existsSync(pjPath)) throw new Error(`no project.json in ${root}`);
  const project = JSON.parse(fs.readFileSync(pjPath, 'utf8'));

  const csvPath = path.join(root, 'shotlist.csv');
  let shots = [];
  if (fs.existsSync(csvPath)) {
    const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
    const header = rows[0].map((h) => h.trim());
    shots = rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()])));
  }
  return { root, project, shots, header: shots.length ? Object.keys(shots[0]) : [] };
}

/** Validate a project + shot list. Returns { ok, errors, warnings, stats }. */
export function validateProject({ project, shots, root }) {
  const errors = [];
  const warnings = [];
  for (const k of ['id', 'title', 'fps', 'width', 'height', 'target_duration']) {
    if (project[k] === undefined) errors.push(`project.json: missing "${k}"`);
  }
  if (!shots.length) errors.push('shotlist.csv: no shots');
  const seen = new Set();
  for (const [i, s] of shots.entries()) {
    const row = i + 2; // 1-based + header
    for (const col of REQUIRED) if (!s[col]) errors.push(`shotlist.csv:${row}: missing "${col}"`);
    if (s.id && seen.has(s.id)) errors.push(`shotlist.csv:${row}: duplicate id "${s.id}"`);
    if (s.id) seen.add(s.id);
    if (!/^S\d{2,3}[a-z]?$/.test(s.id || '')) warnings.push(`shotlist.csv:${row}: id "${s.id}" should look like S01 or S02b`);
    const sec = Number(s.seconds);
    if (!Number.isFinite(sec) || sec <= 0) errors.push(`shotlist.csv:${row}: seconds must be a positive number`);
    if (Number.isFinite(sec) && sec * (project.fps || 24) < 8) warnings.push(`shotlist.csv:${row}: ${sec}s is under 8 frames — reads as a flash`);
  }

  const total = shots.reduce((a, s) => a + (Number(s.seconds) || 0), 0);
  const target = Number(project.target_duration);
  const drift = Number.isFinite(target) ? total - target : 0;
  if (Number.isFinite(target) && Math.abs(drift) > 0.05 * target) {
    errors.push(`timing: shots sum to ${total.toFixed(2)}s but target is ${target}s (${drift > 0 ? '+' : ''}${drift.toFixed(2)}s, >5%)`);
  } else if (Math.abs(drift) > 0.001) {
    warnings.push(`timing: ${drift > 0 ? '+' : ''}${drift.toFixed(2)}s vs target (within 5%, fine)`);
  }

  const bible = path.join(root, 'bible', 'style-bible.md');
  if (!fs.existsSync(bible)) warnings.push('bible/style-bible.md is missing — design stage not started');
  else {
    const b = fs.readFileSync(bible, 'utf8');
    if (/#000000|#121212|#[0-9A-Fa-f]{6}/.test(b) === false) warnings.push('style bible has no hex colours');
    if (/TODO|TBD|\[x\]/.test(b)) warnings.push('style bible still has TODOs');
  }

  const statusCounts = shots.reduce((a, s) => ((a[s.status || 'unknown'] = (a[s.status || 'unknown'] || 0) + 1), a), {});
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      shots: shots.length,
      seconds: +total.toFixed(2),
      target,
      frames: Math.round(total * (project.fps || 24)),
      statusCounts,
    },
  };
}

/** Human-readable board (what a producer looks at every morning). */
export function board({ project, shots }) {
  const pad = (s, n) => String(s ?? '').padEnd(n).slice(0, n);
  const lines = [];
  lines.push(`${project.title} · ${project.width}x${project.height}@${project.fps} · target ${project.target_duration}s`);
  lines.push(`${pad('id', 6)}${pad('scene', 12)}${pad('sec', 6)}${pad('size', 8)}${pad('camera', 12)}${pad('status', 11)}action`);
  for (const s of shots) {
    lines.push(`${pad(s.id, 6)}${pad(s.scene, 12)}${pad(s.seconds, 6)}${pad(s.shot_size, 8)}${pad(s.camera, 12)}${pad(s.status, 11)}${(s.action || '').slice(0, 60)}`);
  }
  return lines.join('\n');
}
