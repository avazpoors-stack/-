/**
 * One estimate, one place. Both the budget check and the series index measure a
 * screenplay the same way, and the calibration lives here so it can be replaced
 * once real timings exist instead of drifting into two different guesses.
 *
 * Calibration: episode 3 was measured — 236 s of speech inside a 515 s film.
 */

export const CHARS_PER_SEC = 13.0; // Persian speech, from the episode-3 voice track
export const GAP = 1.1; // air around each line, seconds
export const CALIBRATION = 2.18; // film seconds per second of speech

export const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export const toLatin = (d) => d.replace(/[۰-۹]/g, (c) => String(PERSIAN_DIGITS.indexOf(c)));
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Dialogue lines are the only thing anyone speaks. */
export const dialogueOf = (src) => src.split('\n').filter((l) => /^\*\*[^*]+:\*\*/.test(l));

export const speakerOf = (line) => {
  const m = line.match(/^\*\*([^*:]+?)(?:\s*\([^)]*\))?:\*\*/);
  return m ? m[1].trim() : null;
};

/** Beats are the `## ۱. … — ۰:۳۰–۲:۳۰` headings. */
export const beatsOf = (src) =>
  [...src.matchAll(/^## ([۰-۹\d]+)\..*?—\s*([۰-۹\d]+:[۰-۹\d]+)–([۰-۹\d]+:[۰-۹\d]+)/gm)].map((m) => ({
    n: Number(toLatin(m[1])),
    from: toLatin(m[2]),
    to: toLatin(m[3]),
  }));

export function estimate(src) {
  const lines = dialogueOf(src);
  const chars = lines.reduce((n, l) => n + l.replace(/[`«»—…]/g, '').length, 0);
  const speech = chars / CHARS_PER_SEC + GAP * lines.length;
  return { lines: lines.length, chars, speech, film: speech * CALIBRATION };
}
