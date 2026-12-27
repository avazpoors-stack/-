/**
 * sets.mjs — the Story Engine's world: four locations for «جادوی نوروز».
 *
 * Everything here is a pure function of time, like every other layer. A set is
 * built as three planes, in this order, always:
 *
 *   1. BACK   — wall / sky / horizon, plus whatever hangs on it (window, board)
 *   2. MID    — furniture the actors can stand behind (counter, desk, table)
 *   3. FLOOR  — the ground plane with contact shadows
 *
 * The actors are drawn between MID and FLOOR by the scene (see `stage()`), so a
 * character can be behind the kitchen counter and in front of the wall without
 * any z-index bookkeeping. Light is one directional wash per set: warm from the
 * window on the left, which keeps every location in the same world.
 */

import { g, rect, circle, ellipse, path, text, el, linearGradient, radialGradient, xform } from './svg.mjs';
import { clamp, lerp, ease, breathe, rng, noise1, smoothstep } from './time.mjs';

export const PALETTE = {
  wallWarm: '#F1DCC0',
  wallCool: '#E7D6C4',
  floorWood: '#C08A55',
  floorWoodDark: '#A97445',
  skyDay: '#8FD3F4',
  skyWarm: '#FFD9A0',
  grass: '#7CB342',
  grassDark: '#5E9432',
  night: '#1B2030',
  ink: '#2B2118',
};

/** Shared canvas size — keep one ratio for the whole film. */
export const FRAME = { width: 1920, height: 1080 };

/* ------------------------------------------------------------------ ground --- */

/**
 * Floor plane + contact shadow helper. `depth` is where the wall meets the floor.
 * Returns { floor, shade } — shade(y, w) draws a soft oval under an actor.
 */
export function ground({ width = 1920, depth = 760, light = '#E7C79B', dark = '#B98453', y2 = 1080 }) {
  return g(
    {},
    rect({ x: 0, y: depth, width, height: y2 - depth, fill: light }),
    // floor boards: long soft lines converging a little toward the centre
    Array.from({ length: 7 }, (_, i) => {
      const yy = depth + 24 + i * ((y2 - depth) / 7);
      return path(`M 0 ${yy} Q ${width / 2} ${yy + 10 + i * 3} ${width} ${yy}`, { fill: 'none', stroke: dark, strokeWidth: 2 + i * 0.5, opacity: 0.16 });
    }),
    // wall/floor seam shadow
    rect({ x: 0, y: depth - 8, width, height: 16, fill: dark, opacity: 0.18 }),
  );
}

/** Soft contact shadow under a standing actor. */
export const contactShadow = (x, y, w, opacity = 0.22) =>
  ellipse({ cx: x, cy: y, rx: w * 0.5, ry: w * 0.11, fill: '#2A1A0C', opacity });

/* --------------------------------------------------------------- props ------- */

/** Steam: three offset ribbons that rise and fade, driven by t. */
export function steam({ x, y, t = 0, h = 150, scale = 1, opacity = 0.5 }) {
  const wobble = (i) => Math.sin(t * 2.1 + i * 1.9) * 9;
  return g(
    { opacity },
    [0, 1, 2].map((i) => {
      const p = ((t * 0.32 + i * 0.33) % 1);
      const yy = y - p * h;
      const o = Math.sin(p * Math.PI) * 0.55;
      return path(
        `M ${x - 12 * scale + wobble(i)} ${yy} C ${x - 26 * scale + wobble(i)} ${yy - 26 * scale} ${x + 22 * scale + wobble(i)} ${yy - 44 * scale} ${x + 4 * scale + wobble(i)} ${yy - 70 * scale}`,
        { fill: 'none', stroke: '#FFFDF7', strokeWidth: 9 * scale, strokeLinecap: 'round', opacity: o },
      );
    }),
  );
}

/** A potted hyacinth (سنبل) — the Nowruz scent; nods gently. */
export function hyacinth({ x, y, s = 1, t = 0, color = '#8E5AC8' }) {
  const sway = Math.sin(t * 1.3) * 2.2;
  return xform({ x, y }, g(
    {},
    // pot
    path(`M ${-16 * s} ${-34 * s} L ${16 * s} ${-34 * s} L ${12 * s} 0 L ${-12 * s} 0 Z`, { fill: '#C4703C' }),
    rect({ x: -18 * s, y: -40 * s, width: 36 * s, height: 8 * s, rx: 3 * s, fill: '#A75B2E' }),
    // leaves
    path(`M 0 ${-38 * s} C ${-18 * s} ${-56 * s} ${-14 * s} ${-78 * s} ${-2 * s} ${-84 * s}`, { fill: 'none', stroke: '#5E9432', strokeWidth: 5 * s, strokeLinecap: 'round' }),
    path(`M 0 ${-38 * s} C ${16 * s} ${-58 * s} ${14 * s} ${-76 * s} ${3 * s} ${-82 * s}`, { fill: 'none', stroke: '#4F7F2A', strokeWidth: 5 * s, strokeLinecap: 'round' }),
    // flower spike: stacked blobs
    xform({ x: sway, y: 0 }, [0, 1, 2, 3, 4].map((i) =>
      circle({ cx: Math.sin(i * 1.7) * 5 * s, cy: -(88 + i * 13) * s, r: (13 - i * 1.6) * s, fill: color, opacity: 0.95 }),
    )),
  ));
}

/** Haft-sin table. Seven items + goldfish + candle; the whole point of the film. */
export function haftSin({ x, y, s = 1, t = 0, glow = 1 }) {
  const items = [
    { dx: -128, c: '#6AA84F', k: 'sabzeh' },
    { dx: -86, c: '#C0392B', k: 'senjed' },
    { dx: -44, c: '#E74C3C', k: 'sib' },
    { dx: -4, c: '#F5F0E6', k: 'sir' },
    { dx: 38, c: '#8E5A2B', k: 'serkeh' },
    { dx: 80, c: '#9B2335', k: 'somagh' },
    { dx: 122, c: '#D4AF37', k: 'sekke' },
  ];
  return xform({ x, y, scale: s }, g(
    {},
    // cloth
    path('M -190 0 L 190 0 L 176 -22 L -176 -22 Z', { fill: '#F3E7D3' }),
    rect({ x: -196, y: 0, width: 392, height: 16, rx: 4, fill: '#E2D2B8' }),
    // items as little bowls
    items.map((it, i) =>
      g(
        {},
        ellipse({ cx: it.dx, cy: -26, rx: 19, ry: 6, fill: '#000', opacity: 0.12 }),
        path(`M ${it.dx - 18} -26 L ${it.dx - 14} -58 Q ${it.dx} -66 ${it.dx + 14} -58 L ${it.dx + 18} -26 Z`, { fill: '#FBF6EC' }),
        path(`M ${it.dx - 15} -30 L ${it.dx - 13} -54 Q ${it.dx} -60 ${it.dx + 13} -54 L ${it.dx + 15} -30 Z`, { fill: it.c, opacity: 0.9 }),
        it.k === 'sabzeh'
          ? g({}, [0, 1, 2, 3].map((j) =>
              path(
                `M ${it.dx - 10 + j * 7} -58 Q ${it.dx - 14 + j * 8} ${-74 - (j % 2) * 8} ${it.dx - 6 + j * 7} ${-82 - (j % 3) * 6}`,
                { fill: 'none', stroke: '#78A93C', strokeWidth: 3, strokeLinecap: 'round' },
              ),
            ))
          : null,
      ),
    ),
    // goldfish bowl
    g(
      {},
      circle({ cx: 176, cy: -54, r: 34, fill: '#CFE9F5', opacity: 0.55 }),
      circle({ cx: 176, cy: -54, r: 34, fill: 'none', stroke: '#EAF6FB', strokeWidth: 3, opacity: 0.8 }),
      xform({ x: 176 + Math.sin(t * 1.6) * 12, y: -54 + Math.cos(t * 1.1) * 6 },
        path('M -10 0 Q 0 -8 10 0 Q 0 7 -10 0 Z', { fill: '#FF7A2F' }),
        path('M 10 0 L 18 -6 L 18 6 Z', { fill: '#FF9A4F' }),
      ),
    ),
    // candles
    [-170, 170].map((dx) =>
      g(
        {},
        rect({ x: dx - 5, y: -46, width: 10, height: 30, fill: '#F7E6C8' }),
        ellipse({ cx: dx, cy: -52, rx: 9, ry: 13, fill: '#FFC24A', opacity: 0.55 + 0.2 * glow }),
        ellipse({ cx: dx, cy: -52, rx: 4, ry: 8, fill: '#FFF3C4', opacity: 0.95 }),
        ellipse({ cx: dx, cy: -52, rx: 46, ry: 46, fill: 'url(#candleGlow)', opacity: 0.5 * glow }),
      ),
    ),
  ));
}

/** Blossoming tree — storybook canopy made of overlapping blobs. */
export function blossomTree({ x, y, s = 1, t = 0, seed = 3 }) {
  const r = rng(seed);
  const blobs = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const rad = 70 + r() * 46;
    return { cx: Math.cos(a) * rad, cy: Math.sin(a) * rad * 0.72 - 40, rr: 44 + r() * 26 };
  });
  return xform({ x, y, scale: s }, g(
    {},
    // trunk
    path('M -14 0 L -8 -140 Q 0 -170 4 -196 L 12 -196 Q 10 -150 16 -120 L 20 0 Z', { fill: '#8A6242' }),
    path('M 0 -150 L -52 -196', { fill: 'none', stroke: '#8A6242', strokeWidth: 10, strokeLinecap: 'round' }),
    // canopy with a slow breeze
    xform({ y: Math.sin(t * 0.9) * 3 }, g({},
      blobs.map((b, i) => circle({ cx: b.cx, cy: b.cy - 210, r: b.rr, fill: i % 3 === 0 ? '#F7B6CD' : i % 3 === 1 ? '#FBD3E0' : '#F49BB8', opacity: 0.98 })),
    )),
  ));
}

/** Bunting (پرچم نوروزی) across the top of a set. */
export function bunting({ x1, y1, x2, y2, n = 12, t = 0, colors = ['#FF6B35', '#FFB800', '#4CD964', '#4AA3DF'] }) {
  const pts = Array.from({ length: n }, (_, i) => {
    const p = i / (n - 1);
    return [lerp(x1, x2, p), lerp(y1, y2, p) + Math.sin(p * Math.PI) * 26];
  });
  const d = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `Q ${(pts[i - 1][0] + p[0]) / 2} ${(pts[i - 1][1] + p[1]) / 2 + 14} ${p[0]} ${p[1]}`)).join(' ');
  return g(
    {},
    path(d, { fill: 'none', stroke: '#6B4B33', strokeWidth: 3, opacity: 0.7 }),
    pts.slice(1, -1).map((p, i) =>
      xform({ x: p[0], y: p[1], rotate: Math.sin(t * 1.4 + i) * 4 },
        path('M -18 0 L 18 0 L 0 40 Z', { fill: colors[i % colors.length] }),
      ),
    ),
  );
}

/** Window with sky, mullions, sill and a soft light spill. */
export function windowFrame({ x, y, w, h, t = 0, skyA = '#9BD6F2', skyB = '#DFF1FA', curtain = '#F6E3C8', strength = 1 }) {
  const id = `w${Math.round(x)}_${Math.round(y)}`;
  return g(
    {},
    el('defs', {}, linearGradient(`${id}s`, [[0, skyA], [1, skyB]], { x1: 0, y1: 0, x2: 0, y2: 1 })),
    rect({ x: x - 14, y: y - 14, width: w + 28, height: h + 28, rx: 8, fill: '#EADAC3' }),
    rect({ x, y, width: w, height: h, rx: 4, fill: `url(#${id}s)` }),
    // distant hills + one cloud
    path(`M ${x} ${y + h * 0.72} Q ${x + w * 0.3} ${y + h * 0.56} ${x + w * 0.55} ${y + h * 0.72} T ${x + w} ${y + h * 0.66} L ${x + w} ${y + h} L ${x} ${y + h} Z`, { fill: '#BFE3B4', opacity: 0.85 }),
    xform({ x: x + w * 0.24 + Math.sin(t * 0.15) * 14, y: y + h * 0.24 },
      ellipse({ cx: 0, cy: 0, rx: 34, ry: 16, fill: '#FFFFFF', opacity: 0.9 }),
      ellipse({ cx: 26, cy: 4, rx: 24, ry: 12, fill: '#FFFFFF', opacity: 0.9 }),
    ),
    // mullions
    rect({ x: x + w / 2 - 4, y, width: 8, height: h, fill: '#EADAC3' }),
    rect({ x, y: y + h * 0.48 - 4, width: w, height: 8, fill: '#EADAC3' }),
    rect({ x: x - 26, y: y + h + 10, width: w + 52, height: 18, rx: 4, fill: '#E0CDB2' }),
    // curtains
    curtain
      ? g({},
          path(`M ${x - 30} ${y - 20} Q ${x + 18} ${y + h * 0.4} ${x - 10} ${y + h + 20} L ${x - 60} ${y + h + 20} L ${x - 60} ${y - 20} Z`, { fill: curtain, opacity: 0.96 }),
          path(`M ${x + w + 30} ${y - 20} Q ${x + w - 18} ${y + h * 0.4} ${x + w + 10} ${y + h + 20} L ${x + w + 60} ${y + h + 20} L ${x + w + 60} ${y - 20} Z`, { fill: curtain, opacity: 0.96 }),
        )
      : null,
    // light spill on the floor / wall: a big soft parallelogram, very low alpha
    path(`M ${x} ${y + h} L ${x + w} ${y + h} L ${x + w + 260 * strength} ${y + h + 300 * strength} L ${x - 120 * strength} ${y + h + 300 * strength} Z`, {
      fill: '#FFF3D6',
      opacity: 0.16,
      filter: 'url(#soft)',
    }),
  );
}

/* ------------------------------------------------------------------ sets ----- */

/** S01 — Sara's room, morning. */
export function room({ t = 0, width = 1920, depth = 780, actors = '', shelfHyacinth = true } = {}) {
  return g(
    {},
    el('defs', {},
      linearGradient('roomWall', [[0, '#F4E2C9'], [1, '#E8D0B2']], { x1: 0, y1: 0, x2: 0.3, y2: 1 }),
      linearGradient('roomFloor', [[0, '#C99B67'], [1, '#B48454']], { x1: 0, y1: 0, x2: 0, y2: 1 }),
      el('filter', { id: 'soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, el('feGaussianBlur', { stdDeviation: 18 })),
    ),
    rect({ x: 0, y: 0, width, height: depth, fill: 'url(#roomWall)' }),
    // dado rail + wallpaper dots
    rect({ x: 0, y: depth - 190, width, height: 12, fill: '#D8BE9C', opacity: 0.7 }),
    Array.from({ length: 9 }, (_, i) =>
      Array.from({ length: 3 }, (_, j) => circle({ cx: 120 + i * 210, cy: 90 + j * 190, r: 7, fill: '#D9BF9E', opacity: 0.45 })),
    ),
    windowFrame({ x: 1280, y: 150, w: 420, h: 380, t, skyA: '#A8DCF4', skyB: '#E9F7FD' }),
    // rug
    ellipse({ cx: 700, cy: depth + 190, rx: 430, ry: 120, fill: '#B4523F', opacity: 0.9 }),
    ellipse({ cx: 700, cy: depth + 190, rx: 380, ry: 96, fill: '#C96A52', opacity: 0.9 }),
    ellipse({ cx: 700, cy: depth + 190, rx: 210, ry: 52, fill: '#E2A08A', opacity: 0.55 }),
    ground({ width, depth, light: '#D3A876', dark: '#A97A4C' }),
    actors,
    // shelf with books and a hyacinth
    g({},
      rect({ x: 150, y: 330, width: 330, height: 16, rx: 4, fill: '#A9713F' }),
      [[0, '#4C6B8A', 46], [1, '#C05B4D', 38], [2, '#6E8B5A', 52], [3, '#D8A24A', 42], [4, '#7A5B8A', 48]].map(([i, c, hh]) =>
        rect({ x: 168 + i * 34, y: 330 - hh, width: 28, height: hh, rx: 3, fill: c }),
      ),
    ),
    shelfHyacinth ? hyacinth({ x: 430, y: 330, s: 1.05, t }) : null,
    // small desk
    g({},
      rect({ x: 240, y: 640, width: 320, height: 18, rx: 6, fill: '#8A5B33' }),
      rect({ x: 262, y: 658, width: 16, height: 130, fill: '#7A4E2B' }),
      rect({ x: 522, y: 658, width: 16, height: 130, fill: '#7A4E2B' }),
      // notebook + pencil
      rect({ x: 300, y: 620, width: 120, height: 22, rx: 3, fill: '#FBF6EC' }),
      rect({ x: 300, y: 613, width: 120, height: 8, rx: 3, fill: '#E8DCC8' }),
      path('M 452 628 L 512 612', { fill: 'none', stroke: '#E8A03C', strokeWidth: 7, strokeLinecap: 'round' }),
    ),
  );
}

/** S02 — the kitchen, where the mother is cooking sabzi polo. */
export function kitchen({ t = 0, width = 1920, depth = 760, actors = '', front = '' } = {}) {
  return g(
    {},
    el('defs', {},
      linearGradient('kitWall', [[0, '#F3E6D2'], [1, '#E6D4BC']], { x1: 0, y1: 0, x2: 0, y2: 1 })),
    rect({ x: 0, y: 0, width, height: depth, fill: 'url(#kitWall)' }),
    // tiles
    Array.from({ length: 12 }, (_, i) =>
      Array.from({ length: 5 }, (_, j) =>
        rect({ x: 60 + i * 160, y: 60 + j * 120, width: 150, height: 110, rx: 6, fill: '#EFE2CB', opacity: 0.55 }),
      ),
    ),
    windowFrame({ x: 1300, y: 120, w: 380, h: 330, t, skyA: '#BFE6F5', skyB: '#EEF9FD', curtain: '#E9D3AE' }),
    // hanging herbs
    [980, 1060, 1140].map((x, i) =>
      g({},
        path(`M ${x} 120 L ${x} 190`, { fill: 'none', stroke: '#8A6A4A', strokeWidth: 3 }),
        xform({ x, y: 190, rotate: Math.sin(t * 0.8 + i) * 3, origin: [0, 0] },
          path('M -18 0 Q 0 -16 18 0 L 14 70 Q 0 84 -14 70 Z', { fill: '#6E8B4A', opacity: 0.95 }),
        ),
      ),
    ),
    actors,
    // counter
    g({},
      rect({ x: 120, y: 640, width: 900, height: 240, fill: '#D9C6AC' }),
      rect({ x: 110, y: 616, width: 920, height: 30, rx: 6, fill: '#B9A184' }),
      [300, 520, 740, 940].map((x) => rect({ x, y: 660, width: 4, height: 200, fill: '#C2AC8E', opacity: 0.8 })),
      rect({ x: 420, y: 690, width: 220, height: 10, rx: 5, fill: '#C2AC8E' }),
    ),
    ground({ width, depth, light: '#E3CFAF', dark: '#B79E7D' }),
    // pot on the stove + steam
    g({},
      ellipse({ cx: 520, cy: 616, rx: 96, ry: 22, fill: '#3C3A3A' }),
      path('M 430 612 L 440 520 L 600 520 L 610 612 Z', { fill: '#5E6A72' }),
      ellipse({ cx: 520, cy: 520, rx: 82, ry: 18, fill: '#7A868E' }),
      ellipse({ cx: 520, cy: 518, rx: 62, ry: 12, fill: '#C8E4A0', opacity: 0.9 }),
      steam({ x: 520, y: 500, t, h: 170, opacity: 0.55 }),
    ),
    // bowl of sabzi (herbs) to the right
    g({},
      path('M 760 604 L 772 552 L 872 552 L 884 604 Z', { fill: '#F6EEE0' }),
      ellipse({ cx: 822, cy: 552, rx: 52, ry: 13, fill: '#78A93C' }),
      [0, 1, 2, 3].map((i) => path(`M ${790 + i * 20} 552 Q ${800 + i * 20} 528 ${812 + i * 20} 540`, { fill: 'none', stroke: '#4F7F2A', strokeWidth: 4, strokeLinecap: 'round' })),
    ),
    // anyone standing in FRONT of the counter is drawn after the floor and props,
    // otherwise the floor plane paints over their legs
    front,
  );
}

/** S03/S04 — the classroom, where the grammar turn happens. */
export function classroom({ t = 0, width = 1920, depth = 740, boardText = [], actors = '' } = {}) {
  return g(
    {},
    el('defs', {},
      linearGradient('clsWall', [[0, '#E9E2D2'], [1, '#D8CFBC']], { x1: 0, y1: 0, x2: 0, y2: 1 })),
    rect({ x: 0, y: 0, width, height: depth, fill: 'url(#clsWall)' }),
    rect({ x: 0, y: depth - 210, width, height: 14, fill: '#C7BCA6', opacity: 0.8 }),
    windowFrame({ x: 60, y: 110, w: 300, h: 300, t, skyA: '#A8DCF4', skyB: '#E9F7FD', curtain: '#E7D9C0', strength: 0.7 }),
    // blackboard
    g({},
      rect({ x: 520, y: 120, width: 880, height: 430, rx: 8, fill: '#8A6A45' }),
      rect({ x: 534, y: 134, width: 852, height: 402, rx: 4, fill: '#2E3B33' }),
      rect({ x: 534, y: 134, width: 852, height: 402, rx: 4, fill: 'url(#boardShine)', opacity: 0.5 }),
      // chalk tray
      rect({ x: 520, y: 550, width: 880, height: 16, rx: 4, fill: '#9A7A52' }),
      rect({ x: 700, y: 540, width: 54, height: 9, rx: 4, fill: '#F2EEE4' }),
      rect({ x: 780, y: 541, width: 40, height: 8, rx: 4, fill: '#F7D9A0' }),
      ...boardText,
    ),
    // teacher's desk (right)
    g({},
      rect({ x: 1450, y: 620, width: 380, height: 26, rx: 6, fill: '#9A6B3E' }),
      rect({ x: 1470, y: 646, width: 340, height: 160, fill: '#8A5E36' }),
      rect({ x: 1490, y: 664, width: 300, height: 60, rx: 4, fill: '#7A5230', opacity: 0.6 }),
    ),
    ground({ width, depth, light: '#E0D3BC', dark: '#B8A88C' }),
    // two pupil desks

    g({},
      [180, 700].map((x) =>
        g({},
          rect({ x, y: 840, width: 320, height: 22, rx: 6, fill: '#B98B57' }),
          rect({ x: x + 24, y: 862, width: 18, height: 140, fill: '#8A5E36' }),
          rect({ x: x + 278, y: 862, width: 18, height: 140, fill: '#8A5E36' }),
          rect({ x, y: 806, width: 320, height: 10, rx: 4, fill: '#A97C4A' }),
        ),
      ),
    ),
    actors,
  );
}

/** S05/S06 — the yard on Nowruz day. */
export function yard({ t = 0, width = 1920, depth = 720, actors = '' } = {}) {
  return g(
    {},
    el('defs', {},
      linearGradient('skyDay', [[0, '#8FD3F4'], [1, '#E7F6FC']], { x1: 0, y1: 0, x2: 0, y2: 1 })),
    rect({ x: 0, y: 0, width, height: depth, fill: 'url(#skyDay)' }),
    // far hills
    path(`M 0 ${depth - 60} Q 320 ${depth - 220} 640 ${depth - 90} T 1280 ${depth - 110} T ${width} ${depth - 70} L ${width} ${depth} L 0 ${depth} Z`, { fill: '#A8D48C', opacity: 0.9 }),
    path(`M 0 ${depth - 20} Q 420 ${depth - 150} 900 ${depth - 40} T ${width} ${depth - 30} L ${width} ${depth} L 0 ${depth} Z`, { fill: '#8CC46A' }),
    // wall
    rect({ x: 0, y: depth - 26, width, height: 26, fill: '#D9C2A0' }),
    ground({ width, depth, light: '#8FBE5E', dark: '#5E8C39' }),
    blossomTree({ x: 220, y: depth + 30, s: 1.15, t, seed: 5 }),
    blossomTree({ x: 1700, y: depth + 10, s: 0.95, t: t + 1, seed: 9 }),
    actors,
    bunting({ x1: 60, y1: 60, x2: 1860, y2: 90, n: 16, t }),
  );
}

/** Nowruz table set-piece, standing on the yard ground. */
export function nowruzCorner({ x = 1180, y = 900, s = 1.1, t = 0 }) {
  return g(
    {},
    el('defs', {}, radialGradient('candleGlow', [[0, '#FFD88A'], [1, '#FFD88A00']])),
    contactShadow(x, y + 6, 520 * s, 0.26),
    // table
    rect({ x: x - 210 * s, y: y - 120 * s, width: 420 * s, height: 18 * s, rx: 6 * s, fill: '#A9713F' }),
    rect({ x: x - 190 * s, y: y - 104 * s, width: 20 * s, height: 104 * s, fill: '#8A5B33' }),
    rect({ x: x + 170 * s, y: y - 104 * s, width: 20 * s, height: 104 * s, fill: '#8A5B33' }),
    haftSin({ x, y: y - 120 * s, s: s * 0.92, t }),
    hyacinth({ x: x - 168 * s, y: y - 118 * s, s: s * 0.8, t }),
  );
}

/**
 * Compose a set: back → (actors) → floor detail overlay.
 * Scenes call `stage(room({t}).back, actorA, actorB, room({t}).front)`; this helper
 * exists so the convention is one line away from being broken.
 */
export function stage(back, ...layers) {
  return g({}, back, ...layers.filter(Boolean));
}
