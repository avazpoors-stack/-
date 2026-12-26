/**
 * metrics.mjs — real text measurement for the teaching layer.
 *
 * A deterministic renderer cannot ask a browser "how wide is this word?", and
 * guessing (0.52 × font-size × characters) is exactly what makes on-screen
 * grammar cards mis-align: the pill slides off the word it is meant to teach.
 *
 * So we read the actual font tables with opentype.js and measure advances,
 * including kerning. That gives us:
 *   - exact widths for Latin words ("does", "doesn't", "-s"),
 *   - exact substring ranges, so a highlight can sit under one word only,
 *   - a fitter that shrinks a line until it fits its card.
 *
 * Persian is shaped (letters join) by resvg at render time, so its width here
 * is only an estimate — never lay out Persian by measured advance. Anchor
 * Persian runs to the right edge with text-anchor="end" instead (see teach.mjs).
 */

import opentype from 'opentype.js';

const FILES = {
  400: 'Vazirmatn-Regular.ttf',
  500: 'Vazirmatn-Medium.ttf',
  700: 'Vazirmatn-Bold.ttf',
};

const cache = new Map();

/** Load (and cache) one weight of the project font. */
export function font(weight = 400) {
  const w = FILES[weight] ? weight : 400;
  if (!cache.has(w)) {
    const url = new URL(`../assets/fonts/${FILES[w]}`, import.meta.url);
    cache.set(w, opentype.loadSync(url.pathname));
  }
  return cache.get(w);
}

/**
 * Advance width of `text` in px.
 * @param {string} text
 * @param {{size?: number, weight?: number, tracking?: number}} opts
 */
export function measure(text, { size = 32, weight = 400, tracking = 0 } = {}) {
  const f = font(weight);
  const s = String(text ?? '');
  if (!s) return 0;
  const base = f.getAdvanceWidth(s, size, { kerning: true });
  return base + tracking * Math.max(0, s.length - 1);
}

/**
 * Width of the substring `text.slice(from, to)` — used to underline exactly one
 * word inside a sentence.
 */
export function measureRange(text, from, to, opts = {}) {
  return measure(String(text).slice(from, to), opts);
}

/** Character span of the first occurrence of `needle` in `text`. */
export function findSpan(text, needle, occ = 0) {
  const hay = String(text);
  let i = -1;
  for (let n = 0; n <= occ; n++) {
    i = hay.indexOf(needle, i + 1);
    if (i < 0) return null;
  }
  return { from: i, to: i + needle.length };
}

/**
 * Largest font size at which `text` fits `maxWidth`.
 * Returns { size, width } — never below `min`.
 */
export function fitSize(text, maxWidth, { weight = 400, maxSize = 64, minSize = 18, tracking = 0 } = {}) {
  let size = maxSize;
  while (size > minSize) {
    const w = measure(text, { size, weight, tracking });
    if (w <= maxWidth) return { size, width: w };
    size -= 1;
  }
  return { size: minSize, width: measure(text, { size: minSize, weight, tracking }) };
}

/**
 * Greedy wrap into lines that fit `maxWidth`, measuring each candidate.
 * Pure Latin wrapping — Persian lines are short and authored by hand.
 */
export function wrapMeasure(text, maxWidth, opts = {}) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (measure(next, opts) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
