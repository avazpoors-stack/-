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

import s01, { meta as m01 } from './s01_room.mjs';
import s02, { meta as m02 } from './s02_kitchen.mjs';
import s03, { meta as m03 } from './s03_classroom.mjs';
import s04, { meta as m04 } from './s04_grammar.mjs';
import s05, { meta as m05 } from './s05_yard.mjs';
import s06, { meta as m06 } from './s06_quiz.mjs';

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
    draw: (t) => draw(t - from),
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
