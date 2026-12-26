/**
 * S03 — «کلاس درس» — the second grammar turn: do / does + rising intonation.
 *
 * Alex asks a real question and gets the auxiliary wrong. The teacher does not
 * explain; she *asks it again*, correctly, and lets the class hear the difference.
 * The intonation arrow appears under the sentence the moment the pitch rises, so
 * the sound and the picture teach the same thing.
 */

import { g, rect, path } from '#studio/svg.mjs';
import { classroom } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease } from '#studio/time.mjs';
import { bubbleEn, intonationCard, grammarCard, wordChip, caption, enText, faText, BRAND } from '#studio/teach.mjs';
import { cast, talking, pointing, askHand, line, grade, scrim } from './cast.mjs';

export const meta = { id: 'S03', title: 'کلاس درس', duration: 104 };

/** Chalk lines on the board, drawn on the way a hand would. */
function boardChalk(t) {
  const p = (a, b) => clamp(norm(t, a, b));
  const q1 = p(2, 4.2);
  return g(
    {},
    enText({ x: 1120, y: 300, children: 'Do you like …?', size: 44, weight: 700, fill: '#ECF4EA', opacity: q1 }),
    // the rising arrow, drawn under the question as the teacher says it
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

export default function s03(t, offset = 0) {
  const lt = t;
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
    bell: 98,
  };

  const teacherPose = lt < T.teacherFix ? pointing(lt, 1) : pointing(lt, 0.6);
  const alexPose = lt > T.alexWrong && lt < T.alexRight ? askHand(lt) : lt > T.alexRight ? talking(lt, 0.6) : { armL: { a1: -20, a2: -12 }, armR: { a1: 20, a2: 12 } };
  const saraPose = lt > T.doesShe ? { armL: { a1: -20, a2: -10 }, armR: { a1: 22, a2: 14 }, headTilt: 5 } : talking(lt, 0.9);

  const actors = g(
    {},
    cast('teacher', { x: 250, y: 1010, pose: teacherPose, expression: lt > T.alexWrong && lt < T.teacherFix + 6 ? 'surprised' : 'happy', t: lt, mouth: lt < 20 || (lt > 30 && lt < 40) ? 'oh' : 'rest', look: [0.5, 0] }),
    cast('sara', { x: 660, y: 1000, pose: saraPose, expression: lt > 40 ? 'happy' : 'neutral', t: lt, look: [-0.6, 0] }),
    cast('alex', { x: 980, y: 1010, pose: alexPose, expression: lt > T.teacherFix && lt < T.alexRight ? 'neutral' : lt > T.alexRight ? 'happy' : 'neutral', t: lt, look: [-0.5, 0] }),
  );

  // ---- the wrong question, then the right one, in the same bubble slot ------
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

  // ---- the do/does card -----------------------------------------------------
  const cReveal = clamp(norm(lt, T.doDoesCard, T.doDoesCard + 0.9)) * (1 - clamp(norm(lt, T.drill - 1, T.drill)));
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

  // ---- intonation: the arrow under the sentence Alex now gets right ---------
  const into =
    lt > T.alexRight && lt < T.alexRight + 12
      ? intonationCard({
          x: 1080,
          y: 560,
          w: 760,
          sentence: 'Do you like haft-sin?',
          hl: ['Do'],
          rise: true,
          t: clamp((lt - T.alexRight - 0.4) / 1.8),
        })
      : null;

  // ---- rapid drill: three questions, three short answers --------------------
  const drillIdx = Math.floor((lt - T.drill) / 5);
  const drillLine = lt >= T.drill && lt < T.summary ? ['Do you like Nowruz?', 'Does Sara like fish?', 'Do they help their mother?'][clamp(drillIdx, 0, 2)] : null;

  const overlays = [
    boardChalk(lt),
    doCard ? scrim(0.34 * clamp(norm(lt, T.doDoesCard - 0.6, T.doDoesCard + 0.4)) * (1 - clamp(norm(lt, T.drill - 1.4, T.drill - 0.6)))) : null,
    doCard,
    bubble,
    chip,
    into,
    line(lt, { text: 'امروز دربارهٔ نوروز انگلیسی حرف می‌زنیم.', name: 'آموزگار', from: 3, to: 9.6, y: 900, w: 1180 }),
    line(lt, { text: 'Do you like haft-sin, Sara?', name: 'آموزگار', from: T.askSara, to: T.askSara + 5.6, y: 900, w: 1180 }),
    line(lt, { text: 'بله، خیلی!', name: 'سارا', from: 14.2, to: 18.0, y: 900, w: 1180 }),
    line(lt, { text: 'خانم، من می‌توانم بپرسم؟', name: 'الکس', from: 18.8, to: 22.6, y: 900, w: 1180 }),
    line(lt, { text: 'البته، بپرس.', name: 'آموزگار', from: 22.8, to: 25.4, y: 900, w: 1180 }),
    line(lt, { text: 'آموزگار: دقت کنید؛ «you» با «do» می‌آید، نه با «does».', name: 'آموزگار', from: 31.4, to: 38.4, y: 900, w: 1240, size: 36 }),
    line(lt, { text: 'Do you like haft-sin?', name: 'الکس', from: T.alexRight + 0.6, to: T.alexRight + 4.6, y: 900, w: 1180 }),
    lt > T.doesShe
      ? caption({ x: 150, y: 880, w: 1000, size: 34, opacity: clamp(norm(lt, T.doesShe, T.doesShe + 0.5)) * (1 - clamp(norm(lt, T.drill - 0.6, T.drill))), name: 'آموزگار', children: 'و دربارهٔ سارا؟ «Does she like it?» — بله، she does.' })
      : null,
    drillLine
      ? caption({ x: 900, y: 760, w: 900, size: 40, name: 'آموزگار', children: drillLine })
      : null,
    lt >= T.summary
      ? g({ opacity: clamp(norm(lt, T.summary, T.summary + 0.6)) },
          caption({ x: 150, y: 880, w: 1240, size: 36, name: 'آموزگار', children: 'در پرسش بله/خیر، صدا در پایان بالا می‌رود. ↗' }))
      : null,
    grade({ warm: 0.06, vig: 0.34 }),
  ];

  return g({}, classroom({ t: lt, actors, depth: 760 }), overlays);
}
