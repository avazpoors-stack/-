/**
 * demo.mjs — the reference scene for the pipeline.
 *
 * It is deliberately small but it exercises every stage the skills talk about:
 *   shot 1  title / logo motion      (easing, tracking, spring)
 *   shot 2  character performance    (rig, walk cycle, blink, wave, ground shadow)
 *   shot 3  layout + stagger         (grid, type scale, cards)
 *   shot 4  call to action           (lockup, mixed RTL/LTR type)
 *
 * Copy and palette come from the بدنه style bible:
 *   bg #121212 · accent #FF6B35 · gold #FFB800 · success #4CD964
 *
 * Render it with:
 *   node studio/cli.mjs render studio/scenes/demo.mjs --out renders/demo.mp4 --scale 0.5
 */

import { clamp, ease, lerp, norm, spring, tween } from '../lib/time.mjs';
import { actor, blinkAt, poses } from '../lib/rig.mjs';
import { camera, circle, ellipse, g, linearGradient, path, radialGradient, rect, text, vignette, vignetteDef, xform } from '../lib/svg.mjs';

const W = 1920;
const H = 1080;

export const palette = {
  bg: '#121212',
  bg2: '#1B1B1F',
  line: '#2E2E36',
  ink: '#F5F2EE',
  muted: '#A6A0A0',
  accent: '#FF6B35',
  gold: '#FFB800',
  green: '#4CD964',
};

const TYPE = { h1: 120, h2: 64, h3: 44, body: 30, cap: 26, micro: 22 };

const fa = (n) => String(n).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);

/* ------------------------------------------------------------------ pieces */

/** Brand mark: open ring + orbiting dot. `p` 0→1 draws it on. */
function logoMark({ cx, cy, r, p = 1, spin = 0, colors = palette }) {
  const circumference = 2 * Math.PI * r * 0.78;
  return g(
    {},
    circle({ cx, cy, r: r * 1.9, fill: 'url(#glow)' }),
    circle({
      cx,
      cy,
      r,
      fill: 'none',
      stroke: colors.accent,
      strokeWidth: r * 0.15,
      strokeDasharray: `${circumference * p} ${circumference}`,
      strokeLinecap: 'round',
      transform: `rotate(${-90 + spin} ${cx} ${cy})`,
    }),
    circle({
      cx: cx + Math.cos((spin * Math.PI) / 180) * r,
      cy: cy + Math.sin((spin * Math.PI) / 180) * r,
      r: r * 0.15,
      fill: colors.gold,
      opacity: p,
    }),
  );
}

/** Soft radial glow used behind key elements instead of a blur filter. */
const glowDefs = () =>
  [
    radialGradient('glow', [
      [0, palette.accent, 0.16],
      [0.5, palette.accent, 0.05],
      [1, palette.accent, 0],
    ]),
    linearGradient('cardfill', [
      [0, '#1F1F25', 1],
      [1, '#17171B', 1],
    ], { x1: 0, y1: 0, x2: 0, y2: 1 }),
    vignetteDef({ width: W, height: H, id: 'vig', inner: 0.42 }),
  ].join('');

function featureCard({ x, y, w, h, p, title, body, color, icon }) {
  const rise = tween(p, { from: 56, to: 0, start: 0, end: 1, ease: 'outCubic' });
  const scale = lerp(0.94, 1, ease.outBack(clamp(p)));
  return xform({ x: x + w / 2, y: y + h / 2 + rise, scale, opacity: clamp(p * 1.6) }, g(
    {},
    rect({ x: -w / 2, y: -h / 2, width: w, height: h, rx: 28, fill: 'url(#cardfill)', stroke: palette.line, strokeWidth: 2 }),
    rect({ x: -w / 2, y: -h / 2, width: w, height: 3, rx: 2, fill: color, opacity: 0.9 }),
    circle({ cx: 0, cy: -h / 2 + 96, r: 48, fill: color, fillOpacity: 0.16 }),
    icon
      ? xform({ x: 0, y: -h / 2 + 96 },
          path(icon, { fill: 'none', stroke: color, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        )
      : null,
    text({ x: 0, y: -h / 2 + 210, size: TYPE.h3, weight: 700, fill: palette.ink, children: title }),
    text({ x: 0, y: -h / 2 + 268, size: TYPE.body, fill: palette.muted, children: body }),
    rect({ x: -w / 2 + 40, y: h / 2 - 74, width: (w - 80) * clamp(p * 1.2), height: 4, rx: 2, fill: color, opacity: 0.5 }),
  ));
}

/* ------------------------------------------------------------------- shots */

const shots = [
  {
    id: 'S01_title',
    from: 0,
    to: 3.4,
    draw(t, ctx) {
      const p = clamp(t / 0.9);
      const ringScale = spring(t, { from: 0.72, to: 1, stiffness: 130, damping: 17 });
      const tracking = lerp(26, 0, ease.outCubic(clamp((t - 0.25) / 1.1)));
      const sub = ease.outCubic(clamp((t - 0.9) / 0.8));
      const out = 1 - ease.inCubic(clamp((t - 3.0) / 0.4));
      return g(
        { opacity: out },
        camera({ width: W, height: H, zoom: 1 + t * 0.012 }, g(
          {},
          xform({ x: W / 2, y: H / 2 - 90, scale: ringScale }, logoMark({ cx: 0, cy: 0, r: 92, p: p, spin: t * 60 })),
          text({ x: W / 2, y: H / 2 + 190, size: 150, weight: 700, fill: palette.ink, letterSpacing: tracking, children: 'بدنه' }),
          xform({ y: (1 - sub) * 22, opacity: sub }, text({ x: W / 2, y: H / 2 + 270, size: TYPE.body, fill: palette.muted, letterSpacing: 1, children: 'ساختاری که می‌سازی' })),
          xform({ opacity: clamp((t - 1.6) / 0.6) }, text({ x: W / 2, y: H - 96, size: TYPE.micro, fill: palette.line, rtl: false, letterSpacing: 6, children: 'BADANE · STUDIO REEL' })),
        )),
      );
    },
  },
  {
    id: 'S02_character',
    from: 3.4,
    to: 7.6,
    draw(t) {
      const walkIn = ease.outCubic(clamp(t / 1.5));
      const x = lerp(-260, 640, walkIn);
      const walking = t < 1.5;
      const phase = (x + 260) / 150;
      const waveT = t - 1.7;
      const base = walking ? poses.walk(phase % 1) : poses.idle(t);
      const pose = waveT > 0 ? { ...base, ...poses.wave(waveT) } : base;
      const blink = blinkAt(t, { every: 2.6, offset: 0.4 });
      const caption = ease.outCubic(clamp((t - 0.6) / 0.9));
      const shadow = walking ? 1 - Math.abs(Math.sin((phase % 1) * Math.PI)) * 0.25 : 1;
      return g(
        {},
        // floor
        rect({ x: 0, y: 880, width: W, height: H - 880, fill: '#0D0D0F' }),
        rect({ x: 0, y: 880, width: W, height: 2, fill: palette.line }),
        ellipse({ cx: x, cy: 881, rx: 170, ry: 20, fill: '#000', opacity: 0.5 * shadow }),
        camera({ width: W, height: H, zoom: 1 + t * 0.008, x: -40 * walkIn },
          actor({
            x,
            y: 877,
            height: 700,
            pose,
            expression: waveT > 0.2 ? 'happy' : 'neutral',
            blink,
            viseme: waveT > 0 ? (Math.sin(waveT * 6) > 0.6 ? 'A' : 'rest') : 'rest',
            facing: 1,
            colors: { shirt: palette.accent, shirtDark: '#C74E20', pants: '#242430', hair: '#221E1C', skin: '#F0C39C' },
          }),
        ),
        xform({ x: 1545, opacity: caption, y: (1 - caption) * 26 },
          text({ x: 0, y: 430, size: TYPE.cap, fill: palette.gold, letterSpacing: 2, children: 'فصل یک' }),
          text({ x: 0, y: 530, size: TYPE.h2, weight: 700, fill: palette.ink, children: 'یک بدنه،' }),
          text({ x: 0, y: 618, size: TYPE.h2, weight: 700, fill: palette.ink, children: 'هزار قصه.' }),
        ),
      );
    },
  },
  {
    id: 'S03_features',
    from: 7.6,
    to: 11.4,
    draw(t) {
      const head = ease.outCubic(clamp(t / 0.7));
      const cards = [
        { title: 'خانه', body: 'تمرین امروز، یک لمس', color: palette.accent, icon: 'M-17 0 L0 -17 L17 0 M-10 0 L-10 17 L10 17 L10 0' },
        { title: 'باشگاه', body: 'هفتهٔ ساختاریافته', color: palette.gold, icon: 'M-17 -6 L-9 -6 L-9 -13 L9 -13 L9 -6 L17 -6 M-13 -6 L-13 17 M13 -6 L13 17' },
        { title: 'رشد', body: 'رکوردها، بی‌سر‌و‌صدا', color: palette.green, icon: 'M-17 17 L-6 4 L3 10 L17 -10 M17 -10 L6 -10 M17 -10 L17 1' },
      ];
      const cardW = 400;
      const gap = 56;
      const totalW = cards.length * cardW + (cards.length - 1) * gap;
      const x0 = (W - totalW) / 2;
      return g(
        {},
        xform({ opacity: head, y: (1 - head) * 30 },
          text({ x: W / 2, y: 210, size: TYPE.cap, fill: palette.gold, letterSpacing: 3, children: 'سه چیز، هر روز' }),
          text({ x: W / 2, y: 320, size: TYPE.h2 + 8, weight: 700, fill: palette.ink, children: 'بدنه چطور کار می‌کند' }),
        ),
        cards.map((c, i) => {
          const p = clamp((t - 0.35 - i * 0.16) / 0.7);
          return featureCard({ ...c, x: x0 + i * (cardW + gap), y: 470, w: cardW, h: 420, p });
        }),
        vignette({ width: W, height: H, strength: 0.5 }),
      );
    },
  },
  {
    id: 'S04_cta',
    from: 11.4,
    to: 14.4,
    draw(t) {
      const inP = ease.outCubic(clamp(t / 0.8));
      const pill = spring(t - 0.25, { from: 0.9, to: 1, stiffness: 150, damping: 18 });
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
      return g(
        {},
        camera({ width: W, height: H, zoom: 1 + 0.02 * inP },
          g(
            {},
            circle({ cx: 1520, cy: 520, r: 520, fill: 'url(#glow)', opacity: 0.9 }),
            ellipse({ cx: 1520, cy: 972, rx: 165, ry: 20, fill: '#000', opacity: 0.5 }),
            rect({ x: 0, y: 970, width: W, height: 2, fill: palette.line }),
            actor({
              x: 1520,
              y: 968,
              height: 660,
              pose: poses.point(t, { amount: clamp((t - 0.3) / 0.6) }),
              expression: 'happy',
              blink: blinkAt(t, { every: 2.2, offset: 0.2 }),
              viseme: t > 1.1 && t < 2.4 ? (Math.sin(t * 7) > 0 ? 'A' : 'E') : 'rest',
              facing: -1,
              colors: { shirt: palette.accent, shirtDark: '#C74E20', pants: '#242430' },
            }),
            xform({ x: 1010, y: 430, opacity: inP, scale: lerp(0.96, 1, inP) },
              text({ x: 0, y: 0, size: TYPE.h2, weight: 700, fill: palette.ink, anchor: 'end', children: 'همین امروز' }),
              text({ x: 0, y: 92, size: TYPE.h2, weight: 700, fill: palette.gold, anchor: 'end', children: 'شروع کن' }),
            ),
            xform({ x: 1010, y: 600, scale: pill, opacity: clamp(t * 2) },
              rect({ x: -250, y: 0, width: 500, height: 108, rx: 54, fill: palette.accent }),
              rect({ x: -250, y: 0, width: 500, height: 108, rx: 54, fill: 'none', stroke: palette.gold, strokeWidth: 3, opacity: 0.25 + pulse * 0.35 }),
              text({ x: 0, y: 70, size: 40, weight: 700, fill: '#1A0E08', children: 'دریافت اپلیکیشن' }),
            ),
            xform({ x: 150, y: H - 120, opacity: clamp((t - 0.7) / 0.7) },
              logoMark({ cx: 26, cy: -26, r: 26, p: 1, spin: t * 30 }),
              text({ x: 76, y: -10, size: 46, weight: 700, fill: palette.ink, anchor: 'start', children: 'بدنه' }),
              text({ x: 76, y: 30, size: TYPE.micro, fill: palette.muted, anchor: 'start', rtl: false, letterSpacing: 4, children: 'BADANE.APP' }),
            ),
          )),
        vignette({ width: W, height: H, strength: 0.55 }),
      );
    },
  },
];

export default {
  id: 'demo',
  title: 'Badane studio reel (reference scene)',
  width: W,
  height: H,
  fps: 24,
  duration: shots[shots.length - 1].to,
  font: 'Vazirmatn',
  palette,
  background: palette.bg,
  defs: glowDefs(),
  shots,
};
