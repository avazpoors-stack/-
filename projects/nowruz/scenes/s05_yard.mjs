/**
 * S05 — «سفرهٔ هفت‌سین» — the language doing its job.
 *
 * No teaching object appears in this scene on purpose. Everything learned in
 * S02–S04 now shows up as ordinary talk around the table: the -s, the do/does
 * question, the possessives. This is the transfer beat — the moment the film
 * proves the lesson was useful rather than merely shown.
 */

import { g, rect, circle, ellipse, path } from '#studio/svg.mjs';
import { yard, nowruzCorner } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease, breathe } from '#studio/time.mjs';
import { bubbleEn, faText } from '#studio/teach.mjs';
import { cast, talking, line, grade } from './cast.mjs';

export const meta = { id: 'S05', title: 'سفرهٔ هفت‌سین', duration: 76 };

export default function s05(t, offset = 0) {
  const lt = t;
  const T = { gather: 0, alexQ: 14, saraA: 20, momQ: 30, poss: 40, toast: 58, out: 68 };

  const actors = g(
    {},
    cast('sara', { x: 520, y: 1015, pose: left(lt), expression: 'happy', t: lt, look: [0.5, 0] }),
    cast('mother', { x: 860, y: 1005, pose: talking(lt, 1.4), expression: 'happy', t: lt + 1.6, look: [-0.3, 0] }),
    cast('alex', { x: 1180, y: 1010, pose: lt > T.alexQ ? { armL: { a1: -12, a2: -6 }, armR: { a1: 16, a2: 10 }, headTilt: 4 } : talking(lt, 0.5), expression: lt > T.alexQ ? 'surprised' : 'happy', t: lt + 0.8, look: [-0.5, 0] }),
  );

  const overlay = [
    // Alex asks the question he just learned — and gets a short answer
    lt > T.alexQ - 0.3 && lt < T.saraA + 2
      ? bubbleEn({ x: 980, y: 250, w: 660, text: 'Do you like Nowruz?', hl: ['Do'], state: 'plain', t: clamp((lt - T.alexQ + 0.3) / 0.5), tail: 'right', sub: 'نوروز را دوست داری؟' })
      : null,
    lt >= T.saraA && lt < T.momQ + 1
      ? bubbleEn({ x: 300, y: 260, w: 560, text: 'Yes, I do. And my mother cooks the best sabzi polo!', hl: ['do', 'my'], state: 'plain', t: clamp((lt - T.saraA) / 0.5), tail: 'left', size: 32 })
      : null,
    lt >= T.momQ && lt < T.poss + 2
      ? bubbleEn({ x: 700, y: 240, w: 700, text: 'Does Alex like sabzi polo?', hl: ['Does'], state: 'plain', t: clamp((lt - T.momQ) / 0.5), tail: 'left', size: 32 })
      : null,
    // possessive round: each character names one thing on the table
    lt >= T.poss && lt < T.poss + 3.2 ? faText({ x: 1180, y: 830, children: 'این سبزهٔ من است.', size: 36, weight: 700, fill: '#FFFFFF' }) : null,
    lt >= T.poss + 3.4 && lt < T.poss + 6.6 ? faText({ x: 900, y: 820, children: 'و این آینهٔ او است.', size: 36, weight: 700, fill: '#FFFFFF' }) : null,
    lt >= T.poss + 6.8 && lt < T.poss + 10 ? faText({ x: 620, y: 810, children: 'سفرهٔ ما کنار پنجره است.', size: 36, weight: 700, fill: '#FFFFFF' }) : null,

    line(lt, { text: 'سفره آماده است! همه دور آن جمع شوید.', name: 'مادر', from: 1.2, to: 8.4, y: 900, w: 1180 }),
    line(lt, { text: 'نوروز مبارک!', name: 'همه', from: 8.8, to: 13.2, y: 900, w: 1180 }),
    line(lt, { text: 'Do you like Nowruz?', name: 'الکس', from: T.alexQ, to: T.alexQ + 5.4, y: 900, w: 1180 }),
    line(lt, { text: 'Yes, I do! مادرم بهترین سبزی‌پلو را می‌پزد.', name: 'سارا', from: T.saraA + 0.4, to: T.saraA + 8.6, y: 900, w: 1180 }),
    line(lt, { text: 'Does Alex like sabzi polo?', name: 'مادر', from: T.momQ + 0.4, to: T.momQ + 6.2, y: 900, w: 1180 }),
    line(lt, { text: 'Yes, he does. خیلی هم!', name: 'الکس', from: T.momQ + 6.6, to: T.momQ + 11.0, y: 900, w: 1180 }),
    line(lt, { text: 'پس همه‌چیز را با هم داریم: سبزه، آینه، و یک جملهٔ خوب.', name: 'سارا', from: T.poss + 10.4, to: T.poss + 16 }),
    lt > T.toast
      ? g({ opacity: clamp(norm(lt, T.toast, T.toast + 0.8)) },
          faText({ x: 960, y: 620, children: 'نوروز مبارک!', size: 92, weight: 700, fill: '#FFF6DF' }))
      : null,
    grade({ warm: 0.16, vig: 0.3 }),
  ];

  return g(
    {},
    yard({ t: lt, depth: 700, actors: g({}, actors, nowruzCorner({ x: 1580, y: 1020, s: 1.28, t: lt })) }),
    overlay,
  );
}

/** Sara leans toward the table; used so her pose is not a bare idle. */
function left(t) {
  return {
    armL: { a1: -10 + Math.sin(t * 1.5) * 3, a2: -6 + Math.sin(t * 1.2) * 3 },
    armR: { a1: 8, a2: 4 },
    headTilt: 3,
  };
}
