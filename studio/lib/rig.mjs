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
  scarf: '#2F7D74',
  scarfDark: '#256057',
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

const shade = (hex, f = 0.78) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex));
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.max(0, Math.min(255, Math.round(c * f))));
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
};

function head({ r, colors, expression = 'neutral', blink = 0, viseme = 'rest', mouthOpen = 1, look = [0, 0], hijab = 'none', beard = false, faceCfg = {} }) {
  const e = EYES[expression] || EYES.neutral;
  const eyeY = r * 0.02 * (faceCfg.eyeDrop ?? 1);
  const gap = r * 0.34 * (faceCfg.eyeGap ?? 1);
  const eyeH = r * 0.17 * e.open * (faceCfg.eyeSize ?? 1) * (1 - clamp(blink));
  const eyes = [-1, 1].map((s) =>
    eyeH > r * 0.035
      ? ellipse({ cx: s * gap + look[0] * r * 0.06, cy: eyeY + look[1] * r * 0.05, rx: r * 0.085 * (faceCfg.eyeSize ?? 1), ry: eyeH, fill: colors.eye })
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

  const beardShape = beard
    ? path(
        `M ${-r * 0.72} ${r * 0.3} Q 0 ${r * 1.05} ${r * 0.72} ${r * 0.3} Q ${r * 0.5} ${r * 0.62} 0 ${r * 0.66} Q ${-r * 0.5} ${r * 0.62} ${-r * 0.72} ${r * 0.3} Z`,
        { fill: colors.hair, opacity: 0.92 },
      )
    : null;

  const face = g(
    {},
    g({}, eyes),
    g({}, brows),
    xform({ y: r * 0.42, scaleY: mouthOpen, scaleX: faceCfg.mouthWidth ?? 1, origin: [0, 0] }, mouthPath(viseme, r, colors)),
    beardShape,
  );

  // Hijab: an oval head-cover with a face opening, plus a drape that falls over
  // the shoulders. Drawn as scarf → face → inner edge, so no skin seam can show
  // (the same failure mode as the hair arc — see docs).
  if (hijab === 'scarf' || hijab === 'chador') {
    const scarf = colors.scarf || '#2F7D74';
    const scarfDark = colors.scarfDark || '#256057';
    const drape = hijab === 'chador' ? r * 4.4 : r * 1.22;
    const flare = hijab === 'chador' ? r * 1.42 : r * 0.82;
    return g(
      {},
      path(
        `M ${-r * 1.08} ${r * 0.1}
         C ${-r * 1.22} ${r * 0.6} ${-flare * 1.06} ${drape * 0.7} ${-flare} ${drape}
         L ${flare} ${drape}
         C ${flare * 1.06} ${drape * 0.7} ${r * 1.22} ${r * 0.6} ${r * 1.08} ${r * 0.1} Z`,
        { fill: scarf },
      ),
      path(
        `M ${-flare * 0.98} ${drape - r * 0.02} L ${flare * 0.98} ${drape - r * 0.02}`,
        { fill: 'none', stroke: scarfDark, strokeWidth: r * 0.07, strokeLinecap: 'round', opacity: 0.75 },
      ),
      ellipse({ cx: 0, cy: -r * 0.04, rx: r * 1.13, ry: r * 1.17, fill: scarf }),
      ellipse({ cx: 0, cy: r * 0.06, rx: r * 0.77, ry: r * 0.87, fill: colors.skin }),
      ellipse({
        cx: 0,
        cy: r * 0.06,
        rx: r * 0.84,
        ry: r * 0.95,
        fill: 'none',
        stroke: scarfDark,
        strokeWidth: r * 0.055,
        opacity: 0.55,
      }),
      face,
    );
  }

  return g(
    {},
    el('defs', {}, clipCircle(clipId, 0, 0, r)),
    circle({ cx: 0, cy: 0, r, fill: colors.skin }),
    g({ clipPath: `url(#${clipId})` }, hair),
    face,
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
  hijab = 'none',          // 'none' | 'scarf' | 'chador'
  hem = 'top',             // 'top' | 'tunic' (long top to mid-thigh) | 'coat'
  sleeves = 'short',       // 'short' | 'long'
  apron = null,            // apron colour for a cook / baker
  beard = false,
  face = {},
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
  const armW = h * 0.043;
  const legW = h * 0.062;
  const sq = squash;

  const sleeveNear = shade(c.shirt, 1.07);
  const sleeveFar = shade(c.shirt, 0.9);
  const lowerArmColor = sleeves === 'long' ? sleeveNear : c.skin;
  const lowerArmFar = sleeves === 'long' ? sleeveFar : c.skin;
  const sleeveCap = (shoulder, elbow, color, capColor) => {
    const capLen = sleeves === 'long' ? 1 : 0.42;
    const cap = [lerp(shoulder[0], elbow[0], capLen), lerp(shoulder[1], elbow[1], capLen)];
    return g(
      {},
      limbLine(shoulder, cap, armW * 1.06, capColor),
      circle({ cx: cap[0], cy: cap[1], r: armW * 0.53, fill: capColor }),
    );
  };
  const seamW = h * 0.0042;
  const limbLine = (a, b, w, color, outline) =>
    g(
      {},
      path(`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`, {
        fill: 'none',
        stroke: outline === false ? color : outline || shade(color, 0.9),
        strokeWidth: w + seamW * 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
      path(`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`, {
        fill: 'none',
        stroke: color,
        strokeWidth: w,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
    );

  const hipL = [-torsoW * 0.22 + hipShift, hipY];
  const hipR = [torsoW * 0.22 + hipShift, hipY];
  const legLb = limb(hipL, legL.a1, legLen, legL.a2, legLen);
  const legRb = limb(hipR, legR.a1, legLen, legR.a2, legLen);

  const shoulderL = [-torsoW * 0.44 + hipShift * 0.4, shoulderY];
  const shoulderR = [torsoW * 0.44 + hipShift * 0.4, shoulderY];
  const armLb = limb(shoulderL, armL.a1, armLen, armL.a2, armLen);
  const armRb = limb(shoulderR, armR.a1, armLen, armR.a2, armLen);

  const torso = path(
    `M ${-torsoW * 0.46} ${shoulderY + torsoW * 0.06}
     C ${-torsoW * 0.56} ${lerp(shoulderY, hipY, 0.5)} ${-torsoW * 0.42} ${hipY - torsoW * 0.04} ${-torsoW * 0.44} ${hipY}
     L ${torsoW * 0.44} ${hipY}
     C ${torsoW * 0.42} ${hipY - torsoW * 0.04} ${torsoW * 0.54} ${lerp(shoulderY, hipY, 0.5)} ${torsoW * 0.46} ${shoulderY + torsoW * 0.06}
     Q 0 ${shoulderY - torsoW * 0.22} ${-torsoW * 0.46} ${shoulderY + torsoW * 0.06} Z`,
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
      sleeveCap(shoulderL, armLb.mid, sleeveFar, sleeveFar),
      limbLine(shoulderL, armLb.mid, armW, sleeveFar, shade(sleeveFar, 0.8)),
      limbLine(armLb.mid, armLb.end, armW * 0.92, lowerArmFar, shade(sleeveFar, 0.8)),
      circle({ cx: armLb.end[0], cy: armLb.end[1], r: armW * 0.88, fill: c.skin }),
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
      hem !== 'top'
        ? path(
            `M ${-torsoW * 0.52} ${shoulderY}
             L ${-torsoW * 0.56} ${hipY + h * 0.155}
             Q 0 ${hipY + h * 0.2} ${torsoW * 0.56} ${hipY + h * 0.155}
             L ${torsoW * 0.46} ${shoulderY + torsoW * 0.04}
             Q 0 ${shoulderY - torsoW * 0.22} ${-torsoW * 0.46} ${shoulderY + torsoW * 0.04} Z`,
            { fill: c.shirt },
          )
        : null,
      hem !== 'top'
        ? path(
            `M ${-torsoW * 0.53} ${hipY + h * 0.148} Q 0 ${hipY + h * 0.192} ${torsoW * 0.53} ${hipY + h * 0.148}`,
            { fill: 'none', stroke: c.shirtDark, strokeWidth: h * 0.008, opacity: 0.7 },
          )
        : null,
      apron
        ? g({},
            path(
              `M ${-torsoW * 0.42} ${hipY + h * 0.012} L ${torsoW * 0.42} ${hipY + h * 0.012}`,
              { fill: 'none', stroke: apron, strokeWidth: h * 0.018, strokeLinecap: 'round', opacity: 0.9 },
            ),
            path(
            `M ${-torsoW * 0.3} ${shoulderY + h * 0.10} L ${-torsoW * 0.38} ${hipY + h * 0.11} Q 0 ${hipY + h * 0.15} ${torsoW * 0.38} ${hipY + h * 0.11} L ${torsoW * 0.3} ${shoulderY + h * 0.10} Z`,
            { fill: apron },
            ),
          )
        : null,
      // far arm (behind torso), torso, neck, head, near arm
      torso,
      path(`M ${-torsoW * 0.16} ${shoulderY} L ${torsoW * 0.16} ${shoulderY}`, {
        fill: 'none',
        stroke: c.shirtDark,
        strokeWidth: h * 0.012,
        strokeLinecap: 'round',
      }),
      hijab === 'none'
        ? rect({ x: -h * 0.026, y: headCY + headR * 0.85, width: h * 0.052, height: shoulderY - headCY - headR * 0.85 + h * 0.012, fill: c.skin })
        : null,
      xform({ y: headCY, rotate: headTilt, origin: [0, headR * 0.9] }, head({ r: headR, colors: c, expression, blink, viseme, mouthOpen, look, hijab, beard, faceCfg: face })),
      limbLine(shoulderR, armRb.mid, armW, lowerArmColor, sleeves === 'long' ? shade(lowerArmColor, 0.74) : null),
      sleeveCap(shoulderR, armRb.mid, lowerArmColor, sleeveNear),
      limbLine(armRb.mid, armRb.end, armW * 0.92, lowerArmColor, sleeves === 'long' ? shade(lowerArmColor, 0.74) : null),
      sleeves === 'long'
        ? path(`M ${armRb.end[0] - armW * 0.32} ${armRb.end[1]} L ${armRb.end[0] + armW * 0.32} ${armRb.end[1]}`, {
            fill: 'none',
            stroke: c.shirtDark,
            strokeWidth: h * 0.005,
            strokeLinecap: 'round',
            opacity: 0.8,
          })
        : null,
      ellipse({ cx: armRb.end[0] + armW * 0.12, cy: armRb.end[1] + armW * 0.2, rx: armW * 0.74, ry: armW * 0.6, fill: '#000', opacity: 0.09 }),
      circle({ cx: armRb.end[0], cy: armRb.end[1], r: armW * 0.9, fill: c.skin }),
      circle({ cx: armRb.end[0] + armW * 0.52, cy: armRb.end[1] - armW * 0.16, r: armW * 0.3, fill: c.skin }),

      label ? text({ x: 0, y: -h * 1.06, size: Math.round(h * 0.05), fill: '#888', rtl: false, children: label }) : null,
    ),
  );
}

/* --------------------------------------------------------------------- poses */
/* Named poses are the character's "model sheet" in code: a director notes
   "present", an animator gets the same silhouette every time.               */

export const poses = {
  idle: (t = 0) => ({
    armL: { a1: 16 + Math.sin(t * 1.4) * 2, a2: 10 },
    armR: { a1: -14 + Math.sin(t * 1.1 + 1) * 2, a2: -12 },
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
