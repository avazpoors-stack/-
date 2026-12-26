/**
 * svg.mjs — tiny SVG builder tuned for animation.
 *
 * A scene's draw() returns an SVG *fragment* string; the renderer wraps it in a
 * document with the scene's viewBox. Keep numbers rounded (round()) to avoid
 * re-rasterising on sub-pixel noise, and never emit NaN: NaN makes resvg throw
 * and kills the whole render mid-shot.
 */

import { round } from './time.mjs';

const ATTR_MAP = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  strokeOpacity: 'stroke-opacity',
  fillOpacity: 'fill-opacity',
  fillRule: 'fill-rule',
  fontSize: 'font-size',
  fontFamily: 'font-family',
  fontWeight: 'font-weight',
  fontStyle: 'font-style',
  letterSpacing: 'letter-spacing',
  textAnchor: 'text-anchor',
  dominantBaseline: 'dominant-baseline',
  mixBlendMode: 'mix-blend-mode',
  clipPath: 'clip-path',
  stopColor: 'stop-color',
  stopOpacity: 'stop-opacity',
  floodColor: 'flood-color',
  floodOpacity: 'flood-opacity',
  stdDeviation: 'stdDeviation',
  filterUnits: 'filterUnits',
  clipPathUnits: 'clipPathUnits',
};

const escapeText = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function num(v) {
  if (typeof v !== 'number') return v;
  if (!Number.isFinite(v)) throw new Error(`svg: non-finite attribute value ${v}`);
  return round(v, 2);
}

/** Serialise an attribute object. null/undefined/false are dropped. */
export function attrs(obj = {}) {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined || v === false || v === '') continue;
    const name = ATTR_MAP[k] || k;
    out.push(`${name}="${num(v)}"`);
  }
  return out.length ? ' ' + out.join(' ') : '';
}

/** Raw element. Children may be strings, arrays or falsy values. */
export function el(tag, a = {}, ...children) {
  const kids = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== '');
  if (!kids.length) return `<${tag}${attrs(a)}/>`;
  return `<${tag}${attrs(a)}>${kids.join('')}</${tag}>`;
}

export const g = (a, ...children) => el('g', a, ...children);
export const rect = (a) => el('rect', a);
export const circle = (a) => el('circle', a);
export const ellipse = (a) => el('ellipse', a);
export const line = (a) => el('line', a);
export const path = (d, a = {}) => el('path', { d, ...a }, null);
export const poly = (points, a = {}) => el('polygon', { points: points.map((p) => p.join(',')).join(' '), ...a });

/* --------------------------------------------------------------------- text */

/**
 * Persian/Arabic text. resvg shapes Arabic script with harfbuzz (joining +
 * RTL) as long as a font that contains the glyphs is registered, so:
 *  - always pass `direction: 'rtl'` for Persian copy,
 *  - keep one text element per line (no manual letter re-ordering),
 *  - use \u200c (ZWNJ) inside words like «می‌سازی» — it is a real glyph.
 */
export function text({
  x,
  y,
  size = 32,
  weight = 400,
  fill = '#fff',
  anchor = 'middle',
  rtl = true,
  family = 'Vazirmatn',
  opacity,
  letterSpacing,
  stroke,
  strokeWidth,
  baseline,
  children,
}) {
  return el(
    'text',
    {
      x,
      y,
      fontSize: size,
      fontWeight: weight,
      fontFamily: family,
      fill,
      textAnchor: anchor,
      direction: rtl ? 'rtl' : 'ltr',
      opacity,
      letterSpacing,
      stroke,
      strokeWidth,
      dominantBaseline: baseline,
      'xml:lang': rtl ? 'fa' : 'en',
    },
    escapeText(children),
  );
}

/** Multi-line Persian paragraph. Returns a <g>; lines are baseline-aligned. */
export function paragraph({ x, y, size = 32, lineHeight = 1.65, lines = [], fill = '#fff', weight = 400, anchor = 'middle', rtl = true, opacity }) {
  return g(
    { opacity },
    lines.map((ln, i) => text({ x, y: y + i * size * lineHeight, size, weight, fill, anchor, rtl, children: ln })),
  );
}

/* --------------------------------------------------------------- transforms */

/**
 * Compose a transform. Order is translate → rotate → scale, with `origin`
 * (default 0,0 = the element's own coordinate space) as the pivot.
 */
export function xform(props = {}, ...kids) {
  const { x = 0, y = 0, rotate = 0, scale, scaleX, scaleY, skewX = 0, origin, opacity, ...rest } = props;
  const children = kids.length ? kids : props.children;
  const sx = scaleX ?? scale ?? 1;
  const sy = scaleY ?? scale ?? 1;
  const [ox, oy] = origin || [0, 0];
  const t = [
    `translate(${num(x)} ${num(y)})`,
    ox || oy ? `translate(${num(ox)} ${num(oy)})` : '',
    rotate ? `rotate(${num(rotate)})` : '',
    `scale(${num(sx)} ${num(sy)})`,
    ox || oy ? `translate(${num(-ox)} ${num(-oy)})` : '',
    skewX ? `skewX(${num(skewX)})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return g({ transform: t, opacity, ...rest }, children);
}

/**
 * Camera: zoom + pan + roll about the frame centre, then an optional shake.
 * `zoom` 1 = the composition as authored; 1.05–1.15 is a gentle push-in.
 */
export function camera({ width, height, zoom = 1, x = 0, y = 0, rotate = 0, shake = 0, seed = 1 }, ...children) {
  const cx = width / 2;
  const cy = height / 2;
  const jx = shake * Math.sin(seed * 12.9898) * 1.2;
  const jy = shake * Math.cos(seed * 78.233) * 1.2;
  const t = `translate(${num(cx + x + jx)} ${num(cy + y + jy)}) rotate(${num(rotate)}) scale(${num(zoom)}) translate(${num(-cx)} ${num(-cy)})`;
  return g({ transform: t }, children);
}

/* -------------------------------------------------------------------- defs */

export const linearGradient = (id, stops, { x1 = 0, y1 = 0, x2 = 1, y2 = 0, units } = {}) =>
  el(
    'linearGradient',
    { id, x1, y1, x2, y2, gradientUnits: units },
    stops.map(([offset, color, opacity]) => el('stop', { offset, stopColor: color, stopOpacity: opacity })),
  );

export const radialGradient = (id, stops, { cx = 0.5, cy = 0.5, r = 0.5 } = {}) =>
  el(
    'radialGradient',
    { id, cx, cy, r },
    stops.map(([offset, color, opacity]) => el('stop', { offset, stopColor: color, stopOpacity: opacity })),
  );

export const blur = (id, sigma) =>
  el('filter', { id, x: '-30%', y: '-30%', width: '160%', height: '160%' }, el('feGaussianBlur', { stdDeviation: sigma }));

export const clipRect = (id, x, y, width, height, rx = 0) =>
  el('clipPath', { id }, el('rect', { x, y, width, height, rx }));

export const clipCircle = (id, cx, cy, r) => el('clipPath', { id }, el('circle', { cx, cy, r }));

/* --------------------------------------------------------------- documents */

export function svgDoc({ width, height, viewBox, defs = '', body = '' }) {
  const vb = viewBox || `0 0 ${width} ${height}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(width)}" height="${num(height)}" viewBox="${vb}">`,
    defs ? `<defs>${defs}</defs>` : '',
    body,
    '</svg>',
  ].join('');
}

/* ------------------------------------------------------------------ guides */

/**
 * Safe-area overlay for storyboard/QC passes — never ship this in a master.
 * Values follow the stricter of YouTube (5% title-safe) and Instagram Reels
 * (UI chrome covers the bottom ~35% of a 9:16 frame).
 */
export function safeAreas({ width, height, vertical = false, color = '#4CD964', opacity = 0.55 }) {
  const m = 0.05;
  const bottomUI = vertical ? 0.35 : 0.1;
  return g(
    { opacity },
    rect({ x: 0, y: 0, width, height, fill: 'none', stroke: color, strokeWidth: 2, strokeDasharray: '12 10' }),
    rect({
      x: width * m,
      y: height * m,
      width: width * (1 - 2 * m),
      height: height * (1 - 2 * m),
      fill: 'none',
      stroke: color,
      strokeWidth: 2,
    }),
    rect({
      x: 0,
      y: height * (1 - bottomUI),
      width,
      height: height * bottomUI,
      fill: color,
      fillOpacity: 0.12,
      stroke: color,
      strokeWidth: 2,
      strokeDasharray: '6 8',
    }),
    xform(
      {},
      text({ x: width / 2, y: height * 0.055 - 10, size: Math.round(height * 0.022), fill: color, rtl: false, children: 'TITLE SAFE 90%' }),
      text({
        x: width / 2,
        y: height * (1 - bottomUI) + Math.round(height * 0.028),
        size: Math.round(height * 0.022),
        fill: color,
        rtl: false,
        children: vertical ? 'PLATFORM UI / CAPTION ZONE (35%)' : 'LOWER THIRD · KEEP TYPE CLEAR',
      }),
    ),
  );
}

/** Thin vignette + grain-ish tint: cheap way to make flat vector frames read as "film". */
export const vignette = ({ width, height, id = 'vig', strength = 0.55 }) =>
  rect({ x: 0, y: 0, width, height, fill: `url(#${id})`, opacity: strength });

export const vignetteDef = ({ width, height, id = 'vig', inner = 0.45 }) =>
  radialGradient(id, [
    [inner, '#000000', 0],
    [1, '#000000', 0.85],
  ], { cx: 0.5, cy: 0.5, r: 0.75 });
