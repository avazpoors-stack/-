/**
 * time.mjs — timing, easing and deterministic noise.
 *
 * Everything here is a pure function of its arguments: the same frame index must
 * always produce the same pixels. Never call Math.random() inside a scene.
 */

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
/** Normalise v from [a,b] to [0,1] and clamp. */
export const norm = (v, a, b) => (a === b ? 0 : clamp((v - a) / (b - a)));
export const smoothstep = (t) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, t) => lerp(a, b, clamp(t));
export const round = (v, d = 2) => Number(v.toFixed(d));

/* ------------------------------------------------------------------ easings */
/* Named after CSS/cubic-bezier vocabulary so a director's note like
   "ease-out, no bounce" maps to one function.                              */

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inQuart: (t) => t * t * t * t,
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  inExpo: (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: (t) => Math.sin((t * Math.PI) / 2),
  /** Overshoots then settles — "snap" for logos, cards, CTA buttons. */
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
  outElastic: (t) =>
    t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  outBounce: (t) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

/** Resolve an easing name or function. */
export const easing = (e) => (typeof e === 'function' ? e : ease[e] || ease.outCubic);

/**
 * Damped spring, normalised to 0..1 at rest.
 * Use for organic secondary motion (head bob, cloth, camera settle).
 * `damping` 26 is a light settle; 14 gives visible bounce (use sparingly).
 */
export function spring(t, { from = 0, to = 1, stiffness = 170, damping = 26, mass = 1, velocity = 0 } = {}) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  let x;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const A = 1;
    x = Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  } else {
    x = (1 + w0 * t) * Math.exp(-w0 * t);
  }
  const settled = 1 - x; // 0 at t=0, →1 at rest
  return from + (to - from) * clamp(settled + velocity * 0);
}

/**
 * Tween a value across a time window.
 * tween(t, { from, to, start: 1, end: 2, ease: 'outCubic' })
 */
export function tween(t, { from = 0, to = 1, start = 0, end = 1, ease: e = 'outCubic' } = {}) {
  if (end === start) return t >= start ? to : from;
  const p = norm(t, start, end);
  return lerp(from, to, easing(e)(p));
}

/** Keyframes: [[time, value, easeName?], ...] — linear between stops. */
export function keyframes(t, frames, { ease: defaultEase = 'inOutCubic' } = {}) {
  if (!frames.length) return 0;
  if (t <= frames[0][0]) return frames[0][1];
  const last = frames[frames.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < frames.length - 1; i++) {
    const [t0, v0] = frames[i];
    const [t1, v1, e] = frames[i + 1];
    if (t >= t0 && t <= t1) {
      const p = norm(t, t0, t1);
      return lerp(v0, v1, easing(e || defaultEase)(p));
    }
  }
  return last[1];
}

/** Stagger index → start time (frames or seconds, your choice). */
export const stagger = (i, { each = 2, from = 0 } = {}) => from + i * each;

/** Frame ↔ time helpers (fps lives in the scene, not in the frame). */
export const frameToTime = (frame, fps) => frame / fps;
export const timeToFrame = (t, fps) => Math.round(t * fps);

/** Pick the shot that owns time t (shots are [{id, from, to, draw}]). */
export function shotAt(shots, t) {
  return shots.find((s) => t >= s.from && t < s.to) || shots[shots.length - 1];
}

/* ----------------------------------------------------- deterministic random */

/** Mulberry32 — small, fast, seedable. Same seed ⇒ same frames, forever. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** 1-D value noise for organic drift (hair, cloth, handheld camera). */
export function noise1(x, seed = 7) {
  const i = Math.floor(x);
  const f = x - i;
  const r = (n) => rng(seed + n * 374761393)();
  const a = r(i);
  const b = r(i + 1);
  return lerp(a, b, smoothstep(f));
}

/** Breathing/bob oscillator: 0 → 1 → 0, one cycle per `period` seconds. */
export const breathe = (t, period = 3.2, phase = 0) => (Math.sin((t / period) * Math.PI * 2 + phase) + 1) / 2;

/** Damped wobble that decays after a hit — used for impacts and landings. */
export const impact = (t, { at = 0, decay = 6, freq = 6 } = {}) => {
  const dt = t - at;
  if (dt < 0) return 0;
  return Math.exp(-decay * dt) * Math.sin(freq * Math.PI * 2 * dt);
};
