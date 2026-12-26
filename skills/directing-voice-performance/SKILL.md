---
name: directing-voice-performance
description: Casts and directs narration for Persian animation — auditions voices, prepares VO text, records or synthesises lines, times them against the shot list and turns them into lip-sync marks. Use when a film needs narration or dialogue, when a line sounds flat, rushed or wrong for the brand, when syncing mouths to audio, or when a voice must be replaced or re-recorded.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "7 · voice"
---

# Directing the voice

The voice is 50% of the film and it is the cheapest thing to iterate. Get it
right before animation, never after: mouths, reactions and shot lengths all hang
off the voice track.

## When to use this skill

- Narration or dialogue must exist for the first time.
- A line reads wrong ("flat", "rushed", "like a newsreader").
- Mouths must be synced.
- A voice needs replacing without re-animating the film.

## Workflow

### 1. Prepare the text for speaking

Rewrite for breath, not for reading:

- One idea per sentence, ≤ 12 words, ≤ 7 seconds per breath.
- Spell numbers and units (`۲۴` → `بیست‌وچهار`).
- Keep ZWNJ; remove parentheses, bullet points, emoji, Latin fragments.
- Mark pauses with a line break, emphasis with `*word*` (and tell the artist).
- Write stage directions outside the spoken text: `[آرام، مکث بعد از «بدنه»]`.

Run the timing plan before recording — it tells you whether the copy fits:

```bash
node studio/cli.mjs vo-plan --script script.txt --wpm 145 --fps 24 --srt renders/vo.srt
```

If a line comes out longer than its shot, cut words — never squeeze the read.

### 2. Cast it

For a synthetic voice, audition two candidates and let the director choose (both
candidates speak the same real line, so the audition doubles as a preview). If the
environment exposes voice tools (`add_voice` to audition/register, then
`generate_speech` with the returned `voice_id`), **register the voice once** and
reuse that id for every line of that character — a voice is a character, not a
per-line choice. Generate one clip per line, not one clip for the film, so a
retake costs a line.

For a human voice, ask for: three takes per line (neutral / warmer / tighter),
48 kHz WAV, no processing, room tone at the head and tail, filenames matching the
shot id (`S02_line1_v02.wav`).

### 3. Record or synthesise, one file per line

```
audio/vo/S01_line1_v01.wav
audio/vo/S02_line1_v02.wav      # v02 = second take chosen
```

Never one long file: a wrong word should cost one line, not the session. Keep the
raw takes; keep the chosen take's level unprocessed.

### 4. Place the voice against the picture

- Each line starts **2–4 frames after** its visual cue, otherwise it feels early.
- Leave 0.3–0.5 s of air after the last word before a cut or a logo.
- Dialogue over an entrance starts when the character *stops*, not while walking.

Check with the animatic (12 fps is enough to judge placement):

```bash
node studio/cli.mjs mux --video renders/blockout.mp4 --audio audio/vo/mix_vo.wav --out renders/animatic-vo.mp4
```

### 5. Turn the track into lip-sync marks

```bash
node studio/cli.mjs vo-plan --script line.txt --fps 24 --json > audio/vo/S02.marks.json
```

Each word carries `start`, `end` and a viseme sequence (`M`, `A`, `S`, …) that
`studio/lib/rig.mjs` accepts directly:

```js
const marks = JSON.parse(readFileSync('audio/vo/S02.marks.json', 'utf8'));
const viseme = visemeAt(marks, local);   // your own lookup, 2–4 frames per shape
```

Rules: bilabials (`M` for م/ب/پ) must close on the frame the consonant is heard;
hold each shape 2–4 frames at 24 fps; never animate a mouth per frame.

### 6. Direct the performance (notes that change something)

| Note | Say this instead | Because |
|---|---|---|
| "بیشتر احساس" | "جملهٔ دوم را آرام‌تر شروع کن و روی «بدنه» مکث کن" | emotion is timing + emphasis |
| "طبیعی‌تر" | "مثل گفتن به یک دوست، نه اعلام خبر" | registers a target |
| "سریع‌تر" | "۱۲٪ تندتر، مکث‌ها سر جایشان" | keeps the pauses |
| "قوی‌تر" | "کمی نزدیک‌تر به میکروفن، نه بلندتر" | avoids distortion |

### 7. QC the voice before it goes to the mix

- [ ] Every line fits its shot (`vo-plan` total ≤ shot seconds).
- [ ] No clipping: peaks below −3 dBFS on the raw take.
- [ ] Room tone present at head/tail so edits do not click.
- [ ] Pronunciation checked: brand name, numbers, ZWNJ words.
- [ ] Sibilance not harsh on headphones (`س`, `ش`).
- [ ] One continuous performance per character — no tone jumps between lines.

Then hand a **single VO stem** to `mixing-sound-to-spec` (all lines, already
placed, no music).

## Persian VO notes

See [persian-vo.md](references/persian-vo.md) for pronunciation traps, stress
patterns and the viseme map.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Whole film needs re-timing after VO | VO recorded after animation | Voice before picture, always |
| Lines feel rushed | Copy written to word count, not to breath | Cut to ≤ 7 s per breath, re-run `vo-plan` |
| Mouths "flap" | Per-frame viseme animation | Hold 2–4 frames, close on bilabials |
| Voice changes character mid-film | Per-line voice choice | One registered voice id for the whole film |
| Mix sounds crowded | VO not a clean stem | Deliver one placed VO stem, unprocessed |
