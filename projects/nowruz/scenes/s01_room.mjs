/**
 * S01 — «صبح نوروز» — Sara's room, 7:10 a.m.
 *
 * She does not stand in front of a window: she walks in, crosses the room, looks
 * out, crosses back to the shelf, reaches up, lifts the hyacinth down, carries it
 * and runs out when her mother calls. Every line she speaks is lip-synced from
 * its own text, so the mouth, the gesture and the caption are one performance.
 */

import { g, rect, ellipse, path, xform, circle } from '#studio/svg.mjs';
import { room, hyacinth } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease, tween, breathe } from '#studio/time.mjs';
import { chapterPlate, BRAND } from '#studio/teach.mjs';
import { cast, performance, line, grade } from './cast.mjs';

export const meta = { id: 'S01', title: 'صبح نوروز', duration: 58 };

const SHELF_X = 430;

/** Morning light crawls across the floor as the scene plays. */
function sunShaft(t) {
  const p = clamp(t / meta.duration);
  const x = lerp(1180, 980, p);
  return path(`M ${x} 470 L ${x + 420} 470 L ${x + 760} 1080 L ${x - 160} 1080 Z`, {
    fill: '#FFE9BC',
    opacity: 0.2 + Math.sin(t * 0.7) * 0.02,
  });
}

function dust(t) {
  return Array.from({ length: 16 }, (_, i) => {
    const seed = i * 12.9898;
    const x = 1050 + ((i * 97) % 700) + Math.sin(t * 0.5 + seed) * 26;
    const y = 420 + ((i * 61) % 480) + Math.cos(t * 0.42 + seed) * 18;
    return circle({ cx: x, cy: y, r: 2.6 + (i % 3), fill: '#FFF6E2', opacity: 0.14 + 0.12 * Math.sin(t * 1.3 + seed) });
  });
}

/**
 * The whole performance of the scene, declared once.
 * Times are scene-local seconds.
 */
const sara = performance({
  style: 'sara',
  y: 1010,
  seed: 0.4,
  walk: [
    { at: -0.6, dur: 3.6, fromX: -260, toX: 860 }, // enters
    { at: 29.2, dur: 2.2, fromX: 860, toX: 560 }, // to the shelf
    { at: 40.6, dur: 1.5, fromX: 560, toX: 720 }, // a step back
    { at: 48.0, dur: 2.6, fromX: 720, toX: 2080 }, // runs out to the kitchen
  ],
  // One line per caption, same words: the mouth and the recording are built from
  // these times, so a line that drifts here drifts everywhere.
  lines: [
    { at: 12.0, to: 19.6, text: 'خانه‌ی ما تمیز و بوی سنبل دارد. من این هفته را دوست دارم.' },
    { at: 20.4, to: 28.2, text: 'مادرم سبزی‌پلو می‌پزد. من هم کمک می‌کنم.' },
    { at: 31.4, to: 39.2, text: 'این سنبلِ من است. عطرش همه‌ی خانه را پر کرده.' },
    { at: 44.4, to: 47.2, text: 'می‌آیم مامان!' },
  ],
  gestures: [
    { at: 7.4, dur: 2.2, type: 'present' },
    { at: 13.6, dur: 2.6, type: 'point' },
    { at: 22.2, dur: 1.8, type: 'shrug' },
    { at: 31.4, dur: 3.4, type: 'reach' }, // reaches the shelf
    { at: 35.6, dur: 2.4, type: 'carry' }, // the hyacinth comes down
    { at: 41.2, dur: 1.0, type: 'nod' },
    { at: 44.6, dur: 1.2, type: 'nod' },
  ],
  looks: [
    { at: 2.4, to: [0.5, 0], hold: 4 },
    { at: 12.8, to: [-0.6, 0.1], hold: 3 },
    { at: 30.0, to: [-0.8, -0.5], hold: 8 },
    { at: 40.0, to: [0.7, 0], hold: 6 },
  ],
  moods: [
    { at: 7.0, type: 'happy' },
    { at: 26.8, type: 'neutral' },
    { at: 31.4, type: 'happy' },
    { at: 44.0, type: 'surprised' },
    { at: 45.6, type: 'happy' },
  ],
});

/** The hyacinth: on the shelf until she lifts it, then in her hands. */
function propHyacinth(t) {
  const lift = clamp(norm(t, 35.4, 36.6));
  const shelfY = 330;
  const handY = 648;
  if (t < 35.4) return hyacinth({ x: SHELF_X, y: shelfY, s: 1.05, t });
  const x = lerp(SHELF_X, sara.at(t).x, ease.outCubic(lift));
  const y = lerp(shelfY, handY, ease.outCubic(lift));
  // carried out of frame with her
  const out = clamp(norm(t, 48, 50.4));
  return hyacinth({ x: x + out * 900, y: y, s: 1.15, t: t + 1 });
}

export default function s01(t, offset = 0) {
  const lt = t;

  const actors = g({}, sara.draw(lt));

  const overlays = [
    t < 6
      ? chapterPlate({ x: 760, y: 250, w: 800, kicker: 'درس سوم · حال ساده', title: 'جادوی نوروز', t: clamp(lt / 1.2) * (1 - clamp(norm(lt, 4.6, 5.6))) })
      : null,

    line(lt, { text: 'هر سال، خانواده‌ی من نوروز را جشن می‌گیرند.', name: 'راوی', from: 6.4, to: 11.8 }),
    line(lt, { text: 'خانه‌ی ما تمیز و بوی سنبل دارد. من این هفته را دوست دارم.', name: 'سارا', from: 12.0, to: 20.0 }),
    line(lt, { text: 'مادرم سبزی‌پلو می‌پزد. من هم کمک می‌کنم.', name: 'سارا', from: 20.4, to: 28.4 }),
    line(lt, { text: 'این سنبلِ من است. عطرش همه‌ی خانه را پر کرده.', name: 'سارا', from: 31.4, to: 39.4 }),
    line(lt, { text: 'سارا! صبحانه آماده است!', name: 'مادر', from: 40.6, to: 44.2, x: 520, w: 900 }),
    line(lt, { text: 'می‌آیم مامان!', name: 'سارا', from: 44.4, to: 47.4 }),
    lt > 50 ? line(lt, { text: 'و بعد از نوروز، همه‌چیز تازه می‌شود.', name: 'راوی', from: 51, to: 57.4 }) : null,

    grade({ warm: lt > 30 ? 0.12 : 0.08, vig: 0.35 }),
  ];

    // the carried flower is drawn in front of her; on the shelf it belongs behind her
  const carried = lt >= 35.4;
  return g(
    {},
    room({ t: lt, depth: 800, shelfHyacinth: false }),
    sunShaft(lt),
    g({}, dust(lt)),
    carried ? actors : g({}, propHyacinth(lt), actors),
    carried ? propHyacinth(lt) : null,
    overlays,
  );
}
