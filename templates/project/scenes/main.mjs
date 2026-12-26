/**
 * main.mjs — starter scene for a new project.
 *
 * It reads ../project.json and ../shotlist.csv and renders a **blockout
 * animatic**: every shot becomes a timed card with its id, size, camera and
 * action, cut at the durations from the shot list. That is the cheapest way to
 * feel the pacing before a single frame is animated — and it proves the shot
 * list, the frame math and the render chain in one go.
 *
 *   node studio/cli.mjs render projects/<name>/scenes/main.mjs \
 *        --out renders/animatic.mp4 --scale 0.5 --fps 12
 *
 * Replace each shot's draw() with real staging as the shot advances:
 * planned → layout (blockout) → animated → comped → approved.
 */

import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { clamp, ease } from '#studio/time.mjs';
import { g, rect, text, vignette, vignetteDef, xform } from '#studio/svg.mjs';
import { loadProject } from '#studio/project.mjs';

const ROOT = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '..');
const { project, shots: rows } = loadProject(ROOT);

const W = project.width;
const H = project.height;
const FPS = project.fps;
const P = project.palette;

/** Persian-aware greedy line breaker (per line, resvg shapes each line). */
function wrap(str, maxChars) {
  const out = [];
  let cur = '';
  for (const word of String(str).split(/\s+/)) {
    if (!cur) cur = word;
    else if ((cur + ' ' + word).length <= maxChars) cur += ' ' + word;
    else {
      out.push(cur);
      cur = word;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Cumulative timing from the CSV — the CSV is the source of truth, not the code. */
let cursor = 0;
const shots = rows.map((row, i) => {
  const from = cursor;
  const dur = Number(row.seconds) || 1;
  cursor += dur;
  return {
    id: row.id,
    from,
    to: from + dur,
    draw(t, ctx) {
      const p = clamp(t / Math.min(0.5, dur * 0.4));
      const slide = (1 - ease.outCubic(p)) * 30;
      const lines = wrap(row.action, 46);
      return g(
        { opacity: clamp(p * 1.5) },
        xform({ y: slide },
          text({ x: W / 2, y: H * 0.3, size: 34, weight: 600, fill: P.gold, letterSpacing: 4, rtl: false, children: `${row.id} · ${row.shot_size}` }),
          text({ x: W / 2, y: H * 0.47, size: 62, weight: 700, fill: P.ink, children: row.scene }),
          ...lines.map((ln, k) => text({ x: W / 2, y: H * 0.56 + k * 44, size: 30, fill: P.muted, children: ln })),
          text({ x: W / 2, y: H * 0.78, size: 24, fill: P.muted, rtl: false, children: `${dur.toFixed(2)}s · ${Math.round(dur * FPS)}f · ${row.camera}` }),
          row.dialogue && row.dialogue !== '-'
            ? text({ x: W / 2, y: H * 0.86, size: 34, weight: 600, fill: P.accent, children: `«${row.dialogue}»` })
            : null,
        ),
        // duration bar: how much of the shot you are inside
        rect({ x: W * 0.1, y: H * 0.93, width: W * 0.8, height: 4, rx: 2, fill: P.ink, fillOpacity: 0.12 }),
        rect({ x: W * 0.1, y: H * 0.93, width: W * 0.8 * clamp(t / dur), height: 4, rx: 2, fill: P.accent }),
        vignette({ width: W, height: H, strength: 0.6 }),
      );
    },
  };
});

export default {
  id: `${project.id}-animatic`,
  title: project.title,
  width: W,
  height: H,
  fps: FPS,
  duration: cursor,
  font: 'Vazirmatn',
  palette: P,
  background: P.bg,
  defs: vignetteDef({ width: W, height: H, id: 'vig' }),
  shots,
};
