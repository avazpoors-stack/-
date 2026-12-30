/**
 * cast.mjs — «جادوی نوروز»: the four characters, and the small vocabulary the
 * six scenes share.
 *
 * One place for identity. A character is a colour block + a build + a face; the
 * scenes never invent a colour, they call `sara(...)`. That is how the same girl
 * stays the same girl for 8 minutes of code (see docs/03, ADR-5).
 */

import { g, rect, ellipse, path, xform, linearGradient, el, vignetteDef } from '#studio/svg.mjs';
import { contactShadow } from '#studio/sets.mjs';
import { actor, poses, blinkAt } from '#studio/rig.mjs';
import { track } from '#studio/perform.mjs';
import { clamp, lerp, norm, tween, ease, breathe } from '#studio/time.mjs';
import { caption, BRAND } from '#studio/teach.mjs';
import { speakFor } from '../timing.mjs';

/** Colour identity — never change these per scene. */
export const CHAR = {
  sara: {
    hijab: 'scarf',
    hem: 'tunic',
    sleeves: 'long',
    colors: { shirt: '#2F7D74', shirtDark: '#256057', pants: '#232430', skin: '#F0C39C', scarf: '#F2A93B', scarfDark: '#C98A28' },
    face: { eyeGap: 1.02, eyeSize: 1.1, mouthWidth: 0.94 },
    height: 660,
  },
  mother: {
    hijab: 'scarf',
    hem: 'tunic',
    sleeves: 'long',
    colors: { shirt: '#8C5A7B', shirtDark: '#6E4462', pants: '#232430', skin: '#E8B98F', scarf: '#6B4A72', scarfDark: '#523756' },
    face: { eyeGap: 0.94, eyeSize: 0.88, mouthWidth: 1.06, eyeDrop: 1.12 },
    height: 720,
  },
  alex: {
    hijab: 'none',
    hem: 'top',
    sleeves: 'short',
    colors: { shirt: '#FF6B35', shirtDark: '#C74E20', pants: '#2F4A6B', skin: '#F4CBA6', hair: '#7A4B22' },
    face: { eyeGap: 1.06, eyeSize: 0.98 },
    height: 640,
  },
  teacher: {
    hijab: 'scarf',
    hem: 'tunic',
    sleeves: 'long',
    colors: { shirt: '#3E4C7A', shirtDark: '#2F3A5C', pants: '#2A2A33', skin: '#EFC49E', scarf: '#FFB800', scarfDark: '#C98F00' },
    face: { eyeGap: 1.0, eyeSize: 0.94 },
    height: 740,
  },
};

/**
 * Draw a member of the cast.
 * @param {'sara'|'mother'|'alex'|'teacher'} who
 */
export function cast(who, {
  x,
  y,
  pose,
  expression = 'neutral',
  t = 0,
  scale = 1,
  mouth = 'rest',
  viseme,
  mouthOpen,
  blink,
  height,
  look = [0, 0],
  facing = 1,
  shadow = true,
} = {}) {
  const c = CHAR[who];
  const h = (height ?? c.height) * scale;
  const blinkV = blink ?? blinkAt(t + (who === 'alex' ? 0.7 : who === 'mother' ? 1.9 : 0));
  return g(
    {},
    shadow ? contactShadow(x, y, h * 0.36, 0.2) : null,
    actor({
    x,
    y,
    height: h,
    hijab: c.hijab,
    hem: c.hem,
    sleeves: c.sleeves,
    colors: c.colors,
    face: c.face,
    pose: pose || poses.idle(t),
    expression,
    blink: blinkV,
    viseme: viseme ?? mouth,
    mouthOpen: mouthOpen ?? 1,
    look,
    facing,
    }),
  );
}

/** Talking pose: one hand rises a little on the stressed syllable. */
// Bone convention: angle 0 = arm hangs straight down; +a1 swings toward +x.
// So a *left* arm (at −x) needs a NEGATIVE a1 to swing away from the body.
export const talking = (t, seed = 0) => ({
  armL: { a1: -9 + Math.sin(t * 2.2 + seed) * 4, a2: -5 + Math.sin(t * 1.7 + seed) * 3 },
  armR: { a1: 9 + Math.sin(t * 2.0 + seed + 2) * 5, a2: 5 - Math.sin(t * 1.5 + seed) * 3 },
  headTilt: Math.sin(t * 1.1) * 2.5,
});

/** Explaining pose: the near arm lifts toward the card / the board. */
export const pointing = (t, up = 1) => ({
  armL: { a1: -12, a2: -8 },
  armR: { a1: lerp(18, 58, up) + Math.sin(t * 1.6) * 3, a2: lerp(10, -18, up) },
  headTilt: -2,
});

/** One arm raised to ask a question — always the near arm, so it is never hidden. */
export const askHand = (t, up = 1) => ({
  armL: { a1: -10, a2: -6 },
  armR: { a1: lerp(20, 151, up) + Math.sin(t * 1.8) * 2, a2: lerp(10, 8, up) },
  headTilt: -4,
});

/* ---------------------------------------------------------------- dialogue -- */

/**
 * A spoken line, shown as a caption with a fade in/out.
 * `in`/`out` are local seconds; the caption is invisible outside them.
 */
export function line(t, { text, name, from = 0, to = 4, x = 190, y = 900, w = 1180, size = 40 }) {
  const a = clamp(norm(t, from, from + 0.35)) * (1 - clamp(norm(t, to - 0.3, to)));
  if (a <= 0.001) return '';
  return caption({ x, y, w, children: text, name, size, opacity: a });
}

/**
 * A performance-bound character: `performance()` wraps `track()` so a scene only
 * has to say `SARA.draw(lt)` and gets walking, gesturing, lip-synced acting.
 */
export function performance(cfg) {
  // Lip-sync to the recording, not to the caption window (see timing.mjs).
  const lines = cfg.lines?.map((ln) => {
    const speak = speakFor(ln.text);
    return speak ? { ...ln, speak } : ln;
  });
  const tr = track({ ...cfg, lines: lines ?? cfg.lines });
  return {
    track: tr,
    draw: (t, extra) => tr.render(t, cast, extra),
    at: tr.at,
  };
}

/** Fade + rise, the house move for any overlay. */
export const rise = (t, at, dur = 0.5, dist = 24) => {
  const p = clamp((t - at) / dur);
  return { opacity: ease.outCubic(p), dy: (1 - ease.outCubic(p)) * dist };
};

/* ----------------------------------------------------------------- stage ---- */

/**
 * Scrim: when a teaching object arrives, the world steps back. 0.35 keeps the
 * actors readable; 0.55 is for a card that must be read line by line.
 */
export const scrim = (opacity = 0.4, { width = 1920, height = 1080 } = {}) =>
  rect({ x: 0, y: 0, width, height, fill: '#080C12', opacity });

/** Warm window light + vignette, so every set sits in the same world. */
export function grade({ width = 1920, height = 1080, warm = 0.1, vig = 0.4 } = {}) {
  return g(
    {},
    el('defs', {}, linearGradient('gradeWarm', [[0, '#FFD9A0'], [1, '#FF6B35']], { x1: 0, y1: 0, x2: 1, y2: 1 }), vignetteDef({ width, height, id: 'stageVig', inner: 0.52 })),
    rect({ x: 0, y: 0, width, height, fill: 'url(#gradeWarm)', opacity: warm }),
    rect({ x: 0, y: 0, width, height, fill: 'url(#stageVig)', opacity: vig }),
  );
}
