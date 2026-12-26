/**
 * S02 — «آشپزخانه» — the first grammar turn.
 *
 * Sara practises the English sentence her class will need today, and gets it
 * wrong in the most natural way a Persian speaker can: she drops the third
 * person -s. Her mother hears it, not a textbook — and the fix happens between
 * two people holding a pot and a bowl. Then the teacher's voice names the rule.
 *
 * The teaching object is the *bubble*: same bubble, same place, red → green.
 * Cutting to a card for the correction would break the scene, so the card only
 * arrives once the correction is already understood.
 */

import { g, rect, ellipse, path, xform, circle } from '#studio/svg.mjs';
import { kitchen } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease, breathe } from '#studio/time.mjs';
import { grammarCard, bubbleEn, wordChip, caption, BRAND } from '#studio/teach.mjs';
import { cast, talking, line, grade, scrim } from './cast.mjs';

export const meta = { id: 'S02', title: 'آشپزخانه', duration: 96 };

const POSE_STIR = (t) => ({
  armL: { a1: -16 + Math.sin(t * 2.4) * 6, a2: -10 + Math.cos(t * 2.4) * 4 },
  armR: { a1: 22 + Math.cos(t * 2.4) * 5, a2: 14 + Math.sin(t * 2.4) * 4 },
  headTilt: Math.sin(t * 0.9) * 2,
});

export default function s02(t, offset = 0) {
  const lt = t;

  // ---- beats (local seconds) ------------------------------------------------
  const T = {
    saraIn: 2,
    wrong: 12, // the mistake is spoken
    wrongChip: 14.2,
    motherTurn: 21, // «cook… cook-s»
    fixChip: 24.5,
    card: 30, // teacher's voice names the rule
    drill: 56, // Sara says it right
    negative: 68, // «She doesn't add much salt.»
    out: 86,
  };

  const saraPose = lt < T.wrong ? talking(lt, 0.4) : lt < T.drill ? { armL: { a1: -14, a2: -8 }, armR: { a1: 20, a2: 14 }, headTilt: -3 } : talking(lt, 1.1);
  const momPose = lt < T.motherTurn ? POSE_STIR(lt) : { armL: { a1: -18, a2: -10 }, armR: { a1: 24, a2: 16 }, headTilt: 4 };

  const actors = g(
    {},
    cast('mother', { x: 900, y: 1000, pose: momPose, expression: lt > T.motherTurn ? 'happy' : 'neutral', t: lt, mouth: lt > 20 && lt < 26 ? 'oh' : 'rest' }),
    cast('sara', {
      x: 380,
      y: 1010,
      pose: saraPose,
      expression: lt > T.wrong && lt < T.fixChip ? 'surprised' : lt > T.drill ? 'happy' : 'neutral',
      t: lt,
      mouth: lt > T.wrong && lt < T.wrong + 3.4 ? 'aa' : lt > T.drill && lt < T.drill + 3 ? 'ee' : 'rest',
      look: [lt > T.motherTurn ? 0.8 : 0, 0],
    }),
  );

  // ---- the bubble: wrong → corrected, in place ------------------------------
  // the card takes the bubble's place — the same idea, now named
  const bubbleVisible = lt > T.wrong - 0.4 && lt < T.card - 0.3;
  const corrected = lt >= T.fixChip;
  const bubble = bubbleVisible
    ? bubbleEn({
        x: 250,
        y: 250,
        w: 700,
        text: corrected ? 'My mother cooks sabzi polo.' : 'My mother cook sabzi polo.',
        hl: corrected ? ['cooks'] : ['cook'],
        state: corrected ? 'good' : 'bad',
        t: clamp((lt - (T.wrong - 0.4)) / 0.5),
        sub: corrected ? 'مادرم سبزی‌پلو می‌پزد.' : 'مادرم سبزی‌پلو می‌پزد.',
      })
    : null;

  // the wrong word tears out of the bubble and floats: the mistake becomes a prop
  const chip = lt > T.wrongChip && lt < T.fixChip
    ? wordChip({ x: 560, y: 200, word: 'cook', state: 'bad', t: clamp((lt - T.wrongChip) / 0.4), rotate: -6 })
    : null;
  const fix = lt >= T.fixChip && lt < T.fixChip + 4.2
    ? wordChip({ x: 560, y: 200, word: 'cooks', state: 'good', t: clamp((lt - T.fixChip) / 0.45), rotate: 3 })
    : null;

  // ---- the rule, arriving only after the correction -------------------------
  const cardReveal = clamp(norm(lt, T.card, T.card + 0.9));
  const card = cardReveal > 0.001 && lt < T.drill - 2
    ? grammarCard({
        x: 980,
        y: 190,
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
    line(lt, { text: 'My mother cook sabzi polo. … درست بود؟', name: 'سارا', from: 21.6, to: 29.4, y: 900, w: 1240 }),
    line(lt, { text: 'تقریباً! «cook» برای من است، برای مادرت «cooks» است.', name: 'مادر', from: 24.8, to: 30.6, y: 900, w: 1240, size: 36 }),
    lt > T.card
      ? caption({ x: 150, y: 880, w: 900, size: 34, opacity: clamp(norm(lt, T.card, T.card + 0.6)) * (1 - clamp(norm(lt, T.drill - 2, T.drill - 1.4))), name: 'آموزگار', children: 'وقتی دربارهٔ «او» حرف می‌زنیم، فعل s می‌گیرد.' })
      : null,
    line(lt, { text: 'My mother cooks sabzi polo every Nowruz.', name: 'سارا', from: 56.4, to: 64.0, y: 900, w: 1240 }),
    lt > T.negative && lt < T.negative + 8.4
      ? bubbleEn({
          x: 1120,
          y: 300,
          w: 660,
          text: "She doesn't add much salt.",
          hl: ["doesn't"],
          state: 'plain',
          t: clamp((lt - T.negative) / 0.5),
          tail: 'right',
        })
      : null,
    line(lt, { text: 'و برای «نه» گفتن: she does not → she doesn’t.', name: 'آموزگار', from: T.negative + 0.6, to: T.negative + 7.2, y: 900, w: 1240, size: 36 }),
    line(lt, { text: 'حالا برو، دیرت نشود!', name: 'مادر', from: 88.2, to: 92.4, x: 420, y: 900, w: 760 }),
    lt > 92
      ? g({ opacity: clamp(norm(lt, 92, 93)) }, caption({ x: 460, y: 880, w: 1000, size: 34, name: 'سارا', children: 'دارم می‌روم! امروز روز خوبی است.' }))
      : null,
    grade({ warm: 0.14, vig: 0.32 }),
  ];

  return g({}, kitchen({ t: lt, actors, depth: 720 }), overlays);
}
