# Persian VO — pacing, stress, traps

## Measured pacing

| Register | Words/min | Syllables/s | Example use |
|---|---|---|---|
| documentary | 115–130 | ~4.4 | institutional film |
| conversational | 140–150 | ~5.3 | product film, warm |
| ad read | 155–170 | ~5.9 | 15–30 s social cut |

Persian averages ~2.3 syllables per word. A 12-word sentence at conversational
pace is ~4.6 s — comfortably inside one breath.

## Stress and melody

- Persian stress is mostly **final** in the word: `مِیدَوی` carries weight on the
  last syllable. Do not let a synthesiser stress the first syllable.
- Sentence melody falls at the end of statements, rises on questions. A flat read
  is the single most common note.
- The **ezafe** (`-e`) is unstressed and joins words: `بدنهٔ تو` reads
  `badane-ye to`. Write it with the correct character (`هٔ` or `ه‌ی`) so the
  voice does not pause.
- Pauses: 0.2–0.3 s at commas, 0.4–0.6 s at full stops, 0.6–0.8 s before a CTA.

## Pronunciation traps

| Written | Correct read | Wrong read |
|---|---|---|
| بدنه | badané | bádane |
| می‌سازی | misâzi | mi-sâzi (three syllables) |
| ساختاری | sâxtâri | sakhtari |
| باشگاه | bâšgâh | bâšgah |
| همین امروز | hamin emruz | hamin amruz |
| ۲۴ ساعته | bist-o-čahâr sâ'ate | do-čahâr sâate |
| اپلیکیشن | aplikéyšen | application |

Numbers: spell them in the VO text (`بیست‌وچهار`) — do not let the engine guess.

## The viseme set for this rig

| Viseme | Letters | Shape | Hold at 24 fps |
|---|---|---|---|
| `A` | آ ا | wide open | 3–4 |
| `E` | اِ | medium open | 2–3 |
| `I` | ای | thin wide | 2–3 |
| `O` | اُ | round medium | 3 |
| `U` | او | round small | 3 |
| `M` | م ب پ | closed | 2 (must land on the consonant) |
| `F` | ف و | teeth on lip | 2 |
| `S` | س ص ز ذ ض ظ ث | narrow slit | 2 |
| `L` | ل ر ن د ت ک گ ق … | small open | 2 |
| `rest` | silence | closed, relaxed | — |

`node studio/cli.mjs vo-plan --script line.txt --json` emits these sequences per
word. Blend `rest → M` over one frame at a line's end; it reads as a natural
close.

## Line length vs shot length

```
shot_seconds ≥ words ÷ 2.4 + 0.4
```

A 3-second shot carries at most ~6 Persian words. If the line is longer, either
extend the shot in `shotlist.csv` or cut the line — never let the voice run over
a cut.
