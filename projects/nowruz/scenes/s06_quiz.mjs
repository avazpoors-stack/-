/**
 * S06 — «آزمون» — five questions, each with a real pause and a real answer.
 *
 * Timing is data, not vibes: every question uses `quizBeat()` so the pause is
 * long enough to read four options and think (2.4 s after the last option), and
 * the answer only appears after that. The counter in the corner tells the viewer
 * the pause is intentional — a pause you can see is a pause you sit through.
 */

import { g, rect, circle, path } from '#studio/svg.mjs';
import { classroom } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease } from '#studio/time.mjs';
import { quizCard, quizBeat, faText, enText, tick, BRAND } from '#studio/teach.mjs';
import { cast, pointing, line, grade } from './cast.mjs';

export const meta = { id: 'S06', title: 'آزمون', duration: 86 };

const QUESTIONS = [
  {
    q: 'جملهٔ درست را انتخاب کنید.',
    options: ['Sara go to school.', 'Sara goes to school.', 'Sara going to school.', 'Sara do go school.'],
    answer: 1,
  },
  {
    q: 'جای خالی: … you like haft-sin?',
    options: ['Do', 'Does', 'Is', 'Are'],
    answer: 0,
  },
  {
    q: 'منفی درست کدام است؟',
    options: ["My mother don't like fish.", "My mother doesn't like fish.", "My mother not likes fish.", "My mother doesn't likes fish."],
    answer: 1,
  },
  {
    q: 'صفت ملکی درست را انتخاب کنید.',
    options: ['This is I sabzeh.', 'This is me sabzeh.', 'This is my sabzeh.', 'This is mine sabzeh'],
    answer: 2,
  },
  {
    q: 'پاسخ کوتاه درست: Does Sara like Nowruz?',
    options: ['Yes, she do.', 'Yes, she does.', 'Yes, she is.', 'Yes, she like.'],
    answer: 1,
  },
];

const INTRO = 7;
const BEAT = 14.4; // 2.2 prompt + 4.0 options + 2.4 pause + 2.6 reveal + 3.2 read-back
const OUTRO = 12;

export default function s06(t, offset = 0) {
  const lt = t;
  const idx = Math.min(QUESTIONS.length - 1, Math.max(0, Math.floor((lt - INTRO) / BEAT)));
  const local = lt - INTRO - idx * BEAT;
  const q = QUESTIONS[idx];
  const showQuiz = lt >= INTRO && lt < INTRO + QUESTIONS.length * BEAT;

  const beat = quizBeat({ options: 4, prompt: 1.4, perOption: 1.0, pause: 2.6 });

  const actors = cast('teacher', {
    x: 250,
    y: 1030,
    pose: pointing(lt, 0.4),
    expression: 'happy',
    t: lt,
    mouth: showQuiz ? 'rest' : 'oh',
    look: [0.6, 0],
  });

  const card = showQuiz
    ? quizCard({
        x: 470,
        y: 150,
        w: 1180,
        index: idx + 1,
        total: QUESTIONS.length,
        question: q.q,
        options: q.options.map((en) => ({ en })),
        local,
        revealAt: beat.revealAt,
        answerAt: beat.answerAt,
        answer: q.answer,
        picked: q.answer === 1 ? 3 : 1,
      })
    : null;

  // a dimmed "read it again" pass after the reveal, so the correct line is seen twice
  const revealGlow = showQuiz ? clamp(norm(local, beat.answerAt, beat.answerAt + 0.8)) : 0;

  const overlays = [
    card,
    showQuiz
      ? g({ opacity: 1 - revealGlow * 0.6 },
          faText({ x: 1650, y: 132, children: `پرسش ${idx + 1} از ${QUESTIONS.length}`, size: 26, weight: 700, fill: 'rgba(244,241,234,0.75)' }))
      : null,

    lt < INTRO
      ? g({ opacity: clamp(norm(lt, 0.2, 1)) * (1 - clamp(norm(lt, INTRO - 0.8, INTRO))) },
          faText({ x: 1500, y: 420, children: 'پنج پرسش', size: 76, weight: 700, fill: '#F7F4EC' }),
          faText({ x: 1500, y: 500, children: 'هر پرسش یک مکث دارد؛ بعد پاسخ را می‌بینید.', size: 34, weight: 500, fill: 'rgba(244,241,234,0.8)' }))
      : null,

    line(lt, { text: 'وقت آزمون است. هر جمله را با دقت بخوانید.', name: 'آموزگار', from: 0.6, to: 6.4, y: 900, w: 1180 }),

    lt >= INTRO + QUESTIONS.length * BEAT
      ? g({ opacity: clamp(norm(lt, INTRO + QUESTIONS.length * BEAT, INTRO + QUESTIONS.length * BEAT + 0.8)) },
          rect({ x: 470, y: 170, width: 1180, height: 430, rx: 26, fill: 'rgba(10,14,20,0.9)' }),
          rect({ x: 1640, y: 196, width: 10, height: 378, rx: 5, fill: BRAND.gold }),
          faText({ x: 1600, y: 320, children: 'آفرین!', size: 96, weight: 700, fill: BRAND.gold }),
          faText({ x: 1600, y: 420, children: 'حالا می‌توانید با do و does پرسش بسازید.', size: 40, weight: 500, fill: '#F7F4EC' }),
          faText({ x: 1600, y: 500, children: 'و صفت‌های ملکی را در جمله به کار ببرید.', size: 40, weight: 500, fill: '#F7F4EC' }))
      : null,

    grade({ warm: 0.05, vig: 0.42 }),
  ];

  return g({}, classroom({ t: lt, actors, depth: 760 }), overlays);
}
