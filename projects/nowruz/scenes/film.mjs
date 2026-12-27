/**
 * film.mjs — «جادوی نوروز» assembled.
 *
 * Six scenes, one scene object, one clock. Each scene module owns its own local
 * time; this file is the only place that knows the running order, so re-timing a
 * scene is a one-line edit here and nothing else moves.
 *
 *   node studio/cli.mjs render projects/nowruz/scenes/film.mjs --out renders/nowruz.mp4
 *   node studio/cli.mjs render … --scale 0.5 --fps 12     # proxy, ~4× faster
 *   node studio/cli.mjs still … --at 132                   # one frame, any moment
 */

import { g } from '#studio/svg.mjs';
import { clamp } from '#studio/time.mjs';
import s01, { meta as m01 } from './s01_room.mjs';
import s02, { meta as m02 } from './s02_kitchen.mjs';
import s03, { meta as m03 } from './s03_classroom.mjs';
import s04, { meta as m04 } from './s04_grammar.mjs';
import s05, { meta as m05 } from './s05_yard.mjs';
import s06, { meta as m06 } from './s06_quiz.mjs';

/**
 * Camera. One slow move per scene — a 3 % push and a drift under 40 px — so the
 * frame is never frozen even when the acting is quiet. Deterministic in local
 * time, like everything else, and never more than the style bible allows.
 */
const CAM = {
  S01: { push: 0.035, dx: 26, dy: -6 },
  S02: { push: 0.028, dx: -34, dy: -8 },
  S03: { push: 0.03, dx: 30, dy: 0 },
  S04: { push: 0.018, dx: 12, dy: 0 },
  S05: { push: 0.03, dx: -26, dy: -6 },
  S06: { push: 0.022, dx: 0, dy: 0 },
};

function camera(inner, local, dur, c) {
  const p = clamp(local / Math.max(1, dur));
  const s = 1 + (c?.push ?? 0) * p;
  const cx = 960 + (c?.dx ?? 0) * (p - 0.5);
  const cy = 540 + (c?.dy ?? 0) * (p - 0.5);
  return g({ transform: `translate(960 540) scale(${s.toFixed(5)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})` }, inner);
}

const PARTS = [
  { draw: s01, meta: m01 },
  { draw: s02, meta: m02 },
  { draw: s03, meta: m03 },
  { draw: s04, meta: m04 },
  { draw: s05, meta: m05 },
  { draw: s06, meta: m06 },
];

let cursor = 0;
const shots = PARTS.map(({ draw, meta }) => {
  const from = cursor;
  const to = from + meta.duration;
  cursor = to;
  return {
    id: meta.id,
    from,
    to,
    // Scene-local time: every scene is written as if it starts at zero, so a
    // scene can be reviewed, re-timed or re-ordered without touching its code.
    draw: (t) => camera(draw(t - from), t - from, meta.duration, CAM[meta.id]),
  };
});

export default {
  width: 1920,
  height: 1080,
  fps: 24,
  duration: cursor,
  shots,
  totalSeconds: cursor,
};
