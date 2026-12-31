/**
 * S05 — «سفرهٔ هفت‌سین» — the language doing its job.
 *
 * No teaching object appears in this scene on purpose. Everything learned in
 * S02–S04 now shows up as ordinary talk around the table: the -s, the do/does
 * question, the possessives. This is the transfer beat — the moment the film
 * proves the lesson was useful rather than merely shown.
 *
 * Staging note: nobody was placed here — all three walk in from off-screen and
 * arrive at the table at different moments, so even the quiet lines happen in a
 * frame where the bodies are still settling.
 */

import { g } from '#studio/svg.mjs';
import { yard, nowruzCorner } from '#studio/sets.mjs';
import { clamp } from '#studio/time.mjs';
import { bubbleEn } from '#studio/teach.mjs';
import { performance, line, grade } from './cast.mjs';

export const meta = { id: 'S05', title: 'سفرهٔ هفت‌سین', duration: 76 };

const T = { alexQ: 14, saraA: 20, momQ: 30, poss: 40, toast: 58, out: 66 };

const mother = performance({
  style: 'mother',
  x: 880,
  y: 1005,
  seed: 1.9,
  walk: [{ at: 0.4, dur: 3.0, fromX: 2260, toX: 880 }],
  lines: [
    { at: 3.6, to: 8.4, text: 'سفره آماده است! همه دور آن جمع شوید.' },
    { at: 8.8, to: 13.2, text: 'نوروز مبارک!' },
    { at: 30.4, to: 36.6, text: 'Does Alex like sabzi polo?' },
    { at: 50.4, to: 56.0, text: 'این سبزهٔ ماست؛ هر روز به آن آب می‌دهم.' },
    { at: 60.0, to: 65.0, text: 'بنشینید؛ چای آماده است.' },
  ],
  gestures: [
    { at: 4.0, dur: 4.4, type: 'present' },
    { at: 9.0, dur: 2.4, type: 'clap' },
    { at: 30.2, dur: 4.4, type: 'present' },
    { at: 50.0, dur: 4.0, type: 'point' },
    { at: 60.0, dur: 3.0, type: 'present' },
  ],
  looks: [
    { at: 0.6, to: [-0.6, 0], hold: 22 },
    { at: 30.0, to: [0.7, 0], hold: 8 },
    { at: 50.0, to: [-0.3, 0.3], hold: 8 },
    { at: 60.0, to: [0.4, 0], hold: 8 },
  ],
  moods: [
    { at: 0, type: 'happy' },
    { at: 9.0, type: 'happy' },
    { at: 30.0, type: 'neutral' },
    { at: 58.0, type: 'happy' },
  ],
});

const sara = performance({
  style: 'sara',
  x: 520,
  y: 1015,
  seed: 0.4,
  walk: [{ at: 0.8, dur: 2.6, fromX: -320, toX: 520 }],
  lines: [
    { at: 20.4, to: 28.6, text: 'Yes, I do! مادرم بهترین سبزی‌پلو را می‌پزد.' },
    { at: 55.2, to: 59.0, text: 'و این آینهٔ من است، مال مادربزرگ است.' },
    { at: 65.4, to: 68.6, text: 'پس همه‌چیز آماده است!' },
  ],
  gestures: [
    { at: 20.2, dur: 4.6, type: 'present' },
    { at: 55.0, dur: 3.4, type: 'point' },
    { at: 65.4, dur: 2.6, type: 'clap' },
  ],
  looks: [
    { at: 1.0, to: [0.6, 0], hold: 14 },
    { at: 20.0, to: [0.7, 0], hold: 10 },
    { at: 50.0, to: [0.8, 0.2], hold: 8 },
    { at: 62.0, to: [-0.5, 0], hold: 6 },
  ],
  moods: [
    { at: 0, type: 'happy' },
    { at: 20.0, type: 'happy' },
    { at: 62.0, type: 'happy' },
  ],
});

const alex = performance({
  style: 'alex',
  x: 1400,
  y: 1040,
  seed: 2.6,
  walk: [{ at: 1.6, dur: 3.4, fromX: 2520, toX: 1400 }],
  lines: [
    { at: 14.0, to: 19.4, text: 'Do you like Nowruz?' },
    { at: 37.0, to: 43.0, text: 'Yes, he does. خیلی هم!' },
    { at: 44.4, to: 49.4, text: 'And this is my haft-sin plate.' },
  ],
  gestures: [
    { at: 13.6, dur: 3.6, type: 'raise' },
    { at: 19.4, dur: 2.6, type: 'lower' },
    { at: 37.0, dur: 2.4, type: 'nod' },
    { at: 44.2, dur: 3.6, type: 'present' },
  ],
  looks: [
    { at: 1.8, to: [-0.9, 0], hold: 16 },
    { at: 14.0, to: [-0.8, 0], hold: 8 },
    { at: 44.0, to: [-0.4, 0.2], hold: 8 },
  ],
  moods: [
    { at: 0, type: 'happy' },
    { at: 13.6, type: 'neutral' },
    { at: 37.0, type: 'happy' },
  ],
});

export default function s05(t, offset = 0) {
  const lt = t;

  const actors = g({}, mother.draw(lt), sara.draw(lt), alex.draw(lt));

  const overlays = [
    lt > T.alexQ - 0.3 && lt < T.saraA + 2
      ? bubbleEn({ x: 1150, y: 230, w: 660, text: 'Do you like Nowruz?', hl: ['Do'], state: 'plain', t: clamp((lt - T.alexQ + 0.3) / 0.5), tail: 'right', sub: 'نوروز را دوست داری؟' })
      : null,
    lt >= T.saraA && lt < T.momQ + 1
      ? bubbleEn({ x: 400, y: 112, w: 1010, text: 'Yes, I do. And my mother cooks the best sabzi polo!', hl: ['do', 'my'], state: 'plain', t: clamp((lt - T.saraA) / 0.5), tail: 'left', size: 30 })
      : null,
    lt >= T.momQ && lt < T.poss + 2
      ? bubbleEn({ x: 640, y: 230, w: 700, text: 'Does Alex like sabzi polo?', hl: ['Does'], state: 'plain', t: clamp((lt - T.momQ) / 0.5), tail: 'left', size: 32 })
      : null,
    line(lt, { text: 'سفره آماده است! همه دور آن جمع شوید.', name: 'مادر', from: 3.6, to: 8.4, y: 900, w: 1180 }),
    line(lt, { text: 'نوروز مبارک!', name: 'همه', from: 8.8, to: 13.2, y: 900, w: 1180 }),
    line(lt, { text: 'Do you like Nowruz?', name: 'الکس', from: T.alexQ + 0.4, to: T.alexQ + 5.4, y: 900, w: 1180 }),
    line(lt, { text: 'Yes, I do! مادرم بهترین سبزی‌پلو را می‌پزد.', name: 'سارا', from: T.saraA + 0.4, to: T.saraA + 8.6, y: 900, w: 1180 }),
    line(lt, { text: 'Does Alex like sabzi polo?', name: 'مادر', from: T.momQ + 0.4, to: T.momQ + 6.2, y: 900, w: 1180 }),
    line(lt, { text: 'Yes, he does. خیلی هم!', name: 'الکس', from: 37.0, to: 43.0, y: 900, w: 1180 }),
    line(lt, { text: 'And this is my haft-sin plate. این بشقاب من است.', name: 'الکس', from: 44.4, to: 49.4, y: 900, w: 1180 }),
    line(lt, { text: 'و این آینهٔ من است، مال مادربزرگ است.', name: 'سارا', from: 55.2, to: 59.0, y: 900, w: 1180 }),
    line(lt, { text: 'این سبزهٔ ماست؛ هر روز به آن آب می‌دهم.', name: 'مادر', from: 50.4, to: 55.0, y: 900, w: 1180 }),
    line(lt, { text: 'پس همه‌چیز آماده است!', name: 'سارا', from: 65.4, to: 68.6, y: 900, w: 1180 }),
    grade({ warm: 0.2, vig: 0.24 }),
  ];

  return g({}, yard({ t: lt, actors, depth: 700 }), nowruzCorner({ x: 1010, y: 1032, s: 1.5, t: lt }), overlays);
}
