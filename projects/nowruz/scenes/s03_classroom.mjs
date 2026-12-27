/**
 * S03 — «کلاس درس» — do/does and rising intonation.
 *
 * The teacher walks in from the door to the board and writes; Alex puts his hand
 * up, holds it while he speaks, and drops it when the class laughs. The mistake
 * is a spoken question, and the correction is the same question said again —
 * with the pitch arrow growing under it as he says it.
 */

import { g, rect, path } from '#studio/svg.mjs';
import { classroom } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease } from '#studio/time.mjs';
import { bubbleEn, intonationCard, grammarCard, wordChip, caption, enText, faText, BRAND } from '#studio/teach.mjs';
import { performance, line, grade, scrim } from './cast.mjs';

export const meta = { id: 'S03', title: 'کلاس درس', duration: 104 };

const T = {
  askSara: 8,
  alexWrong: 22,
  alexWrongChip: 24.4,
  teacherFix: 31,
  doDoesCard: 34,
  alexRight: 46,
  doesShe: 58,
  drill: 70,
  summary: 88,
};

/** Chalk on the board, drawn on as the teacher's hand moves. */
function boardChalk(t) {
  const p = (a, b) => clamp(norm(t, a, b));
  return g(
    {},
    enText({ x: 1120, y: 300, children: 'Do you like …?', size: 44, weight: 700, fill: '#ECF4EA', opacity: p(2, 4.2) }),
    p(10, 12) > 0
      ? path(`M 1120 330 Q 1220 ${330 - 10 * p(10, 12)} ${1120 + 210 * p(10, 12)} ${330 - 26 * p(10, 12)}`, {
          fill: 'none',
          stroke: '#FFD24A',
          strokeWidth: 5,
          strokeLinecap: 'round',
          opacity: p(10, 12),
        })
      : null,
  );
}

const teacher = performance({
  style: 'teacher',
  x: 330,
  y: 1010,
  seed: 2.1,
  walk: [
    { at: -0.4, dur: 2.6, fromX: 1700, toX: 420 },
    { at: 6.0, dur: 1.8, fromX: 420, toX: 330 },
  ],
  lines: [
    { at: 3.0, to: 9.6, text: 'امروز دربارهٔ نوروز انگلیسی حرف می‌زنیم.' },
    { at: 8.0, to: 13.6, text: 'Do you like haft-sin, Sara?' },
    { at: 22.8, to: 25.4, text: 'البته، بپرس.' },
    { at: 31.4, to: 38.4, text: 'دقت کنید؛ you با do می‌آید، نه با does.' },
    { at: 58.4, to: 66.0, text: 'و دربارهٔ سارا؟ Does she like it؟ بله، she does.' },
    { at: 70.5, to: 74.5, text: 'Do you like Nowruz?' },
    { at: 75.5, to: 79.5, text: 'Does Sara like fish?' },
    { at: 80.5, to: 84.5, text: 'Do they help their mother?' },
    { at: 88.0, to: 95.0, text: 'در پرسش بله/خیر، صدا در پایان بالا می‌رود.' },
  ],
  gestures: [
    { at: 2.4, dur: 4.2, type: 'point' },
    { at: 8.0, dur: 3.4, type: 'present' },
    { at: 23.0, dur: 2.4, type: 'nod' },
    { at: 31.2, dur: 6.0, type: 'point' },
    { at: 47.0, dur: 3.0, type: 'present' },
    { at: 58.4, dur: 5.0, type: 'point' },
    { at: 88.0, dur: 6.0, type: 'present' },
  ],
  looks: [
    { at: 0.4, to: [0.9, 0], hold: 5 },
    { at: 7.0, to: [0.8, 0], hold: 8 },
    { at: 31.0, to: [0.7, 0], hold: 10 },
    { at: 58.0, to: [0.8, 0], hold: 14 },
    { at: 88.0, to: [0.5, 0], hold: 12 },
  ],
  moods: [
    { at: 0, type: 'happy' },
    { at: 23.5, type: 'surprised' },
    { at: 33.0, type: 'happy' },
  ],
});

const sara = performance({
  style: 'sara',
  x: 620,
  y: 1032,
  seed: 0.8,
  lines: [
    { at: 14.2, to: 18.0, text: 'بله، خیلی!' },
    { at: 60.0, to: 63.0, text: 'بله، خیلی دوست دارم.' },
  ],
  gestures: [
    { at: 14.0, dur: 3.2, type: 'nod' },
    { at: 48.0, dur: 2.0, type: 'clap' },
    { at: 60.0, dur: 3.0, type: 'present' },
  ],
  looks: [
    { at: 0.6, to: [-0.8, 0], hold: 20 },
    { at: 22.0, to: [0.7, 0], hold: 8 },
    { at: 46.0, to: [0.6, 0], hold: 12 },
  ],
  moods: [
    { at: 0, type: 'neutral' },
    { at: 14.0, type: 'happy' },
    { at: 46.0, type: 'happy' },
  ],
});

const alex = performance({
  style: 'alex',
  x: 900,
  y: 1062,
  seed: 1.6,
  lines: [
    { at: 18.8, to: 22.6, text: 'خانم، من می‌توانم بپرسم؟' },
    { at: 22.4, to: 26.0, text: 'Does you like haft-sin?' },
    { at: 46.6, to: 50.6, text: 'Do you like haft-sin?' },
    { at: 82.0, to: 84.6, text: 'Yes, he does.' },
  ],
  gestures: [
    { at: 18.4, dur: 5.4, type: 'raise' }, // hand up while he asks
    { at: 26.4, dur: 3.0, type: 'lower' }, // down after the mistake
    { at: 45.8, dur: 6.0, type: 'raise' }, // up again for the second try
    { at: 52.4, dur: 2.6, type: 'lower' },
    { at: 78.0, dur: 2.0, type: 'shrug' },
  ],
  looks: [
    { at: 0.8, to: [-0.9, 0], hold: 20 },
    { at: 18.2, to: [-0.8, -0.1], hold: 6 },
    { at: 45.8, to: [-0.8, 0], hold: 8 },
  ],
  moods: [
    { at: 0, type: 'neutral' },
    { at: 22.0, type: 'neutral' },
    { at: 31.0, type: 'neutral' },
    { at: 46.0, type: 'happy' },
  ],
});

export default function s03(t, offset = 0) {
  const lt = t;

  const actors = g({}, teacher.draw(lt), sara.draw(lt), alex.draw(lt));

  const bubble =
    lt > T.alexWrong - 0.3 && lt < T.doesShe - 2
      ? bubbleEn({
          x: 610,
          y: 120,
          w: 700,
          text: lt >= T.teacherFix + 2 ? 'Do you like haft-sin?' : 'Does you like haft-sin?',
          hl: lt >= T.teacherFix + 2 ? ['Do'] : ['Does'],
          state: lt >= T.teacherFix + 2 ? 'good' : 'bad',
          t: clamp((lt - T.alexWrong + 0.3) / 0.5),
          tail: 'right',
          sub: 'تو هفت‌سین دوست داری؟',
        })
      : null;

  const chip =
    lt > T.alexWrongChip && lt < T.teacherFix
      ? wordChip({ x: 1360, y: 170, word: 'Does you', state: 'bad', t: clamp((lt - T.alexWrongChip) / 0.4), rotate: 5 })
      : null;

  const cReveal = clamp(norm(lt, T.doDoesCard, T.doDoesCard + 0.9)) * (1 - clamp(norm(lt, 44.6, 45.4)));
  const doCard =
    cReveal > 0.002
      ? grammarCard({
          x: 1080,
          y: 170,
          w: 760,
          title: 'do یا does؟',
          tag: 'درس ۳',
          reveal: cReveal,
          rows: [
            { fa: 'I / you / we / they → do', en: 'Do you like haft-sin?', hl: ['Do'], size: 32 },
            { fa: 'he / she / it → does', en: 'Does she like it?', hl: ['Does'], size: 32 },
            { fa: 'پاسخ کوتاه', size: 28, color: BRAND.inkSoft },
            { en: 'Yes, I do.  /  Yes, she does.', size: 30 },
          ],
        })
      : null;

  const into =
    lt > T.alexRight && lt < T.alexRight + 12
      ? intonationCard({ x: 1080, y: 560, w: 760, sentence: 'Do you like haft-sin?', hl: ['Do'], rise: true, t: clamp((lt - T.alexRight - 0.4) / 1.8) })
      : null;

  const drillIdx = Math.floor((lt - T.drill) / 5);
  const drillLine = lt >= T.drill && lt < T.summary ? ['Do you like Nowruz?', 'Does Sara like fish?', 'Do they help their mother?'][clamp(drillIdx, 0, 2)] : null;

  const overlays = [
    boardChalk(lt),
    doCard ? scrim(0.34 * clamp(norm(lt, T.doDoesCard - 0.6, T.doDoesCard + 0.4)) * (1 - clamp(norm(lt, 44.6, 45.4)))) : null,
    doCard,
    bubble,
    chip,
    into,
    line(lt, { text: 'امروز دربارهٔ نوروز انگلیسی حرف می‌زنیم.', name: 'آموزگار', from: 3, to: 9.6, y: 900, w: 1180 }),
    line(lt, { text: 'Do you like haft-sin, Sara?', name: 'آموزگار', from: T.askSara, to: T.askSara + 5.6, y: 900, w: 1180 }),
    line(lt, { text: 'بله، خیلی!', name: 'سارا', from: 14.2, to: 18.0, y: 900, w: 1180 }),
    line(lt, { text: 'خانم، من می‌توانم بپرسم؟', name: 'الکس', from: 18.8, to: 22.6, y: 900, w: 1180 }),
    line(lt, { text: 'البته، بپرس.', name: 'آموزگار', from: 22.8, to: 25.4, y: 900, w: 1180 }),
    line(lt, { text: 'دقت کنید؛ «you» با «do» می‌آید، نه با «does».', name: 'آموزگار', from: 31.4, to: 38.4, y: 900, w: 1240, size: 36 }),
    line(lt, { text: 'Do you like haft-sin?', name: 'الکس', from: T.alexRight + 0.6, to: T.alexRight + 4.6, y: 900, w: 1180 }),
    lt > T.doesShe
      ? caption({
          x: 150,
          y: 880,
          w: 1000,
          size: 34,
          opacity: clamp(norm(lt, T.doesShe, T.doesShe + 0.5)) * (1 - clamp(norm(lt, T.drill - 0.6, T.drill))),
          name: 'آموزگار',
          children: 'و دربارهٔ سارا؟ «Does she like it?» — بله، she does.',
        })
      : null,
    drillLine ? caption({ x: 900, y: 760, w: 900, size: 40, name: 'آموزگار', children: drillLine }) : null,
    lt >= T.summary
      ? g({ opacity: clamp(norm(lt, T.summary, T.summary + 0.6)) }, caption({ x: 150, y: 880, w: 1240, size: 36, name: 'آموزگار', children: 'در پرسش بله/خیر، صدا در پایان بالا می‌رود. ↗' }))
      : null,
    grade({ warm: 0.06, vig: 0.34 }),
  ];

  return g({}, classroom({ t: lt, actors, depth: 760 }), overlays);
}
