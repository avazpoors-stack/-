/**
 * S04 — «روی تخته» — the Visual Teaching Engine at full size.
 *
 * Three cards, one idea each, built from sentences the class has already heard.
 * The teacher is not a talking statue: she walks the board, points at the card
 * that is up, steps back when the read-back hold starts, and turns to the class
 * on the last line.
 */

import { g, rect, path, circle, ellipse } from '#studio/svg.mjs';
import { classroom } from '#studio/sets.mjs';
import { clamp, lerp, norm, ease } from '#studio/time.mjs';
import { grammarCard, intonationCard, faText, enText, tick, BRAND } from '#studio/teach.mjs';
import { performance, line, grade, scrim } from './cast.mjs';

export const meta = { id: 'S04', title: 'روی تخته', duration: 84 };

const CARDS = [
  {
    at: 2.5,
    out: 22,
    title: 'حال ساده: چه وقت؟',
    tag: 'کارت ۱',
    rows: [
      { fa: 'کارهای همیشگی و هر روزه' },
      { fa: 'هر نوروز ما سفره می‌چینیم.', en: 'Every Nowruz we set the table.', hl: ['set'], size: 32 },
      { fa: 'سارا با مادرش آشپزی می‌کند.', en: 'Sara cooks with her mother.', hl: ['cooks'], size: 32 },
    ],
  },
  {
    at: 22.5,
    out: 44,
    title: 'منفی با don’t / doesn’t',
    tag: 'کارت ۲',
    rows: [
      { fa: 'I / you / we / they → don’t', size: 30 },
      { en: "We don't eat before the candles.", hl: ["don't"], size: 30 },
      { fa: 'he / she / it → doesn’t', size: 30 },
      { en: "She doesn't like fish.", hl: ["doesn't"], size: 30 },
    ],
  },
  {
    at: 44.5,
    out: 66,
    title: 'صفت‌های ملکی',
    tag: 'کارت ۳',
    rows: [
      { fa: 'my · your · his · her · our · their', size: 30 },
      { fa: 'این سبزهٔ من است.', en: 'This is my sabzeh.', hl: ['my'], size: 30 },
      { fa: 'آن آینهٔ او (سارا) است.', en: 'That is her mirror.', hl: ['her'], size: 30 },
      { fa: 'هفت‌سین ما روی میز است.', en: 'Our haft-sin is on the table.', hl: ['Our'], size: 30 },
    ],
  },
];

const teacher = performance({
  style: 'teacher',
  x: 250,
  y: 1030,
  seed: 1.1,
  walk: [
    { at: 0, dur: 2.0, fromX: -180, toX: 280 },
    { at: 21.0, dur: 1.6, fromX: 280, toX: 210 },
    { at: 43.0, dur: 1.6, fromX: 210, toX: 300 },
    { at: 74.0, dur: 1.4, fromX: 300, toX: 250 },
  ],
  lines: [
    { at: 0.6, to: 8.4, text: 'سه چیز را با هم ببینیم؛ هر سه از همین داستان آمده‌اند.' },
    { at: 9.0, to: 18.0, text: 'حال ساده برای کاری است که هر روز یا هر سال تکرار می‌شود.' },
    { at: 24.0, to: 33.0, text: 'برای نه گفتن، don’t یا doesn’t پیش از فعل می‌آید.' },
    { at: 33.4, to: 43.4, text: 'doesn’t برای he و she و it است؛ s از فعل به does می‌رود.' },
    { at: 46.0, to: 55.4, text: 'صفت ملکی می‌گوید چیز مالِ کیست: my، your، her، our.' },
    { at: 63.0, to: 69.0, text: 'حالا یک نفس بکشید و همان جمله‌ها را یک بار بخوانید.' },
    { at: 69.6, to: 75.0, text: 'و در پرسش بله/خیر، صدا بالا می‌رود.' },
    { at: 76.0, to: 82.6, text: 'حالا برویم سر سفره؛ زنگ خورد.' },
  ],
  gestures: [
    { at: 2.6, dur: 4.0, type: 'point' },
    { at: 9.2, dur: 6.0, type: 'present' },
    { at: 23.0, dur: 5.0, type: 'point' },
    { at: 41.0, dur: 2.4, type: 'nod' },
    { at: 45.0, dur: 6.0, type: 'point' },
    { at: 62.0, dur: 3.4, type: 'present' },
    { at: 69.0, dur: 4.0, type: 'point' },
    { at: 77.0, dur: 2.6, type: 'nod' },
  ],
  looks: [
    { at: 0.4, to: [0.9, 0], hold: 4 },
    { at: 6.0, to: [0.9, -0.2], hold: 12 },
    { at: 23.0, to: [0.9, -0.1], hold: 16 },
    { at: 62.0, to: [0.4, 0], hold: 10 },
    { at: 77.0, to: [0.6, 0], hold: 8 },
  ],
  moods: [
    { at: 0, type: 'happy' },
    { at: 40.0, type: 'happy' },
  ],
});

/** Silent reading beat: a ring that closes while the card stays up. */
function holdRing({ x, y, t, dur = 3 }) {
  const p = clamp(t / dur);
  if (p <= 0) return null;
  const r = 26;
  const c = 2 * Math.PI * r;
  return g(
    {},
    circle({ cx: x, cy: y, r, fill: 'rgba(10,13,18,0.6)' }),
    circle({ cx: x, cy: y, r, fill: 'none', stroke: 'rgba(255,255,255,0.18)', strokeWidth: 5 }),
    circle({ cx: x, cy: y, r, fill: 'none', stroke: BRAND.gold, strokeWidth: 5, strokeLinecap: 'round', strokeDasharray: `${c}`, strokeDashoffset: c * p, transform: `rotate(-90 ${x} ${y})` }),
    faText({ x, y: y + 9, children: 'بخوان', size: 17, weight: 700, fill: '#F4F1EA' }),
  );
}

export default function s04(t, offset = 0) {
  const lt = t;
  const T = { hold1: 18, hold2: 40, hold3: 62, close: 74 };

  const actors = teacher.draw(lt);

  const cards = CARDS.map((c) => {
    const rev = clamp(norm(lt, c.at, c.at + 0.9)) * (1 - clamp(norm(lt, c.out - 0.6, c.out)));
    if (rev <= 0.002) return null;
    return grammarCard({ x: 470, y: 150, w: 900, title: c.title, tag: c.tag, reveal: rev, rows: c.rows });
  });

  const holds = [
    lt > T.hold1 && lt < T.hold1 + 3.4 ? holdRing({ x: 1620, y: 700, t: lt - T.hold1, dur: 3.2 }) : null,
    lt > T.hold2 && lt < T.hold2 + 3.4 ? holdRing({ x: 1620, y: 700, t: lt - T.hold2, dur: 3.2 }) : null,
    lt > T.hold3 && lt < T.hold3 + 3.4 ? holdRing({ x: 1620, y: 700, t: lt - T.hold3, dur: 3.2 }) : null,
  ];

  const into = lt > 66.5 ? intonationCard({ x: 1180, y: 700, w: 700, sentence: 'Do you like Nowruz?', hl: ['Do'], rise: true, t: clamp((lt - 67.2) / 1.6) }) : null;

  const overlays = [
    cards.some(Boolean) ? scrim(0.42) : null,
    ...cards,
    ...holds,
    into,
    line(lt, { text: 'سه چیز را با هم ببینیم؛ هر سه از همین داستان آمده‌اند.', name: 'آموزگار', from: 0.6, to: 8.4, y: 930, w: 1240, size: 36 }),
    line(lt, { text: 'حال ساده برای کاری است که هر روز یا هر سال تکرار می‌شود.', name: 'آموزگار', from: 9.0, to: 18.0, y: 930, w: 1240, size: 36 }),
    line(lt, { text: 'برای «نه» گفتن، don’t یا doesn’t پیش از فعل می‌آید.', name: 'آموزگار', from: 24.0, to: 33.0, y: 930, w: 1240, size: 36 }),
    line(lt, { text: 'doesn’t برای he و she و it است؛ s از فعل به does می‌رود.', name: 'آموزگار', from: 33.4, to: 43.4, y: 930, w: 1240, size: 34 }),
    line(lt, { text: 'صفت ملکی می‌گوید چیز مالِ کیست: my، your، her، our …', name: 'آموزگار', from: 46.0, to: 55.4, y: 930, w: 1240, size: 34 }),
    line(lt, { text: 'حالا یک نفس بکشید و همان جمله‌ها را یک بار بخوانید.', name: 'آموزگار', from: 63.0, to: 69.0, y: 930, w: 1240, size: 34 }),
    line(lt, { text: 'و در پرسش بله/خیر، صدا بالا می‌رود.', name: 'آموزگار', from: 69.6, to: 75.0, y: 930, w: 1240, size: 34 }),
    lt > T.close ? g({ opacity: clamp(norm(lt, T.close, T.close + 0.6)) }, line(lt, { text: 'حالا برویم سر سفره؛ زنگ خورد.', name: 'آموزگار', from: 75.2, to: 82.6, y: 930, w: 1240, size: 36 })) : null,
    grade({ warm: 0.05, vig: 0.4 }),
  ];

  return g({}, classroom({ t: lt, actors, depth: 760 }), overlays);
}
