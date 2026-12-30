/**
 * S02 — «آشپزخانه» — the first grammar turn.
 *
 * Sara walks in, her mother is actually cooking (the stirring arm never stops
 * while she listens), and the mistake is spoken out loud. The correction happens
 * in the same bubble: red → green, the torn-out word travelling in between.
 *
 * Motion is the point: mother stirs → turns → speaks → turns back; Sara enters,
 * gestures, shrugs, repeats the sentence correctly, then leaves for school.
 */

import { g, rect, ellipse, path, xform, circle } from '#studio/svg.mjs';
import { kitchen } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease, breathe } from '#studio/time.mjs';
import { grammarCard, bubbleEn, wordChip, caption, BRAND } from '#studio/teach.mjs';
import { performance, line, grade, scrim } from './cast.mjs';

export const meta = { id: 'S02', title: 'آشپزخانه', duration: 96 };

const T = {
  wrong: 12,
  wrongChip: 14.2,
  motherTurn: 21,
  fixChip: 24.5,
  card: 30,
  drill: 56,
  negative: 68,
  out: 86,
};

const mother = performance({
  style: 'mother',
  x: 432,
  y: 1016,
  seed: 1.2,
  gestures: [
    { at: 0, dur: 20.5, type: 'stir', fade: 0.4 },
    { at: 20.8, dur: 3.0, type: 'present' },
    { at: 24.4, dur: 6.4, type: 'point' },
    { at: 44.0, dur: 2.0, type: 'nod' },
    { at: 57.0, dur: 2.2, type: 'present' },
    { at: 88.0, dur: 3.4, type: 'point' },
  ],
  lines: [
    { at: 10.8, to: 13.4, text: 'خوب است! یک جمله بگو.' },
    { at: 24.8, to: 30.6, text: 'تقریباً! cook برای من است، برای مادرت cooks است.' },
    { at: 88.2, to: 92.4, text: 'حالا برو، دیرت نشود!' },
  ],
  looks: [
    { at: 0, to: [-0.4, 0.4], hold: 20 },
    { at: 20.6, to: [0.9, 0], hold: 22 },
    { at: 56.0, to: [0.9, 0], hold: 12 },
    { at: 86.0, to: [0.8, 0], hold: 8 },
  ],
  moods: [
    { at: 0, type: 'neutral' },
    { at: 22.0, type: 'happy' },
    { at: 58.0, type: 'happy' },
  ],
});

const sara = performance({
  style: 'sara',
  x: 860,
  y: 1010,
  seed: 0.6,
  walk: [
    { at: 0.4, dur: 2.8, fromX: 2080, toX: 860 },
    { at: 90.0, dur: 2.4, fromX: 860, toX: -320 },
  ],
  lines: [
    { at: 3.2, to: 10.6, text: 'مامان، امروز در کلاس باید درباره‌ی نوروز انگلیسی حرف بزنیم.' },
    { at: 13.6, to: 16.8, text: 'My mother cook sabzi polo.' },
    { at: 21.6, to: 24.4, text: 'درست بود؟' },
    { at: 56.4, to: 64.0, text: 'My mother cooks sabzi polo every Nowruz.' },
    { at: 92.6, to: 95.4, text: 'دارم می‌روم! امروز روز خوبی است.' },
  ],
  gestures: [
    { at: 4.0, dur: 2.6, type: 'present' },
    { at: 12.2, dur: 4.0, type: 'present' },
    { at: 16.4, dur: 1.6, type: 'shrug' },
    { at: 22.0, dur: 3.0, type: 'shrug' },
    { at: 40.0, dur: 2.2, type: 'nod' },
    { at: 56.0, dur: 3.2, type: 'present' },
    { at: 64.0, dur: 1.8, type: 'nod' },
  ],
  looks: [
    { at: 2.0, to: [-0.9, 0], hold: 18 },
    { at: 20.0, to: [-0.9, 0], hold: 12 },
    { at: 56.0, to: [-0.9, 0], hold: 10 },
    { at: 88.0, to: [0.4, 0], hold: 6 },
  ],
  moods: [
    { at: 0, type: 'happy' },
    { at: 12.2, type: 'neutral' },
    { at: 16.4, type: 'surprised' },
    { at: 26.0, type: 'happy' },
    { at: 56.0, type: 'happy' },
  ],
});

export default function s02(t, offset = 0) {
  const lt = t;

  const behind = '';
  const front = g({}, mother.draw(lt), sara.draw(lt));

  const bubbleVisible = lt > T.wrong - 0.4 && lt < T.card - 0.3;
  const corrected = lt >= T.fixChip;

  const bubble = bubbleVisible
    ? bubbleEn({
        x: 700,
        y: 128,
        w: 700,
        text: corrected ? 'My mother cooks sabzi polo.' : 'My mother cook sabzi polo.',
        hl: corrected ? ['cooks'] : ['cook'],
        state: corrected ? 'good' : 'bad',
        t: clamp((lt - (T.wrong - 0.4)) / 0.5),
        tail: 'left',
        sub: 'مادرم سبزی‌پلو می‌پزد.',
      })
    : null;

  const chip =
    lt > T.wrongChip && lt < T.fixChip
      ? wordChip({ x: 640, y: 170, word: 'cook', state: 'bad', t: clamp((lt - T.wrongChip) / 0.4), rotate: -6 })
      : null;
  const fix =
    lt >= T.fixChip && lt < T.fixChip + 4.2
      ? wordChip({ x: 640, y: 170, word: 'cooks', state: 'good', t: clamp((lt - T.fixChip) / 0.45), rotate: 3 })
      : null;

  const cardReveal = clamp(norm(lt, T.card, T.card + 0.9));
  const card =
    cardReveal > 0.001 && lt < T.drill - 2
      ? grammarCard({
          x: 1030,
          y: 180,
          w: 820,
          title: 'قانون سوم‌شخص مفرد',
          tag: 'درس ۳',
          reveal: cardReveal,
          rows: [
            { fa: 'او (مفرد): فعل + s' },
            { fa: 'مادرم هر نوروز سبزی‌پلو می‌پزد.', en: 'My mother cooks sabzi polo every Nowruz.', hl: ['cooks'], size: 32 },
            { fa: 'او نمک زیاد نمی‌ریزد.', en: "She doesn't add much salt.", hl: ["doesn't"], size: 32 },
          ],
        })
      : null;

  const overlays = [
    card ? scrim(0.34 * clamp(norm(lt, T.card - 0.6, T.card + 0.4)) * (1 - clamp(norm(lt, T.drill - 2, T.drill - 1.2)))) : null,
    card,
    bubble,
    chip,
    fix,
    line(lt, { text: 'مامان، امروز در کلاس باید درباره‌ی نوروز انگلیسی حرف بزنیم.', name: 'سارا', from: 3.2, to: 10.6, y: 900, w: 1240 }),
    line(lt, { text: 'خوب است! یک جمله بگو.', name: 'مادر', from: 10.8, to: 13.4, x: 420, y: 900, w: 760 }),
    line(lt, { text: 'My mother cook sabzi polo. … درست بود؟', name: 'سارا', from: 21.6, to: 24.4, y: 900, w: 1240 }),
    line(lt, { text: 'تقریباً! «cook» برای من است، برای مادرت «cooks» است.', name: 'مادر', from: 24.8, to: 30.6, y: 900, w: 1240, size: 36 }),
    lt > T.card + 1.2
      ? caption({
          x: 150,
          y: 880,
          w: 900,
          size: 34,
          opacity: clamp(norm(lt, T.card + 1.2, T.card + 1.8)) * (1 - clamp(norm(lt, T.drill - 2, T.drill - 1.4))),
          name: 'آموزگار',
          children: 'وقتی دربارهٔ «او» حرف می‌زنیم، فعل s می‌گیرد.',
        })
      : null,
    line(lt, { text: 'My mother cooks sabzi polo every Nowruz.', name: 'سارا', from: 56.4, to: 64.0, y: 900, w: 1240 }),
    lt > T.negative && lt < T.negative + 8.4
      ? bubbleEn({
          x: 1010,
          y: 560,
          w: 640,
          text: "She doesn't add much salt.",
          hl: ["doesn't"],
          state: 'plain',
          t: clamp((lt - T.negative) / 0.5),
          tail: 'left',
        })
      : null,
    line(lt, { text: 'و برای «نه» گفتن: she does not → she doesn’t.', name: 'آموزگار', from: T.negative + 0.6, to: T.negative + 7.2, y: 900, w: 1240, size: 36 }),
    line(lt, { text: 'حالا برو، دیرت نشود!', name: 'مادر', from: 88.2, to: 92.4, x: 420, y: 900, w: 760 }),
    lt > 92.6 ? g({ opacity: clamp(norm(lt, 92.6, 93.4)) }, caption({ x: 460, y: 880, w: 1000, size: 34, name: 'سارا', children: 'دارم می‌روم! امروز روز خوبی است.' })) : null,
    grade({ warm: 0.14, vig: 0.32 }),
  ];

  return g({}, kitchen({ t: lt, actors: behind, front, depth: 720 }), overlays);
}
