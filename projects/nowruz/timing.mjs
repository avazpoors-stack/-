/**
 * timing.mjs — how long each line actually takes to *say*, as opposed to how long
 * its caption stays on screen.
 *
 * A caption window and a spoken line are not the same length. The window is
 * pictures: it runs until the next beat so the reader has time. The recording is
 * whatever the voice needs. Lip-sync has to follow the recording, or the mouth
 * keeps moving after the sound has stopped.
 *
 * vo-timing.json is written by tools/vo-assemble.mjs after it measures every
 * clip, and is keyed by the line's text (the scenes already know their text, so
 * nothing in the scenes has to carry a recording detail). Missing file, missing
 * line → `null`, and the character lip-syncs to its window as before. That keeps
 * a fresh clone renderable with no audio at all.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, 'vo-timing.json');

const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

let map = null;
try {
  const rows = JSON.parse(fs.readFileSync(file, 'utf8')).lines || [];
  map = new Map();
  for (const r of rows) {
    const k = norm(r.text);
    // Two lines may share a phrase; keep the shorter recording so the mouth
    // never outruns the sound.
    const prev = map.get(k);
    if (prev === undefined || r.speak < prev) map.set(k, r.speak);
  }
} catch {
  map = null;
}

export const hasVoiceTiming = () => map !== null;

/** Seconds this exact line takes to speak, or null if it was never recorded. */
export function speakFor(text) {
  if (!map) return null;
  const v = map.get(norm(text));
  return v === undefined ? null : v;
}
