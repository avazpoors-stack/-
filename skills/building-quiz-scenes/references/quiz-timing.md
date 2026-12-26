# Quiz timing — a worked schedule

## The five-question case (used in «جادوی نوروز», S06)

```js
const BEAT = 14.4;      // seconds per question
const INTRO = 7;        // title + rule of the game
const OUTRO = 7;        // what you can now do
const total = INTRO + 5 * BEAT + OUTRO;   // 7 + 72 + 7 = 86 s
```

Inside one beat, with `quizBeat({prompt: 1.4, perOption: 1.0, pause: 2.6})`:

| t (local) | Event |
|---|---|
| 0.0 | question stem fades in |
| 1.4 | option A appears |
| 2.4 | option B |
| 3.4 | option C |
| 4.4 | option D |
| **7.0** | **pause begins — nothing moves** |
| 9.6 | tick on the correct row, colour settles |
| 12.2 | read-back window opens (card stays) |
| 14.4 | next question |

`answerAt` = 1.4 + 4×1.0 + 2.6 = **8.0**? No — it is 1.4 + 4 + 2.6 = 8.0 only if
the pause is measured from the *first* option. Measure it from the **last**
option (`prompt + options × perOption`), otherwise a five-option quiz gets a
shorter pause than a three-option one. Hence:

```
answerAt = prompt + options * perOption + pause = 1.4 + 4.0 + 2.6 = 8.0
```

…and 8.0 is exactly 3.0 s after the last option appeared (5.4). That 3.0 s *is*
the pause. Keep the formula and the felt pause agrees at any option count.

## Re-timing the whole quiz in one edit

Timing lives in `BEAT` and `INTRO`, never inside the card component:

```js
const idx   = Math.floor((lt - INTRO) / BEAT);
const local = lt - INTRO - idx * BEAT;
```

Change `BEAT` from 14.4 to 16 and every question gains 1.6 s of reading time,
the shotlist total changes by 8 s, and `cli project` will flag the drift against
`target_duration` — which is the gate working, not a bug.

## Score card (optional)

Only when there is a next step. Keep it one line and one number:

```
آفرین! ۵ از ۵
برو به صفحهٔ ۲۴ کتاب و تمرین ۳ را بنویس.
```

A score with no destination trains the viewer to stop watching at the score.

## Young audiences

- `pause` 3.0–3.2 s, `perOption` 0.8 s (they read faster than adults assume).
- Read each question aloud; do not rely on the written stem.
- Reveal with a sound, not only a colour — a child may be looking at the options.
