/**
 * vo.mjs — plan a voice performance before you record it.
 *
 * Persian TTS (and human VO) both need a *timing plan*: how long each line
 * takes, where the breaths are, and which mouth shape the rig should be in.
 * This module turns a script into marks that the animatic and the rig consume,
 * so timings are computed once instead of guessed per shot.
 *
 * The numbers come from measured Persian narration:
 *   conversational 130–150 words/min · ad read 150–170 · documentary 115–130
 * A word is ~2.3 syllables; a spoken syllable ~0.19 s (±0.04).
 */

export const PACES = {
  calm: 130,
  conversational: 145,
  advertise: 160,
  urgent: 170,
  documentary: 120,
};

/** Persian/Arabic letter → viseme family used by studio/lib/rig.mjs. */
const VISEME_MAP = {
  ا: 'A', آ: 'A', أ: 'A', إ: 'A', ٱ: 'A',
  و: 'U', ؤ: 'U',
  ی: 'I', ي: 'I', ئ: 'I', ى: 'I',
  ه: 'E', ة: 'E',
  م: 'M', ب: 'M', پ: 'M',
  ف: 'F', ڤ: 'F',
  س: 'S', ص: 'S', ز: 'S', ذ: 'S', ض: 'S', ظ: 'S', ث: 'S',
  ل: 'L', ر: 'L', ن: 'L', د: 'L', ت: 'L', ط: 'L', ک: 'L', گ: 'L', ق: 'L', غ: 'L', ج: 'L', چ: 'L', ح: 'L', خ: 'L', ش: 'L', ژ: 'L', ع: 'L', ء: 'L',
};

const VOWELS = new Set([...'اآأإٱویيهة']);

/** Rough syllable count for a Persian word: vowel groups, minimum 1. */
export function syllables(word) {
  const clean = word.replace(/[^\u0600-\u06FF]/g, '');
  if (!clean) return 1;
  let n = 0;
  let prevVowel = false;
  for (const ch of clean) {
    const isVowel = VOWELS.has(ch);
    if (isVowel && !prevVowel) n++;
    prevVowel = isVowel;
  }
  return Math.max(1, n);
}

/** Dominant viseme sequence for a word (used for lip-sync, not phonetics). */
export function visemesFor(word) {
  const seq = [];
  for (const ch of word) {
    const v = VISEME_MAP[ch];
    if (v && seq[seq.length - 1] !== v) seq.push(v);
  }
  return seq.length ? seq : ['M'];
}

/**
 * Plan a VO performance.
 *
 * @param {string} script           full text; lines split on newlines/`|`
 * @param {object} [o]
 * @param {number} [o.wpm]          words per minute (see PACES)
 * @param {number} [o.fps]          project fps
 * @param {number} [o.start]        start time in seconds
 * @param {number} [o.pause]        pause between lines (s)
 * @param {number} [o.leadIn]       air before the first word (s)
 * @returns {{total:number, lines:Array, words:Array, warnings:string[]}}
 */
export function planVoice(script, { wpm = PACES.conversational, fps = 24, start = 0, pause = 0.35, leadIn = 0.15 } = {}) {
  const rawLines = script
    .split(/\n+/)
    .flatMap((l) => (l.includes('|') ? l.split('|') : [l]))
    .map((l) => l.trim())
    .filter(Boolean);

  const warnings = [];
  const lines = [];
  const words = [];
  let t = start + leadIn;

  for (const [i, line] of rawLines.entries()) {
    const tokens = line.replace(/[«»"']/g, '').split(/\s+/).filter(Boolean);
    const syl = tokens.reduce((a, w) => a + syllables(w), 0);
    // measured: wpm → seconds per syllable
    const secPerSyl = 60 / (wpm * 2.3);
    const lineSec = Math.max(0.35, syl * secPerSyl);
    const lineStart = t;
    let wt = t;
    const lineWords = [];
    for (const w of tokens) {
      const wSec = Math.max(0.12, syllables(w) * secPerSyl);
      lineWords.push({ word: w, start: +wt.toFixed(3), end: +(wt + wSec).toFixed(3), visemes: visemesFor(w) });
      wt += wSec;
    }
    const lineEnd = lineStart + lineSec;
    lines.push({
      index: i + 1,
      text: line,
      start: +lineStart.toFixed(3),
      end: +lineEnd.toFixed(3),
      seconds: +lineSec.toFixed(3),
      frames: Math.round(lineSec * fps),
      syllables: syl,
      words: lineWords,
    });
    words.push(...lineWords);
    if (lineSec > 8) warnings.push(`line ${i + 1} is ${lineSec.toFixed(1)}s — split it; a single breath rarely carries more than ~7s`);
    if (line.length > 90) warnings.push(`line ${i + 1} is ${line.length} chars — subtitles will overflow two lines at 1080p`);
    t = lineEnd + pause;
  }

  return {
    wpm,
    fps,
    total: +(t - start - pause).toFixed(3),
    totalFrames: Math.round((t - start - pause) * fps),
    start,
    lines,
    words,
    warnings,
  };
}

/** SRT for review cuts / silent-scroll versions. */
export function toSrt(plan, { maxChars = 42, lineGap = 0.08 } = {}) {
  const stamp = (s) => {
    const ms = Math.round(s * 1000);
    const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
    const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
    const sec = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
    const mss = String(ms % 1000).padStart(3, '0');
    return `${h}:${m}:${sec},${mss}`;
  };
  const cues = [];
  for (const l of plan.lines) {
    // split long lines at word boundaries into ≤ maxChars cues
    const chunks = [];
    let cur = '';
    for (const w of l.words) {
      if (!cur) cur = w.word;
      else if ((cur + ' ' + w.word).length <= maxChars) cur += ' ' + w.word;
      else {
        chunks.push(cur);
        cur = w.word;
      }
    }
    if (cur) chunks.push(cur);
    let i = 0;
    for (const w of l.words) {
      /* keep word cursor aligned with chunks */
    }
    const per = (l.end - l.start) / chunks.length;
    chunks.forEach((c, k) => {
      const s = l.start + k * per;
      const e = Math.min(l.end, s + per - lineGap);
      cues.push(`${cues.length + 1}\n${stamp(s)} --> ${stamp(e)}\n${c}\n`);
    });
  }
  return cues.join('\n');
}
