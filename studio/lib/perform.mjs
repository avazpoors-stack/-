/**
 * perform.mjs — the Performance engine: characters that act, not cut-outs that
 * slide.
 *
 * A shot in this studio is a pure function of time, so "performance" cannot mean
 * a state machine that remembers where the arm was. Instead every character owns
 * a *track*: a declarative description of what happens and when, which is then
 * sampled at time `t`. Three layers are mixed on every frame:
 *
 *   1. BASE     — idle breathing, or a walk cycle if the character is moving
 *   2. GESTURE  — weighted targets ("raise hand", "stir", "point", "shrug")
 *   3. FACE     — expression, gaze, blink, and lip-sync from the spoken line
 *
 * Because the layers are additive and every envelope is a pure function of `t`,
 * you can scrub to any frame and the character is exactly where they should be —
 * no simulation, no keyframe cache, no drift between renders.
 *
 *   const sara = track({
 *     style: 'sara', y: 1010,
 *     walk: [{ at: 0, dur: 3.2, fromX: -220, toX: 780 }],
 *     lines: [{ at: 6.4, to: 12.2, text: 'خانه‌ی ما بوی سنبل دارد.' }],
 *     gestures: [{ at: 8.2, dur: 1.4, type: 'present' }],
 *     looks: [{ at: 5, to: [0.6, 0] }],
 *   });
 *   // inside draw(t):
 *   sara.render(t)
 */

import { clamp, lerp, ease, smoothstep, norm } from './time.mjs';
import { poses, blinkAt } from './rig.mjs';

/* ------------------------------------------------------------------ speech --- */

/**
 * Persian letters → the ten mouth shapes the rig can draw.
 * This is not phonology; it is *readability*: the audience must see the mouth
 * working in step with the voice. A rough map beats a still face every time.
 */
// Written with \u escapes on purpose: combining marks (fatha, kasra, damma…)
// cannot be used as object keys in source, they attach to the next character.
const FA_VISEME = {
  '\u0627': 'A', // ا
  '\u0622': 'A', // آ
  '\u0623': 'A', // أ
  '\u0625': 'A', // إ
  '\u0649': 'A', // ى
  '\u0648': 'U', // و
  '\u0624': 'U', // ؤ
  '\u06CC': 'I', // ی
  '\u064A': 'I', // ي
  '\u0628': 'M', // ب
  '\u067E': 'M', // پ
  '\u0645': 'M', // م
  '\u0641': 'F', // ف
  '\u06A4': 'F', // ڤ
  '\u0633': 'S', // س
  '\u0635': 'S', // ص
  '\u062B': 'S', // ث
  '\u0634': 'S', // ش
  '\u0632': 'S', // ز
  '\u0698': 'S', // ژ
  '\u0630': 'S', // ذ
  '\u0636': 'S', // ض
  '\u0638': 'S', // ظ
  '\u062C': 'S', // ج
  '\u0686': 'S', // چ
  '\u06A9': 'S', // ک
  '\u06AF': 'S', // گ
  '\u0642': 'S', // ق
  '\u062A': 'S', // ت
  '\u062F': 'S', // د
  '\u0637': 'S', // ط
  '\u0644': 'L', // ل
  '\u0631': 'L', // ر
  '\u0646': 'L', // ن
  '\u0647': 'L', // ه
  '\u062D': 'L', // ح
  '\u062E': 'L', // خ
  '\u0639': 'L', // ع
  '\u063A': 'L', // غ
  ' ': '_',
  '\u200C': '_', // ZWNJ
  '\u060C': '_', // ،
  '.': '_',
  '\u061F': '_', // ؟
  '!': '_',
};

const EN_VISEME = {
  a: 'A', e: 'E', i: 'I', o: 'O', u: 'U', y: 'I',
  m: 'M', b: 'M', p: 'M',
  f: 'F', v: 'F',
  s: 'S', z: 'S', c: 'S', k: 'S', g: 'S', j: 'S', x: 'S',
  l: 'L', r: 'L', n: 'L', w: 'U', q: 'S', h: 'L',
  "'": '', '’': '', ' ': '_', ',': '_', '.': '_', '?': '_', '!': '_',
};

const VOWEL = new Set(['A', 'E', 'I', 'O', 'U']);

/**
 * Turn a line of text into a timed viseme track.
 * Vowels are held longer, consonants shorter, and anything under two frames is
 * merged — a mouth that changes every frame reads as noise, not speech.
 *
 * @returns {{v: string, at: number, to: number}[]} absolute seconds
 */
export function lipSync(text, { at = 0, to = 1, lead = 0.08, tail = 0.12, fps = 24, land = 'fa' } = {}) {
  const map = land === 'en' ? EN_VISEME : FA_VISEME;
  // diacritics are dropped: they change the vowel, not the mouth shape
  const chars = String(text || '').replace(/[\u064B-\u0652\u0670]/g, '');
  const units = [];
  for (const ch of chars) {
    const low = ch.toLowerCase();
    const v = map[ch] ?? map[low] ?? '';
    if (!v) continue;
    if (v === '_') {
      units.push({ v: '_', w: 0.9 });
    } else {
      units.push({ v, w: VOWEL.has(v) ? 1.5 : 1 });
    }
  }
  if (!units.length) return [];

  const span = Math.max(0.2, to - at - lead - tail);
  const total = units.reduce((a, u) => a + u.w, 0);
  const minFrame = 2 / fps; // never shorter than 2 frames
  let t = at + lead;
  const out = [];
  for (let i = 0; i < units.length; i++) {
    let d = (units[i].w / total) * span;
    // merge with the next unit while it is too short to read
    while (d < minFrame && i + 1 < units.length) {
      i++;
      d += (units[i].w / total) * span;
    }
    const v = units[i].v === '_' ? 'rest' : units[i].v;
    out.push({ v, at: t, to: t + Math.max(d, minFrame * 0.5) });
    t += d;
  }
  return out;
}

/** Which viseme is being spoken at `t`, or 'rest'. */
export function visemeAt(track, t) {
  for (const s of track) {
    if (t >= s.at && t < s.to) return s.v;
  }
  return 'rest';
}

/* ---------------------------------------------------------------- gestures --- */

/**
 * Gesture library. Each returns a *target pose* (same shape the rig accepts).
 * `t` inside the gesture is 0..1 progress, so a gesture can breathe or oscillate.
 */
export const GESTURES = {
  idle: () => ({}),

  /** Near hand up, palm out, small oscillation — greeting. */
  wave: (p) => ({
    armR: { a1: lerp(24, 148, ease.outCubic(clamp(p * 3))), a2: lerp(8, -6 + Math.sin(p * 26) * 14, clamp(p * 3)) },
    headTilt: -3 * clamp(p * 3),
  }),

  /** Hand up and held — asking to speak. */
  raise: (p) => ({
    armR: { a1: lerp(20, 149, ease.outBack(clamp(p * 2.6), 1.2)), a2: lerp(8, 6, clamp(p * 2)) },
    headTilt: -4 * clamp(p * 2),
  }),

  /** Arm comes back down. */
  lower: (p) => ({
    armR: { a1: lerp(149, 10, ease.inOutCubic(clamp(p * 1.6))), a2: lerp(6, 6, clamp(p * 1.6)) },
    headTilt: -4 + 4 * clamp(p * 1.6),
  }),

  /** Forearm toward the board / a card: upper arm out, elbow opens forward. */
  point: (p) => ({
    armR: { a1: lerp(12, 62, ease.outCubic(clamp(p * 3))), a2: lerp(6, -14 + Math.sin(p * 12) * 4, clamp(p * 3)) },
    headTilt: -2,
  }),

  /** Both hands forward at waist height, palms up — showing what is on the table. */
  present: (p) => {
    const a = ease.outCubic(clamp(p * 2.4));
    return {
      armL: { a1: lerp(-8, -13, a), a2: lerp(16, 43, a) },
      armR: { a1: lerp(8, 13, a), a2: lerp(-16, -43, a) },
      headTilt: 3 * a,
    };
  },

  /** Stirring a pot: the forearm circles, the upper arm holds. */
  stir: (p) => {
    const c = Math.cos(p * Math.PI * 6);
    const s = Math.sin(p * Math.PI * 6);
    return {
      armR: { a1: 28 + c * 4, a2: 10 + s * 9 },
      armL: { a1: -14, a2: 10 },
      headTilt: 4,
    };
  },

  /** Reach up-left for something on a shelf. */
  reach: (p) => ({
    armL: { a1: lerp(-9, -104, ease.outCubic(clamp(p * 2.2))), a2: lerp(-5, 14, clamp(p * 2.2)) },
    armR: { a1: 10, a2: 6 },
    headTilt: -6,
  }),

  /** Carry something two-handed at chest height, close to the body. */
  carry: (p) => ({
    armL: { a1: -16, a2: 66 },
    armR: { a1: 16, a2: -66 },
    headTilt: 3,
  }),

  /** Shoulders up, palms up — "I don't know". */
  shrug: (p) => {
    const a = Math.sin(clamp(p) * Math.PI);
    return {
      armL: { a1: -9 - 20 * a, a2: -5 + 46 * a },
      armR: { a1: 9 + 20 * a, a2: 5 - 46 * a },
      headTilt: -5 * a,
      bob: -4 * a,
    };
  },

  /** Hand to the chin — thinking. */
  think: (p) => ({
    armR: { a1: lerp(8, 22, ease.outCubic(clamp(p * 3))), a2: lerp(-16, -122, clamp(p * 3)) },
    headTilt: 5,
  }),

  /** Head nod, no arms. */
  nod: (p) => ({ headTilt: Math.sin(clamp(p) * Math.PI * 2) * 7, bob: Math.sin(clamp(p) * Math.PI * 2) * 3 }),

  /** Lean in toward another character. */
  lean: (p) => ({ lean: 7 * Math.sin(clamp(p) * Math.PI), headTilt: 4 * Math.sin(clamp(p) * Math.PI) }),

  /** Both hands dip to the table and come back up with something. */
  pickup: (p) => {
    const down = Math.sin(clamp(p) * Math.PI);
    return {
      armL: { a1: -14, a2: 24 + 46 * down },
      armR: { a1: 14, a2: -24 - 46 * down },
      headTilt: 7 * down,
      bob: 6 * down,
    };
  },

  /** Clap: hands together twice. */
  clap: (p) => {
    const a = Math.abs(Math.sin(clamp(p) * Math.PI * 2));
    return {
      armL: { a1: -18, a2: 62 - 12 * a },
      armR: { a1: 18, a2: -62 + 12 * a },
      bob: -2 * a,
    };
  },
};

/* ------------------------------------------------------------------- track --- */

const BASE_ARMS = { armL: { a1: -9, a2: -5 }, armR: { a1: 9, a2: 5 } };

/**
 * Build a character track.
 *
 * @param {object} o
 * @param {string} o.style        key in the project cast (sara, mother, …)
 * @param {number} o.y            floor line for the feet
 * @param {number} [o.x]          starting screen x
 * @param {Array}  [o.walk]       {at, dur, fromX, toX, fromY?, toY?, ease?}
 * @param {Array}  [o.lines]      {at, to, text, land?, visemes?, speak?}
 * @param {Array}  [o.gestures]   {at, dur, type, amount?, fade?}
 * @param {Array}  [o.looks]      {at, to: [x, y], hold?}
 * @param {Array}  [o.moods]      {at, type, hold?}
 * @param {Array}  [o.steps]      {at, dx, dur}  small weight-shift steps in place
 * @param {number} [o.height]     override rig height
 * @param {number} [o.scale]
 * @param {number} [o.opacity]
 */
export function track(o = {}) {
  const {
    style,
    x = 0,
    y = 1000,
    height,
    scale = 1,
    walk = [],
    lines = [],
    gestures = [],
    looks = [],
    moods = [],
    steps = [],
    seed = 1,
    land = 'fa',
  } = o;

  const starts = walk.length ? Math.min(...walk.map((w) => w.at)) : 0;
  const startX = walk.length ? walk.reduce((acc, w) => (w.at === starts ? w.fromX : acc), x) : x;

  // pre-compute lip-sync once — it is deterministic, and doing it per frame would
  // rebuild the same table 24 times a second for every character.
  // `speak` (seconds the recorded line actually lasts) wins when present: the
  // caption may stay up for the reader, the mouth must stop with the sound.
  const mouths = lines.map((ln) => {
    const to = ln.speak ? ln.at + ln.speak : ln.to;
    return { at: ln.at, to, track: lipSync(ln.text, { at: ln.at, to, land: ln.land || land, fps: 24 }) };
  });

  function position(t) {
    let px = startX;
    let py = y;
    let moving = 0;
    let facing = 1;
    for (const w of walk) {
      const p = clamp((t - w.at) / w.dur);
      if (t < w.at) continue;
      const e = ease[w.ease || 'inOutCubic'](p);
      if (p >= 1) {
        px = w.toX;
        if (w.toY !== undefined) py = w.toY;
        facing = w.toX >= w.fromX ? 1 : -1;
      } else {
        px = lerp(w.fromX, w.toX, e);
        if (w.fromY !== undefined || w.toY !== undefined) py = lerp(w.fromY ?? y, w.toY ?? y, e);
        moving = 1;
        facing = w.toX >= w.fromX ? 1 : -1;
      }
    }
    // in-place weight shifts (a step without travelling)
    for (const s of steps) {
      const p = clamp((t - s.at) / (s.dur || 0.6));
      if (p > 0 && p < 1) px += Math.sin(p * Math.PI) * (s.dx || 0);
    }
    return { x: px, y: py, moving, facing };
  }

  function basePose(t, pos) {
    if (pos.moving > 0) {
      // walk phase advances with distance travelled, not with time, so the feet
      // never skate: 0.62 strides per 100 px is tuned for this rig's proportions.
      const dist = Math.abs(pos.x - startX);
      const phase = dist / 168;
      return { ...poses.walk(phase), armL: { a1: -4, a2: 14 }, armR: { a1: 4, a2: -14 } };
    }
    return poses.idle(t + seed * 0.37);
  }

  function blend(t, base, pos) {
    const pose = { ...BASE_ARMS, ...base };
    let headTilt = pose.headTilt || 0;
    let lean = pose.lean || 0;
    let bob = pose.bob || 0;

    for (const g of gestures) {
      const fade = g.fade ?? 0.28;
      const p = (t - g.at) / g.dur;
      if (p < -0.001 || p > 1.001) continue;
      // envelope: fade in, hold, fade out — so gestures never pop
      const env = Math.min(clamp(p / (fade / g.dur)), clamp((1 - p) / (fade / g.dur)), 1);
      const fn = GESTURES[g.type];
      if (!fn) continue;
      const target = fn(clamp(p), t);
      const amt = (g.amount ?? 1) * env;
      for (const key of ['armL', 'armR']) {
        if (!target[key]) continue;
        pose[key] = {
          a1: lerp(pose[key]?.a1 ?? 0, target[key].a1, amt),
          a2: lerp(pose[key]?.a2 ?? 0, target[key].a2, amt),
        };
      }
      if (target.headTilt !== undefined) headTilt = lerp(headTilt, target.headTilt, amt);
      if (target.lean !== undefined) lean = lerp(lean, target.lean, amt);
      if (target.bob !== undefined) bob = lerp(bob, target.bob, amt);
    }

    // arms swing a little against a walk, so the body is never rigid
    if (pos.moving) {
      const swing = Math.sin(t * 6.2) * 6;
      pose.armL = { a1: (pose.armL?.a1 ?? -9) + swing, a2: pose.armL?.a2 ?? -6 };
      pose.armR = { a1: (pose.armR?.a1 ?? 9) - swing, a2: pose.armR?.a2 ?? 6 };
    }

    pose.headTilt = headTilt + Math.sin(t * 0.9 + seed) * 1.6;
    pose.lean = lean;
    pose.bob = bob + Math.sin(t * 1.6 + seed) * (pos.moving ? 1 : 2.2);
    return pose;
  }

  function expression(t) {
    let current = 'neutral';
    for (const m of moods) if (t >= m.at) current = m.type;
    return current;
  }

  function gaze(t) {
    let look = [0, 0];
    for (const l of looks) {
      if (t < l.at) continue;
      const hold = l.hold ?? 2.6;
      const p = clamp((t - l.at) / 0.5) * (1 - clamp((t - l.at - hold) / 0.5));
      look = [lerp(look[0], l.to[0], p), lerp(look[1], l.to[1], p)];
    }
    return look;
  }

  function mouth(t) {
    let v = 'rest';
    let open = 1;
    for (const m of mouths) {
      if (t < m.at - 0.05 || t > m.to + 0.25) continue;
      v = visemeAt(m.track, t);
      // jaw drops more on open vowels, barely on closed ones
      open = v === 'A' || v === 'O' ? 1.15 : v === 'M' ? 0.35 : v === 'rest' ? 0.6 : 0.8;
    }
    return { viseme: v, mouthOpen: open };
  }

  return {
    style,
    height,
    scale,
    position,
    /** Draw this character at time `t` using the project's `cast()`. */
    render(t, cast, extra = {}) {
      const pos = position(t);
      const base = basePose(t, pos);
      const pose = blend(t, base, pos);
      const { viseme, mouthOpen } = mouth(t);
      return cast(style, {
        x: pos.x,
        y: pos.y,
        pose,
        expression: expression(t),
        viseme,
        mouthOpen,
        blink: blinkAt(t + seed * 1.3),
        look: gaze(t),
        facing: pos.facing,
        height,
        scale,
        ...extra,
      });
    },
    /** Where the character is at `t` — useful for staging a prop into their hands. */
    at: position,
  };
}
