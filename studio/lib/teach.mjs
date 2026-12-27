/**
 * teach.mjs — the Visual Teaching Engine.
 *
 * Story code draws actors; this module draws *understanding*: grammar cards,
 * keyword pills, dialogue captions, yes/no intonation arrows, and quiz cards
 * with a pause and an answer reveal.
 *
 * Design rules (they exist because of how a deterministic renderer lays out text):
 *   1. Every card is a fixed grid with TWO columns: Persian is right-anchored on
 *      the right edge, English is left-anchored on the left edge. Never inline
 *      them — resvg shapes Persian at render time, so its advance width cannot
 *      be measured here, and guessing is what slides an underline off its word.
 *   2. English highlights are measured with real font metrics (metrics.mjs), so
 *      a pill under "does" covers exactly "does".
 *   3. Everything animates from a single `t` (or from a 0..1 `reveal`), so a card
 *      is a pure function of time like the rest of the frame.
 *   4. A card that teaches one rule shows: the rule name, the rule, and one
 *      example in the story's own line. Nothing else.
 */

import {
  g,
  rect,
  circle,
  path,
  text,
  el,
  clipRect,
  xform,
} from './svg.mjs';
import { clamp, lerp, norm, tween, ease, smoothstep } from './time.mjs';
import { measure, findSpan, fitSize } from './metrics.mjs';

export const INK = '#0E1116';
export const PAPER = '#FBF7EF';
export const BRAND = {
  accent: '#FF6B35',
  gold: '#FFB800',
  good: '#4CD964',
  bad: '#FF4D4D',
  ink: '#13161C',
  inkSoft: '#5B6270',
};

const num = (v) => Math.round(v * 100) / 100;

/* ------------------------------------------------------------------ text ---- */

/** Latin run, left-anchored. Measured — safe to underline. */
export function enText({ x, y, children, size = 34, weight = 500, fill = INK, opacity, tracking }) {
  return text({ x, y, size, weight, fill, anchor: 'start', rtl: false, opacity, letterSpacing: tracking, children });
}

/** Persian run, right-anchored at `x`. Never measured, never inline-mixed. */
export function faText({ x, y, children, size = 34, weight = 500, fill = INK, opacity }) {
  return text({ x, y, size, weight, fill, anchor: 'end', rtl: true, opacity, children });
}

/**
 * One English sentence with one or more measured highlights.
 * `hl` items are substrings; each gets a coloured pill under it.
 *
 *   enSentence({ x: 120, y: 400, text: "She doesn't like fish.", hl: ['doesn't'] })
 */
export function enSentence({ x, y, children, size = 34, weight = 500, fill = INK, hl = [], hlFill = BRAND.gold, opacity }) {
  const str = String(children);
  const pills = [];
  for (const item of hl) {
    const needle = typeof item === 'string' ? item : item.text;
    const col = typeof item === 'string' ? hlFill : item.fill || hlFill;
    const span = findSpan(str, needle, typeof item === 'string' ? 0 : item.occ || 0);
    if (!span) continue;
    const from = measure(str.slice(0, span.from), { size, weight });
    const w = measure(needle, { size, weight });
    pills.push(
      rect({
        x: num(x + from - w * 0.08),
        y: num(y + size * 0.10),
        width: num(w * 1.12),
        height: num(size * 0.14),
        rx: num(size * 0.1),
        fill: col,
        opacity: 0.85,
      }),
    );
  }
  return g({ opacity }, pills, enText({ x, y, children: str, size, weight, fill }));
}

/* ------------------------------------------------------------------ cards --- */

/**
 * Grammar card — the on-screen teaching object.
 *
 * @param {object} o
 * @param {number} o.x left edge  (card grows leftward from x+w, RTL spine on the right)
 * @param {number} o.y top edge
 * @param {number} o.w width
 * @param {string} o.title  Persian rule name, e.g. «حال ساده»
 * @param {string} [o.tag]  small chip, e.g. «درس ۳»
 * @param {Array}  o.rows   {fa?, en?, hl?, size?, color?, gap?}
 * @param {number} [o.reveal] 0..1 sweep from the right (RTL)
 */
export function grammarCard({ x, y, w, title, tag, rows = [], reveal = 1, accent = BRAND.accent, pad = 34, theme = 'paper' }) {
  const r = clamp(reveal);
  const inner = w - pad * 2;
  const dark = theme === 'dark';
  const bg = dark ? 'rgba(19,22,28,0.92)' : PAPER;
  const fg = dark ? '#F4F1EA' : INK;
  const soft = dark ? 'rgba(244,241,234,0.62)' : BRAND.inkSoft;

  const titleSize = 40;
  const bodySize = 34;

  // ---- pass 1: place every line, so the panel can be sized to its content ---
  // (sizing the panel by a formula instead of by the layout is how text escapes
  //  the card — the bug is invisible until the last row is long.)
  let cursor = pad + titleSize + 30;
  const dividerY = cursor - 14;
  const placed = [];
  for (const row of rows) {
    const s = row.size ?? bodySize;
    cursor += row.gap ?? Math.round(s * 0.52);
    if (row.fa) {
      placed.push({ kind: 'fa', y: cursor + s * 0.8, row, s });
      cursor += Math.round(s * 1.26);
    }
    if (row.en) {
      const size = Math.min(s, fitSize(row.en, inner, { weight: 500, maxSize: s, minSize: 16 }).size);
      placed.push({ kind: 'en', y: cursor + size * 0.86, row, s: size, extra: row.fa ? 8 : 0 });
      cursor += Math.round(size * 1.2) + (row.fa ? 10 : 0);
    }
  }
  const h = cursor + pad - 8;

  // ---- pass 2: draw -------------------------------------------------------
  const body = [
    faText({ x: x + w - pad, y: y + pad + titleSize * 0.78, children: title, size: titleSize, weight: 700, fill: fg }),
  ];
  if (tag) {
    const tw = Math.max(82, tag.length * 13 + 36);
    body.push(
      rect({ x: x + pad, y: y + pad - 4, width: tw, height: 42, rx: 21, fill: accent, opacity: 0.16 }),
      faText({ x: x + pad + tw - 18, y: y + pad + 26, children: tag, size: 22, weight: 700, fill: accent }),
    );
  }
  body.push(rect({ x: x + pad, y: y + dividerY, width: inner, height: 2, fill: soft, opacity: 0.3 }));

  for (const p of placed) {
    if (p.kind === 'fa') {
      body.push(faText({ x: x + w - pad, y: y + p.y, children: p.row.fa, size: p.s, weight: p.row.weight ?? 500, fill: p.row.color || fg }));
    } else {
      body.push(
        enSentence({
          x: x + pad,
          y: y + p.y,
          children: p.row.en,
          size: p.s,
          weight: p.row.enWeight ?? 500,
          fill: p.row.enColor || (dark ? '#DDE6F0' : INK),
          hl: p.row.hl || [],
          hlFill: p.row.hlFill || (accent === BRAND.accent ? BRAND.gold : accent),
        }),
      );
    }
  }

  // clipped from the right so the card wipes in against the reading direction
  const clipId = `card${Math.round(x)}_${Math.round(y)}_${rows.length}`;
  return g(
    {},
    el('defs', {}, clipRect(clipId, x + w * (1 - r), y - 24, w * r + 4, h + 48, 26)),
    g(
      { clipPath: `url(#${clipId})` },
      rect({ x: x + 6, y: y + 10, width: w, height: h, rx: 26, fill: '#000', opacity: dark ? 0.32 : 0.16 }),
      rect({ x, y, width: w, height: h, rx: 24, fill: bg }),
      rect({ x: x + w - 10, y: y + 22, width: 10, height: h - 44, rx: 5, fill: accent }),
      ...body,
    ),
  );
}

/* ------------------------------------------------------------- word chips --- */

/**
 * A word lifted out of a sentence and floated as a chip — used when the story
 * makes the mistake, so the audience *sees* the wrong word.
 */
export function wordChip({ x, y, word, size = 30, state = 'bad', t = 1, rotate = 0 }) {
  const w = measure(word, { size, weight: 700 }) + size * 0.9;
  const h = size * 1.7;
  const color = state === 'bad' ? BRAND.bad : state === 'good' ? BRAND.good : BRAND.gold;
  const pop = ease.outBack(clamp(t));
  return xform({ x, y, rotate, origin: [-w / 2, 0], scale: pop }, g(
    {},
    rect({ x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2, fill: color, opacity: 0.18 }),
    rect({ x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2, fill: 'none', stroke: color, strokeWidth: 4 }),
    text({ x: 0, y: size * 0.36, size, weight: 700, fill: color, anchor: 'middle', rtl: false, children: word }),
  ));
}

/**
 * Speech bubble for an English line — the "she said it out loud" object.
 *
 * `state` drives the teaching: 'bad' draws a red underline under the wrong word
 * and a small ✗, 'good' flips it to green with a ✓, 'fix' shows the corrected
 * word sliding in over the old one. That flip *is* the correction beat; do not
 * animate it with a separate card or the audience reads two ideas.
 */
export function bubbleEn({
  x,
  y,
  w,
  text,
  hl = [],
  state = 'plain',
  t = 1,
  tail = 'left',
  size = 38,
  sub,
}) {
  const s = String(text);
  const tw = Math.min(w - 64, measure(s, { size, weight: 600 }));
  const bw = Math.max(320, tw + 88);
  const bh = size * 2.6 + (sub ? 44 : 0);
  const col = state === 'bad' ? BRAND.bad : state === 'good' ? BRAND.good : 'rgba(255,255,255,0.9)';
  const enter = ease.outCubic(clamp(t));
  const tailX = tail === 'left' ? 96 : bw - 96;
  return g(
    { opacity: enter },
    path(
      `M ${x + tailX - 22} ${y + bh} L ${x + tailX + 6} ${y + bh + 34} L ${x + tailX + 30} ${y + bh}`,
      { fill: 'rgba(10,13,18,0.92)' },
    ),
    rect({ x, y, width: bw, height: bh, rx: 26, fill: 'rgba(10,13,18,0.92)', stroke: col, strokeWidth: state === 'plain' ? 2 : 4 }),
    enSentence({ x: x + 32, y: y + 26 + size * 0.92, children: s, size, weight: 600, fill: '#F7F4EC', hl, hlFill: state === 'bad' ? BRAND.bad : BRAND.good }),
    state !== 'plain'
      ? tick({ x: x + bw - 34, y: y + 34, kind: state === 'bad' ? 'no' : 'ok', t: clamp((t - 0.25) * 2.2), size: 20 })
      : null,
    sub ? faText({ x: x + bw - 32, y: y + bh - 22, children: sub, size: 26, weight: 500, fill: 'rgba(244,241,234,0.72)' }) : null,
  );
}

/* -------------------------------------------------------------- quiz card --- */

/**
 * Quiz card: one question, four options, a pause, then the answer.
 *
 * Timing is expressed in *this card's own clock*:
 *   revealAt  — when the options appear (one by one, `each` seconds apart)
 *   answerAt  — when the correct option is ticked
 * The caller owns the pause: it simply does not advance `answerAt` until the
 * beat has passed (see `quizBeat()` for a helper that computes it).
 */
export function quizCard({
  x,
  y,
  w,
  index = 1,
  total = 5,
  question,
  options = [],
  local = 0,
  revealAt = 0,
  answerAt = 4,
  each = 0.32,
  answer = 0,
  picked = null,
  accent = BRAND.accent,
  pad = 40,
}) {
  const inner = w - pad * 2;
  const qSize = Math.min(44, fitSize(question, inner, { weight: 700, maxSize: 44, minSize: 22 }).size);
  const optSize = 32;
  const rowH = 76;
  const gap = 16;
  const h = pad + qSize * 1.9 + options.length * (rowH + gap) + pad * 0.6;

  const shown = clamp((local - revealAt) / (each * Math.max(1, options.length)) ) * options.length;
  const answered = local >= answerAt;
  const kids = [
    rect({ x: x + 8, y: y + 12, width: w, height: h, rx: 28, fill: '#000', opacity: 0.28 }),
    rect({ x, y, width: w, height: h, rx: 26, fill: 'rgba(15,18,24,0.94)' }),
    rect({ x: x + w - 10, y: y + 24, width: 10, height: h - 48, rx: 5, fill: accent }),
    // question
    faText({ x: x + w - pad, y: y + pad + qSize * 0.8, children: question, size: qSize, weight: 700, fill: '#F6F3EA' }),
  ];

  options.forEach((opt, i) => {
    const rowY = y + pad + qSize * 1.9 + i * (rowH + gap);
    const vis = clamp(shown - i);
    if (vis <= 0.001) return;
    const isRight = i === answer;
    const isPicked = picked === i;
    const state = answered ? (isRight ? 'good' : isPicked ? 'bad' : 'idle') : 'idle';
    const stroke = state === 'good' ? BRAND.good : state === 'bad' ? BRAND.bad : 'rgba(244,241,234,0.22)';
    const fill = state === 'good' ? 'rgba(76,217,100,0.16)' : state === 'bad' ? 'rgba(255,77,77,0.14)' : 'rgba(244,241,234,0.05)';
    const enter = ease.outCubic(vis);

    kids.push(
      xform(
        { x: (1 - enter) * 28, opacity: enter },
        rect({ x: x + pad, y: rowY, width: inner, height: rowH, rx: 18, fill, stroke, strokeWidth: 3 }),
        // Persian label on the right, English on the left
        opt.fa ? faText({ x: x + w - pad - 56, y: rowY + rowH * 0.66, children: opt.fa, size: optSize * 0.72, weight: 700, fill: '#9AA3B2' }) : null,
        opt.en
          ? enText({
              x: x + pad + 74,
              y: rowY + rowH * 0.66,
              children: opt.en,
              size: Math.min(optSize - 2, fitSize(opt.en, inner * 0.62, { weight: 500, maxSize: optSize - 2, minSize: 15 }).size),
              weight: 500,
              fill: '#CFD7E3',
            })
          : null,
        // badge slot
        circle({ cx: x + pad + 38, cy: rowY + rowH / 2, r: 20, fill: 'rgba(244,241,234,0.08)', stroke: 'rgba(244,241,234,0.2)', strokeWidth: 2 }),
        enText({ x: x + pad + 30, y: rowY + rowH / 2 + 11, children: 'ABCD'[i], size: 22, weight: 700, fill: 'rgba(244,241,234,0.65)' }),
        answered && (isRight || isPicked) ? tick({ x: x + w - pad - 24, y: rowY + rowH / 2, kind: isRight ? 'ok' : 'no', t: (local - answerAt) * 2.4 }) : null,
      ),
    );
  });

  // progress
  kids.push(
    g(
      {},
      Array.from({ length: total }, (_, i) =>
        rect({
          x: x + w - pad - (i + 1) * 26 + 6,
          y: y + h - 22,
          width: 20,
          height: 6,
          rx: 3,
          fill: i + 1 <= index ? accent : 'rgba(244,241,234,0.2)',
        }),
      ),
    ),
  );

  return g({}, kids);
}

/** ✓ / ✗ stamp with a small overshoot; `t` 0..1. */
export function tick({ x, y, kind = 'ok', t = 1, size = 30 }) {
  const c = clamp(t);
  if (c <= 0) return null;
  const s = ease.outBack(c);
  const col = kind === 'ok' ? BRAND.good : BRAND.bad;
  const d = kind === 'ok' ? `M ${-size * 0.42} 0 L ${-size * 0.1} ${size * 0.34} L ${size * 0.46} ${-size * 0.36}` : `M ${-size * 0.34} ${-size * 0.34} L ${size * 0.34} ${size * 0.34} M ${size * 0.34} ${-size * 0.34} L ${-size * 0.34} ${size * 0.34}`;
  return xform({ x, y, scale: s }, g({}, circle({ cx: 0, cy: 0, r: size * 0.86, fill: col, opacity: 0.18 }), path(d, { fill: 'none', stroke: col, strokeWidth: size * 0.2, strokeLinecap: 'round', strokeLinejoin: 'round' })));
}

/**
 * How long a quiz beat needs to be, in seconds:
 * read the question (2.2s) + read four options (1.0s each) + a thinking pause
 * (2.4s) and *then* the answer. Callers use it to size the shot, so the pause is
 * always real instead of an accident of the edit.
 */
export const quizBeat = ({ options = 4, pause = 2.4, prompt = 2.2, perOption = 1.0 } = {}) => ({
  revealAt: prompt,
  answerAt: prompt + options * perOption + pause,
  total: prompt + options * perOption + pause + 2.6,
});

/* ------------------------------------------------------- intonation & verbs -- */

/**
 * Yes/no question intonation: the sentence plus an arrow that rises at the end.
 * `t` drives a growing arrowhead so it can be drawn on while the teacher speaks.
 */
export function intonationCard({ x, y, w, sentence, hl = [], rise = true, t = 1, size = 34, accent = BRAND.gold }) {
  const p = clamp(t);
  const x0 = x + 34;
  const yb = y + 78;
  const width = Math.min(w - 68, measure(sentence, { size, weight: 600 }) + 12);
  const endX = x0 + width;
  const dy = rise ? -34 : 34;
  const tipX = lerp(x0 + width * 0.55, endX, ease.inOutCubic(p));
  const arrowY = yb + size * 1.15;
  const tipY = arrowY + dy * ease.inOutCubic(p) * 0.55;

  return g(
    {},
    rect({ x, y, width: w, height: 160, rx: 22, fill: 'rgba(15,18,24,0.86)' }),
    enSentence({ x: x0, y: yb, children: sentence, size, weight: 600, fill: '#F4F1EA', hl, hlFill: BRAND.gold }),
    path(`M ${x0 + 4} ${arrowY} Q ${x0 + width * 0.55} ${arrowY + (rise ? 6 : -6)} ${tipX} ${tipY}`, {
      fill: 'none',
      stroke: accent,
      strokeWidth: 6,
      strokeLinecap: 'round',
      opacity: p,
    }),
    p > 0.35
      ? path(
          `M ${tipX - 14} ${tipY + (rise ? 16 : -16)} L ${tipX} ${tipY} L ${tipX - 22} ${tipY + (rise ? 4 : -4)}`,
          { fill: 'none', stroke: accent, strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: clamp((p - 0.35) / 0.3) },
        )
      : null,
    faText({ x: x + w - 30, y: y + 44, children: rise ? 'آهنگ صعودی' : 'آهنگ نزولی', size: 24, weight: 700, fill: accent }),
  );
}

/* ------------------------------------------------------------- captions ----- */

/**
 * Dialogue caption (lower third). One line, Persian, on a soft plate.
 * Kept low so it never fights the safe-area guides.
 */
export function caption({ x, y, w, children, size = 36, opacity = 1, name, accent = BRAND.accent }) {
  // Persian advance width is not measurable here, so cap the size by character
  // count — the one heuristic in this file, and it errs small, never wide.
  const nameW0 = name ? 190 : 0;
  size = Math.min(size, (w - 60 - nameW0) / (Math.max(1, String(children).length) * 0.46));
  const plateH = size * 2.1;
  const nameW = name ? measure(name, { size: size * 0.58, weight: 700 }) + 34 : 0;
  return g(
    { opacity },
    rect({ x, y, width: w, height: plateH, rx: 18, fill: 'rgba(8,10,14,0.66)' }),
    name
      ? g(
          {},
          rect({ x: x + 14, y: y + plateH * 0.5 - size * 0.46, width: nameW, height: size * 0.92, rx: size * 0.46, fill: accent, opacity: 0.18 }),
          faText({ x: x + 14 + nameW - 16, y: y + plateH * 0.5 + size * 0.22, children: name, size: size * 0.58, weight: 700, fill: accent }),
        )
      : null,
    faText({ x: x + w - 26, y: y + plateH * 0.5 + size * 0.34, children, size, weight: 500, fill: '#F6F3EA' }),
  );
}

/* --------------------------------------------------------------- banner ----- */

/** Storybook chapter plate: used to open a scene with the Persian hit. */
export function chapterPlate({ x, y, w, kicker, title, t = 1, accent = BRAND.gold }) {
  const p = clamp(t);
  const s = ease.outCubic(p);
  return g(
    { opacity: s },
    // the plate carries its own weighted panel: white type over a pale wall is not
    // readable, and the film opens on a cream room on purpose
    rect({ x: x - 34, y: y - 46, width: w * s + 68, height: 150, rx: 18, fill: 'rgba(10,14,20,0.52)' }),
    rect({ x: x, y: y - 18, width: w * s, height: 4, rx: 2, fill: accent, opacity: 0.95 }),
    faText({ x: x + w, y, children: kicker, size: 26, weight: 700, fill: accent, opacity: 0.95 }),
    faText({ x: x + w, y: y + 62, children: title, size: 58, weight: 700, fill: '#F7F4EC' }),
  );
}
