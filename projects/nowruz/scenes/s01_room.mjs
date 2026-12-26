/**
 * S01 — «صبح نوروز» — Sara's room, 7:10 a.m.
 *
 * Story engine: establish Sara, her family, and the season. Language engine:
 * every line of narration is already simple present with a possessive adjective,
 * so the ear is primed before the grammar is ever named. Nothing is taught here
 * on purpose — the film earns its lesson in S02–S04.
 */

import { g, rect, ellipse, path, xform, circle } from '#studio/svg.mjs';
import { room, hyacinth } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease, tween, breathe } from '#studio/time.mjs';
import { chapterPlate, BRAND } from '#studio/teach.mjs';
import { cast, talking, line, grade, rise } from './cast.mjs';

export const meta = { id: 'S01', title: 'صبح نوروز', duration: 58 };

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
    const o = 0.14 + 0.12 * Math.sin(t * 1.3 + seed);
    return circle({ cx: x, cy: y, r: 2.6 + (i % 3), fill: '#FFF6E2', opacity: o });
  });
}

export default function s01(t, offset = 0) {
  const lt = t; // this scene owns its own clock
  const saraPose = talking(lt, 0.2);
  // she reaches for the hyacinth in the second beat
  const reach = clamp(norm(lt, 30, 34));
  const pose = {
    armL: { a1: lerp(-16, -34, ease.outCubic(reach)), a2: lerp(-12, -20, reach) },
    armR: { a1: lerp(16, 26, reach), a2: 12 },
    headTilt: lerp(2, -7, reach),
  };

  const actors = g(
    {},
    cast('sara', {
      x: 860,
      y: 1010,
      pose: lt < 30 ? saraPose : pose,
      expression: lt > 8 && lt < 26 ? 'happy' : 'neutral',
      t: lt,
      mouth: lt % 5.2 < 1.4 ? 'aa' : lt % 5.2 < 2.6 ? 'ee' : 'rest',
      look: [lerp(0, 0.7, reach), -0.1],
    }),
  );

  const overlays = [
    // chapter plate — the storybook "page turn" that opens the film
    t < 6
      ? chapterPlate({ x: 150, y: 250, w: 780, kicker: 'درس سوم · حال ساده', title: 'جادوی نوروز', t: clamp(lt / 1.2) * (1 - clamp(norm(lt, 4.6, 5.6))) })
      : null,

    // narration
    line(lt, {
      text: 'هر سال، خانواده‌ی من نوروز را جشن می‌گیرند.',
      name: 'راوی',
      from: 6.4,
      to: 12.2,
    }),
    line(lt, {
      text: 'خانه‌ی ما تمیز و بوی سنبل دارد. من این هفته را دوست دارم.',
      name: 'سارا',
      from: 12.6,
      to: 20.4,
    }),
    line(lt, {
      text: 'مادرم سبزی‌پلو می‌پزد. من هم کمک می‌کنم.',
      name: 'سارا',
      from: 20.8,
      to: 28.4,
    }),

    // the story turn: she turns to the hyacinth on the shelf
    line(lt, {
      text: 'این سنبلِ من است. عطرش همه‌ی خانه را پر کرده.',
      name: 'سارا',
      from: 31.4,
      to: 38.6,
    }),
    line(lt, {
      text: 'سارا! صبحانه آماده است!',
      name: 'مادر',
      from: 39.4,
      to: 44.0,
      x: 520,
      w: 900,
    }),
    line(lt, {
      text: 'می‌آیم مامان!',
      name: 'سارا',
      from: 44.4,
      to: 47.4,
    }),
    // hand-off to the kitchen: she runs out of frame right
    lt > 50
      ? g({ opacity: ease.outCubic(clamp(norm(lt, 50, 52))) },
          line(lt, { text: 'و بعد از نوروز، همه‌چیز تازه می‌شود.', name: 'راوی', from: 51, to: 57.4 }),
        )
      : null,

    grade({ warm: lt > 30 ? 0.12 : 0.08, vig: 0.35 }),
  ];

  return g(
    {},
    room({ t: lt, actors, depth: 800 }),
    sunShaft(lt),
    g({}, dust(lt)),
    overlays,
  );
}
