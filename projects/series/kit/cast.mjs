/**
 * cast.mjs — the season's eight people, in one place.
 *
 * Episode 3 was shot from a four-character copy of this file; the season needs
 * seven bodies on screen plus a narrator who has none. Every colour here comes
 * from docs/series/voices.md §1–8 and is copied from the pilot unchanged, so
 * Sara in the pilot and Sara in episode 1 are the same hex values, not two
 * people who resemble each other.
 *
 * The costume rule from the bible: two outfits each (home / outside). `home`
 * swaps the scarf palette and drops the bag; nothing else moves.
 */

import { g, rect, ellipse, path, circle, xform } from '#studio/svg.mjs';
import { contactShadow } from '#studio/sets.mjs';
import { actor, poses, blinkAt } from '#studio/rig.mjs';

export const CHAR = {
  sara: {
    name: 'سارا', hijab: 'scarf', hem: 'tunic', sleeves: 'long', height: 660,
    colors: { shirt: '#2F7D74', shirtDark: '#256057', pants: '#232430', skin: '#F0C39C', scarf: '#F2A93B', scarfDark: '#C98A28' },
    face: { eyeGap: 1.02, eyeSize: 1.1, mouthWidth: 0.94 },
    props: ['pencil'], mood: 'neutral',
    home: { scarf: '#F2A93B', scarfDark: '#C98A28' },
  },
  alex: {
    name: 'الکس', hijab: 'none', hem: 'top', sleeves: 'short', height: 640,
    colors: { shirt: '#FF6B35', shirtDark: '#C74E20', pants: '#2F4A6B', skin: '#F4CBA6', hair: '#7A4B22' },
    face: { eyeGap: 1.06, eyeSize: 0.98 },
    props: ['backpack'], mood: 'happy',
    home: {},
  },
  mother: {
    name: 'مادر', hijab: 'scarf', hem: 'tunic', sleeves: 'long', height: 720,
    colors: { shirt: '#8C5A7B', shirtDark: '#6E4462', pants: '#232430', skin: '#E8B98F', scarf: '#6B4A72', scarfDark: '#523756' },
    face: { eyeGap: 0.94, eyeSize: 0.88, mouthWidth: 1.06, eyeDrop: 1.12 },
    props: ['apron'], mood: 'neutral',
    home: {},
  },
  teacher: {
    name: 'آموزگار', hijab: 'scarf', hem: 'tunic', sleeves: 'long', height: 740,
    colors: { shirt: '#3E4C7A', shirtDark: '#2F3A5C', pants: '#2A2A33', skin: '#EFC49E', scarf: '#FFB800', scarfDark: '#C98F00' },
    face: { eyeGap: 1.0, eyeSize: 0.94 },
    props: [], mood: 'neutral',
    home: {},
  },
  // رضا — tall and quiet; the shirt is the only saturated thing about him
  reza: {
    name: 'رضا', hijab: 'none', hem: 'top', sleeves: 'short', height: 700,
    colors: { shirt: '#3F6FA8', shirtDark: '#2F5480', pants: '#2B3242', skin: '#F0C39C', hair: '#4A3524' },
    face: { eyeGap: 1.0, eyeSize: 0.92, mouthWidth: 1.04 },
    props: ['bag'], mood: 'neutral', height: 720,
    home: {},
  },
  // خانم رضایی — the same person at two counters: hotel desk, then information desk
  rezaei: {
    name: 'خانم رضایی', hijab: 'scarf', hem: 'tunic', sleeves: 'long', height: 700,
    colors: { shirt: '#7E8794', shirtDark: '#606874', pants: '#2E333B', skin: '#EFC7A2', scarf: '#5A6470', scarfDark: '#434B55' },
    face: { eyeGap: 0.96, eyeSize: 1.0, eyeDrop: 1.06 },
    props: ['badge'], mood: 'neutral', height: 690,
    home: {},
  },
  // مادربزرگ — the chador, the smaller build, and the only person who leans
  grandmother: {
    name: 'مادربزرگ', hijab: 'chador', hem: 'coat', sleeves: 'long', height: 600,
    colors: { shirt: '#6E5A7A', shirtDark: '#54445E', pants: '#3A3440', skin: '#E9BE96', hair: '#B4AEA8', scarf: '#7A5C6E', scarfDark: '#5C4354' },
    face: { eyeGap: 0.92, eyeSize: 0.86, mouthWidth: 0.98, eyeDrop: 1.2 },
    props: ['floral', 'aged', 'glasses', 'stoop'], mood: 'happy', height: 560,
    home: {},
  },
};

/** Characters with a body. The narrator is deliberately absent. */
export const BODIES = Object.keys(CHAR);

/**
 * Draw one of them.
 * @param {'sara'|'alex'|'mother'|'teacher'|'reza'|'rezaei'|'grandmother'} who
 */
export function cast(who, {
  x, y, pose, expression = 'neutral', t = 0, scale = 1, mouth = 'rest',
  viseme, mouthOpen, blink, height, look = [0, 0], facing = 1, shadow = true, outfit = 'out',
} = {}) {
  const c = CHAR[who];
  if (!c) throw new Error(`unknown character «${who}» — the cast is ${BODIES.join(', ')}`);
  const h = (height ?? c.height) * scale;
  const colors = { ...c.colors, ...(outfit === 'home' ? c.home : {}) };
  const props = c.props || [];
  const stoop = props.includes('stoop') ? 2.6 : 0;
  return g(
    {},
    shadow ? contactShadow(x, y, h * 0.36, 0.2) : null,
    actor({
      x, y, height: h,
      hijab: c.hijab, hem: c.hem, sleeves: c.sleeves,
      colors, face: c.face,
      pose: pose || poses.idle(t),
      expression: expression ?? c.mood ?? 'neutral',
      blink: blink ?? blinkAt(t + (who === 'alex' ? 0.7 : who === 'mother' ? 1.9 : who === 'rezaei' ? 1.3 : 0.4)),
      viseme: viseme ?? mouth,
      mouthOpen: mouthOpen ?? 1,
      look, facing,
    }),
    propsLayer({ props, x, y, h, facing, colors }),
  );
}

/**
 * What a character wears or carries, drawn on top of the rig. These are the
 * details that make the sheet readable at a glance and that no two people
 * share: Sara's pencil, Alex's falling backpack strap, Mother's apron, Mrs
 * Rezaei's name badge, Grandmother's glasses.
 */
function propsLayer({ props, x, y, h, facing, colors }) {
  if (!props?.length) return null;
  const r = h * 0.1;
  const headCY = y - h * 0.874;
  const f = facing;
  const out = [];

  if (props.includes('floral')) {
    const dots = [
      [-0.09, -0.52], [-0.03, -0.58], [0.05, -0.5], [0.09, -0.44], [-0.06, -0.41],
      [0.02, -0.36], [-0.1, -0.34], [0.07, -0.3], [-0.02, -0.26], [0.1, -0.22],
    ];
    out.push(
      dots.map(([dx, dy], i) =>
        circle({ cx: x + h * dx, cy: y + h * dy, r: h * 0.0085, fill: i % 3 === 0 ? '#C9A7B8' : '#9C7C8C', opacity: 0.85 }),
      ),
      // a plain white hem, the way a chador is actually worn
      path(`M ${x - h * 0.095} ${y - h * 0.085} L ${x + h * 0.095} ${y - h * 0.085}`,
        { fill: 'none', stroke: '#EDE3EA', strokeWidth: h * 0.006, opacity: 0.75 }),
    );
  }

  if (props.includes('aged')) {
    // two short lines at the eye corners and one at the mouth: enough to read
    // as age in this flat style, not enough to become a caricature
    out.push(
      [-1, 1].map((s) =>
        path(`M ${x + s * r * 0.72} ${headCY + r * 0.06} L ${x + s * r * 0.86} ${headCY + r * 0.20}`,
          { fill: 'none', stroke: '#C79C78', strokeWidth: r * 0.035, strokeLinecap: 'round', opacity: 0.8 }),
      ),
      path(`M ${x - r * 0.2} ${headCY + r * 0.52} Q ${x} ${headCY + r * 0.62} ${x + r * 0.2} ${headCY + r * 0.52}`,
        { fill: 'none', stroke: '#C79C78', strokeWidth: r * 0.03, strokeLinecap: 'round', opacity: 0.6 }),
    );
  }

  if (props.includes('glasses')) {
    out.push(
      [-1, 1].map((s) =>
        ellipse({ cx: x + s * r * 0.34 * f, cy: headCY + r * 0.02, rx: r * 0.26, ry: r * 0.21, fill: 'none', stroke: '#5B5049', strokeWidth: r * 0.055 }),
      ),
      path(`M ${x - r * 0.08 * f} ${headCY + r * 0.02} L ${x + r * 0.08 * f} ${headCY + r * 0.02}`, { fill: 'none', stroke: '#5B5049', strokeWidth: r * 0.045 }),
      path(`M ${x - r * 0.6 * f} ${headCY} L ${x - r * 1.02 * f} ${headCY - r * 0.16}`, { fill: 'none', stroke: '#5B5049', strokeWidth: r * 0.045, strokeLinecap: 'round' }),
      path(`M ${x + r * 0.6 * f} ${headCY} L ${x + r * 1.02 * f} ${headCY - r * 0.16}`, { fill: 'none', stroke: '#5B5049', strokeWidth: r * 0.045, strokeLinecap: 'round' }),
    );
  }

  if (props.includes('pencil')) {
    out.push(
      xform({ x: x + r * 0.86 * f, y: headCY - r * 0.34, rotate: 16 * f, origin: [0, 0] },
        g({},
          rect({ x: -r * 0.05, y: -r * 0.5, width: r * 0.1, height: r * 0.86, rx: r * 0.03, fill: '#F2C14E' }),
          path(`M ${-r * 0.05} ${-r * 0.5} L 0 ${-r * 0.68} L ${r * 0.05} ${-r * 0.5} Z`, { fill: '#3B3B3B' }),
        ),
      ),
    );
  }

  if (props.includes('badge')) {
    out.push(
      g({},
        rect({ x: x - h * 0.028, y: y - h * 0.66, width: h * 0.056, height: h * 0.075, rx: h * 0.008, fill: '#F6F3EC' }),
        rect({ x: x - h * 0.028, y: y - h * 0.66, width: h * 0.056, height: h * 0.022, rx: h * 0.006, fill: '#3E4C7A' }),
        rect({ x: x - h * 0.016, y: y - h * 0.616, width: h * 0.032, height: h * 0.006, rx: h * 0.003, fill: '#8A8F98' }),
        rect({ x: x - h * 0.016, y: y - h * 0.604, width: h * 0.022, height: h * 0.005, rx: h * 0.0025, fill: '#8A8F98' }),
      ),
    );
  }

  if (props.includes('apron')) {
    out.push(
      path(
        `M ${x - h * 0.085} ${y - h * 0.68} L ${x + h * 0.085} ${y - h * 0.68} L ${x + h * 0.10} ${y - h * 0.40} L ${x - h * 0.10} ${y - h * 0.40} Z`,
        { fill: '#F3E8D6', opacity: 0.95 },
      ),
      path(`M ${x - h * 0.085} ${y - h * 0.68} L ${x - h * 0.03} ${y - h * 0.735}`, { fill: 'none', stroke: '#F3E8D6', strokeWidth: h * 0.012 }),
      path(`M ${x + h * 0.085} ${y - h * 0.68} L ${x + h * 0.03} ${y - h * 0.735}`, { fill: 'none', stroke: '#F3E8D6', strokeWidth: h * 0.012 }),
      rect({ x: x - h * 0.05, y: y - h * 0.53, width: h * 0.10, height: h * 0.008, rx: h * 0.004, fill: '#D9C7AE' }),
    );
  }

  if (props.includes('backpack')) {
    out.push(
      path(`M ${x - h * 0.055 * f} ${y - h * 0.78} Q ${x + h * 0.06 * f} ${y - h * 0.60} ${x - h * 0.01 * f} ${y - h * 0.40}`,
        { fill: 'none', stroke: '#3A4A5E', strokeWidth: h * 0.022, strokeLinecap: 'round' }),
      rect({ x: x + h * 0.075 * f - h * 0.02, y: y - h * 0.52, width: h * 0.04, height: h * 0.05, rx: h * 0.008, fill: '#3A4A5E' }),
    );
  }

  if (props.includes('bag')) {
    out.push(
      // one strap over the near shoulder, bag hanging behind the hip
      path(`M ${x + h * 0.045} ${y - h * 0.775} Q ${x + h * 0.075} ${y - h * 0.66} ${x + h * 0.062} ${y - h * 0.52}`,
        { fill: 'none', stroke: '#243247', strokeWidth: h * 0.016, strokeLinecap: 'round' }),
      rect({ x: x + h * 0.028, y: y - h * 0.53, width: h * 0.072, height: h * 0.085, rx: h * 0.014, fill: '#5A4633' }),
      rect({ x: x + h * 0.028, y: y - h * 0.53, width: h * 0.072, height: h * 0.022, rx: h * 0.01, fill: '#463322' }),
    );
  }

  return g({}, out);
}

/** Standing still, breathing, one hand up — good enough for a design sheet. */
export const sheetPose = (t, seed = 0) => ({
  armL: { a1: -8 + Math.sin(t * 1.6 + seed) * 3, a2: -6 },
  armR: { a1: 8 + Math.sin(t * 1.4 + seed + 1) * 3, a2: 6 },
  headTilt: Math.sin(t * 0.9 + seed) * 1.6,
  lean: 0,
});
