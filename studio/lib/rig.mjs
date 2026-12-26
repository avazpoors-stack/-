/**
 * rig.mjs — a parametric vector actor.
 *
 * A cut-out rig in code: one definition of a character, driven by a pose object.
 * Every scene that uses `actor()` with the same `height`/`colors` gets the same
 * proportions — that is how "on model" is enforced when there is no drawing
 * department. Angles are degrees measured from straight-down, positive clockwise
 * in screen space (0 = arm hanging, 90 = arm forward, 180 = arm up).
 *
 * Local space: origin at the feet, -y is up, +x is "the direction the character
 * faces" (mirrored for facing = -1).
 */

import { clamp, lerp, ease } from './time.mjs';
import { circle, clipCircle, el, ellipse, g, path, rect, text, xform } from './svg.mjs';

const D2R = Math.PI / 180;
let clipSeq = 0;
const rad = (deg) => deg * D2R;

/** End point of a bone starting at (x,y), `len` long, at `deg` from straight-down. */
export function bone(x, y, deg, len) {
  return [x + Math.sin(rad(deg)) * len, y + Math.cos(rad(deg)) * len];
}

/** Two-segment limb → { mid, end } points. */
export function limb(origin, a1, l1, a2, l2) {
  const mid = bone(origin[0], origin[1], a1, l1);
  const end = bone(mid[0], mid[1], a1 + a2, l2);
  return { mid, end };
}

export const DEFAULT_COLORS = {
  skin: '#F2C6A0',
  hair: '#1E1B18',
  shirt: '#FF6B35',
  shirtDark: '#D9541F',
  pants: '#2B2B33',
  shoe: '#3B3B47',
  eye: '#141414',
  mouth: '#7A2233',
  outline: 'none',
};

/**
 * Persian viseme → mouth path (in head-local units, r = head radius).
 * Drive it from the voice skill's phoneme marks: A O U E I M F S L rest.
 */
export const VISEMES = ['rest', 'A', 'O', 'U', 'E', 'I', 'M', 'F', 'S', 'L'];

function mouthPath(viseme, r, colors) {
  const w = r * 0.42;
  const h = r * 0.36;
  const open = (rw, rh, y = 0) =>
    path(`M ${-rw} ${y} Q 0 ${y + rh * 2} ${rw} ${y} Q 0 ${y + rh * 0.25} ${-rw} ${y}`, { fill: colors.mouth });
  switch (viseme) {
    case 'A':
      return open(w * 1.05, h * 0.95);
    case 'O':
      return ellipse({ cx: 0, cy: h * 0.35, rx: w * 0.55, ry: h * 0.6, fill: colors.mouth });
    case 'U':
      return ellipse({ cx: 0, cy: h * 0.35, rx: w * 0.34, ry: h * 0.42, fill: colors.mouth });
    case 'E':
      return open(w * 0.95, h * 0.35);
    case 'I':
      return open(w * 0.85, h * 0.22);
    case 'M':
      return path(`M ${-w * 0.8} 0 Q 0 ${h * 0.22} ${w * 0.8} 0`, { fill: 'none', stroke: colors.mouth, strokeWidth: r * 0.07 });
    case 'F':
      return path(`M ${-w * 0.7} 0 Q 0 ${h * 0.3} ${w * 0.7} 0`, {
        fill: colors.mouth,
        stroke: '#fff',
        strokeWidth: r * 0.05,
      });
    case 'S':
      return path(`M ${-w * 0.7} 0 Q 0 ${h * 0.12} ${w * 0.7} 0`, { fill: 'none', stroke: colors.mouth, strokeWidth: r * 0.08 });
    case 'L':
      return open(w * 0.7, h * 0.4);
    default:
      return path(`M ${-w * 0.75} 0 Q 0 ${h * 0.3} ${w * 0.75} 0`, { fill: 'none', stroke: colors.mouth, strokeWidth: r * 0.07 });
  }
}

const EYES = {
  neutral: { open: 1, brow: 0 },
  happy: { open: 0.55, brow: -0.1, smile: true },
  surprised: { open: 1.35, brow: -0.35 },
  skeptical: { open: 0.45, brow: 0.18, tilt: 6 },
  sad: { open: 0.7, brow: 0.28 },
  determined: { open: 0.7, brow: -0.18, tilt: -5 },
};

function head({ r, colors, expression = 'neutral', blink = 0, viseme = 'rest', mouthOpen = 1, look = [0, 0] }) {
  const e = EYES[expression] || EYES.neutral;
  const eyeY = r * 0.02;
  const gap = r * 0.34;
  const eyeH = r * 0.17 * e.open * (1 - clamp(blink));
  const eyes = [-1, 1].map((s) =>
    eyeH > r * 0.035
      ? ellipse({ cx: s * gap + look[0] * r * 0.06, cy: eyeY + look[1] * r * 0.05, rx: r * 0.085, ry: eyeH, fill: colors.eye })
      : path(`M ${s * gap - r * 0.1} ${eyeY} Q ${s * gap} ${eyeY + r * 0.06} ${s * gap + r * 0.1} ${eyeY}`, {
          fill: 'none',
          stroke: colors.eye,
          strokeWidth: r * 0.05,
        }),
  );
  const brows = [-1, 1].map((s) =>
    path(
      `M ${s * gap - r * 0.13} ${eyeY - r * 0.26 + e.brow * r * 0.5} Q ${s * gap} ${eyeY - r * 0.34 + e.brow * r * 0.6} ${s * gap + r * 0.13} ${eyeY - r * 0.26 + e.brow * r * 0.5}`,
      { fill: 'none', stroke: colors.hair, strokeWidth: r * 0.045, strokeLinecap: 'round' },
    ),
  );
  // hair = top of the skull + a side-swept fringe, drawn as one filled path
  // hair: top arc trimmed by a clip of the skull, so the hairline can never
  // leave a skin seam (an arc whose centre is off-origin does exactly that)
  const clipId = `hd${++clipSeq}`;
  const hair = path(
    `M ${-r} 0
     A ${r} ${r} 0 0 1 ${r} 0
     Q ${r * 0.62} ${-r * 0.24} ${r * 0.14} ${-r * 0.28}
     Q ${-r * 0.36} ${-r * 0.32} ${-r * 0.72} ${-r * 0.14}
     Q ${-r * 0.94} ${-r * 0.03} ${-r} 0 Z`,
    { fill: colors.hair },
  );

  return g(
    {},
    el('defs', {}, clipCircle(clipId, 0, 0, r)),
    circle({ cx: 0, cy: 0, r, fill: colors.skin }),
    g({ clipPath: `url(#${clipId})` }, hair),
    g({}, eyes),
    g({}, brows),
    xform({ y: r * 0.42, scaleY: mouthOpen }, mouthPath(viseme, r, colors)),
  );
}

/**
 * Build one frame of an actor.
 *
 * @param {object} o
 * @param {number} o.x      feet position (screen px)
 * @param {number} o.y      ground line (screen px)
 * @param {number} o.height total height in px
 * @param {object} [o.pose] see `poses` below
 * @param {object} [o.colors]
 * @param {string} [o.expression]
 * @param {number} [o.blink] 0 open … 1 closed
 * @param {string} [o.viseme]
 * @param {number} [o.facing] 1 or -1
 * @param {number} [o.opacity]
 * @param {string} [o.label] debug label
 */
export function actor({
  x = 0,
  y = 0,
  height: h = 800,
  pose = {},
  colors = DEFAULT_COLORS,
  expression = 'neutral',
  blink = 0,
  viseme = 'rest',
  mouthOpen = 1,
  look = [0, 0],
  facing = 1,
  opacity,
  label,
} = {}) {
  const c = { ...DEFAULT_COLORS, ...colors };
  const {
    armL = { a1: 8, a2: 6 },
    armR = { a1: -6, a2: -8 },
    legL = { a1: -3, a2: 0 },
    legR = { a1: 3, a2: 0 },
    lean = 0,
    headTilt = 0,
    bob = 0,
    squash = 1, // >1 = stretch (tall/thin), <1 = squash (short/wide)
    hipShift = 0,
  } = pose;

  const headR = h * 0.1;
  const shoulderY = -h * 0.772;
  const headCY = shoulderY - headR * 1.02;
  const hipY = -h * 0.44;
  const torsoW = h * 0.18;
  const armLen = h * 0.163;
  const legLen = h * 0.22;
  const armW = h * 0.047;
  const legW = h * 0.062;
  const sq = squash;

  const limbLine = (a, b, w, color) =>
    path(`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`, {
      fill: 'none',
      stroke: color,
      strokeWidth: w,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    });

  const hipL = [-torsoW * 0.22 + hipShift, hipY];
  const hipR = [torsoW * 0.22 + hipShift, hipY];
  const legLb = limb(hipL, legL.a1, legLen, legL.a2, legLen);
  const legRb = limb(hipR, legR.a1, legLen, legR.a2, legLen);

  const shoulderL = [-torsoW * 0.44 + hipShift * 0.4, shoulderY];
  const shoulderR = [torsoW * 0.44 + hipShift * 0.4, shoulderY];
  const armLb = limb(shoulderL, armL.a1, armLen, armL.a2, armLen);
  const armRb = limb(shoulderR, armR.a1, armLen, armR.a2, armLen);

  const torso = path(
    `M ${-torsoW * 0.5} ${shoulderY + torsoW * 0.06}
     C ${-torsoW * 0.56} ${lerp(shoulderY, hipY, 0.5)} ${-torsoW * 0.42} ${hipY - torsoW * 0.04} ${-torsoW * 0.44} ${hipY}
     L ${torsoW * 0.44} ${hipY}
     C ${torsoW * 0.42} ${hipY - torsoW * 0.04} ${torsoW * 0.56} ${lerp(shoulderY, hipY, 0.5)} ${torsoW * 0.5} ${shoulderY + torsoW * 0.06}
     Q 0 ${shoulderY - torsoW * 0.2} ${-torsoW * 0.5} ${shoulderY + torsoW * 0.06} Z`,
    { fill: c.shirt },
  );

  return xform(
    {
      x,
      y: y + bob,
      scaleX: facing * (2 - sq),
      scaleY: sq,
      opacity,
      rotate: lean,
      origin: [0, -h * 0.45],
    },
    g(
      {},
      // legs behind the torso
      limbLine(hipL, legLb.mid, legW, c.pants),
      limbLine(legLb.mid, legLb.end, legW * 0.9, c.pants),
      limbLine(hipR, legRb.mid, legW, c.pants),
      limbLine(legRb.mid, legRb.end, legW * 0.9, c.pants),
      ...[-1, 1].map((s) =>
        ellipse({
          cx: s > 0 ? legRb.end[0] : legLb.end[0],
          cy: (s > 0 ? legRb.end[1] : legLb.end[1]) + h * 0.010,
          rx: h * 0.048,
          ry: h * 0.023,
          fill: c.shoe,
        }),
      ),
      // far arm (behind torso), torso, neck, head, near arm
      limbLine(shoulderL, armLb.mid, armW, c.shirtDark),
      limbLine(armLb.mid, armLb.end, armW * 0.92, c.shirtDark),
      circle({ cx: armLb.end[0], cy: armLb.end[1], r: armW * 0.55, fill: c.skin }),
      torso,
      path(`M ${-torsoW * 0.16} ${shoulderY} L ${torsoW * 0.16} ${shoulderY}`, {
        fill: 'none',
        stroke: c.shirtDark,
        strokeWidth: h * 0.012,
        strokeLinecap: 'round',
      }),
      rect({ x: -h * 0.026, y: headCY + headR * 0.85, width: h * 0.052, height: shoulderY - headCY - headR * 0.85 + h * 0.012, fill: c.skin }),
      xform({ y: headCY, rotate: headTilt, origin: [0, headR * 0.9] }, head({ r: headR, colors: c, expression, blink, viseme, mouthOpen, look })),
      limbLine(shoulderR, armRb.mid, armW, c.shirt),
      limbLine(armRb.mid, armRb.end, armW * 0.92, c.shirt),
      circle({ cx: armRb.end[0], cy: armRb.end[1], r: armW * 0.55, fill: c.skin }),
      label ? text({ x: 0, y: -h * 1.06, size: Math.round(h * 0.05), fill: '#888', rtl: false, children: label }) : null,
    ),
  );
}

/* --------------------------------------------------------------------- poses */
/* Named poses are the character's "model sheet" in code: a director notes
   "present", an animator gets the same silhouette every time.               */

export const poses = {
  idle: (t = 0) => ({
    armL: { a1: 9 + Math.sin(t * 1.4) * 2, a2: 7 },
    armR: { a1: -7 + Math.sin(t * 1.1 + 1) * 2, a2: -9 },
    legL: { a1: -3, a2: 0 },
    legR: { a1: 3, a2: 0 },
    bob: Math.sin(t * 1.6) * 4,
  }),

  /** Walk cycle. phase in turns (0..1 per full cycle). */
  walk: (phase, { stride = 26, swing = 22, bounce = 9 } = {}) => {
    const p = phase * Math.PI * 2;
    return {
      legL: { a1: Math.sin(p) * stride, a2: Math.max(0, -Math.sin(p)) * stride * 0.8 },
      legR: { a1: Math.sin(p + Math.PI) * stride, a2: Math.max(0, -Math.sin(p + Math.PI)) * stride * 0.8 },
      armL: { a1: -Math.sin(p) * swing + 6, a2: 12 },
      armR: { a1: Math.sin(p) * swing - 6, a2: -12 },
      bob: -Math.abs(Math.sin(p)) * bounce,
      lean: 3,
    };
  },

  /** One-handed wave. waveT in seconds starts at 0 when the hand goes up. */
  wave: (waveT, { amount = 1 } = {}) => {
    const rise = ease.outCubic(clamp(waveT / 0.45));
    const osc = Math.sin(waveT * 9) * 26 * amount;
    return {
      armR: { a1: lerp(-6, 152, rise), a2: lerp(-8, -18 + osc, rise) },
      armL: { a1: 10, a2: 8 },
      headTilt: -3 * rise,
      bob: Math.sin(waveT * 1.8) * 3,
    };
  },

  /** Both hands presenting something at chest height. */
  present: (t = 0, { amount = 1 } = {}) => {
    const a = ease.outCubic(clamp(amount));
    return {
      armL: { a1: lerp(9, 62, a), a2: lerp(7, 48, a) },
      armR: { a1: lerp(-7, 58, a), a2: lerp(-9, -50, a) },
      headTilt: 2 * a,
      bob: Math.sin(t * 1.5) * 2,
    };
  },

  /** Pointing forward-up at a feature card. */
  point: (t = 0, { amount = 1 } = {}) => {
    const a = ease.outBack(clamp(amount), 1.4);
    return {
      armR: { a1: lerp(-6, 96, a), a2: lerp(-8, -4, a) },
      armL: { a1: 12, a2: 10 },
      lean: 2 * a,
      bob: Math.sin(t * 1.7) * 2,
    };
  },

  jump: (t = 0, { at = 0, dur = 0.9 } = {}) => {
    const p = clamp((t - at) / dur);
    const up = Math.sin(p * Math.PI);
    return {
      legL: { a1: -10 * up, a2: 34 * up },
      legR: { a1: 10 * up, a2: 30 * up },
      armL: { a1: lerp(10, 165, up), a2: 10 },
      armR: { a1: lerp(-8, 168, up), a2: -10 },
      bob: -up * 90,
      squash: 1 + up * 0.08,
    };
  },
};

/** Blink pattern: one blink every `every` seconds, `dur` seconds long. */
export function blinkAt(t, { every = 3.6, dur = 0.14, offset = 0.7 } = {}) {
  const local = ((t + offset) % every + every) % every;
  if (local > dur) return 0;
  return Math.sin((local / dur) * Math.PI);
}
