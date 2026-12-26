---
name: writing-script-and-shot-list
description: Writes and locks the script, beat sheet and shot list for a Persian 2D animation — Persian copy rules, duration and word budgets, shot-list CSV, continuity. Use when writing or rewriting narration, breaking a script into shots, estimating runtime, translating a brief into a beat sheet, or when a film's pacing or word count does not fit its target duration.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "1 · script"
---

# Script → shot list

A shot list is a contract: it fixes how long each shot lasts, what is on screen,
who speaks and what it costs. Everything downstream — animatic, rig, render,
sound — reads from it, so the CSV is written before the art, and validated by a
script rather than by hope.

## When to use this skill

- A brief exists but nothing is written yet.
- A script exists but has never been cut into shots.
- Someone asks "how long will this be?" — the answer comes from measured word
  counts, not from intuition.
- A client wants new lines and you need to know what to cut.

## 1. Budget the runtime before writing a word

Persian narration, measured:

| Pace | Words/min | Words per second | Feel |
|---|---|---|---|
| documentary | 115–130 | ~2.0 | calm, authoritative |
| conversational | 140–150 | ~2.4 | natural, warm |
| ad read | 155–170 | ~2.7 | energetic, driving |

Budget rule: **speech ≤ 55% of runtime**. The rest is air — entrances, holds,
reaction beats. A 60 s film carries ~400–450 Persian words, not 900.

```
allowed_words ≈ duration × (words/sec) × 0.55
60 s × 2.4 × 0.55 ≈ 80 words per shot-second budget… 
```
Do it the other way, it is simpler: `seconds_needed ≈ words ÷ 2.4 + 0.4`
(0.4 s of air per line). Then compare against the target and cut words, never
cut air.

## 2. Beat sheet (one screen, before the script)

Six columns, seven to twelve rows — the whole film on one page:

| # | Beat | Purpose | Emotion | Visual idea | Seconds |
|---|---|---|---|---|---|
| 1 | قلاب | make them stay | کنجکاوی | یک دایرهٔ نارنجی باز می‌شود | 3 |
| 2 | مسئله | name the pain | دلخوری | آدم روی کاناپه، گوشی خاموش | 5 |
| … | … | … | … | … | … |

If a beat has no purpose, delete the beat. If a beat has no visual idea, it is
a radio ad.

## 3. Write the script — Persian rules that survive rendering

1. **One idea per sentence, ≤ 12 words.** Long sentences cannot be timed, cannot
   be subtitled and cannot be lip-synced.
2. **Write ZWNJ correctly** (`می‌سازی`, `نمی‌شود`, `کتاب‌ها`). The renderer shapes
   whatever you type; a missing ZWNJ is a typo the whole film inherits.
3. **Persian digits in copy, Latin digits in code/URLs.** `۱۲۳` in a title, `123`
   in a file name.
4. **No passive voice** unless a character is hiding something.
5. **Numbers and units spell the rhythm**: write `۲۴ ساعته` as `بیست‌وچهار ساعته`
   in VO copy so the reader does not stumble.
6. **Read it out loud with a stopwatch.** If you stumble, the VO artist will too.
7. **The last line is the CTA** — one imperative, ≤ 5 words (`همین امروز شروع کن`).

Then plan the voice timing *before* animating:

```bash
node studio/cli.mjs vo-plan --script script.txt --wpm 150 --fps 24 --srt renders/vo.srt
```

It prints per-line seconds, frame counts and predicted visemes, and writes an
SRT you can review against the animatic.

## 4. Cut into shots

One shot = one continuous camera setup. Rules:

- **Duration**: 1.5–5 s is the comfortable band. Under 8 frames reads as a flash;
  over 7 s needs internal movement (or it is a still).
- **New shot when** the camera moves, time/place changes, a new subject appears,
  or a reaction must be read.
- **Coverage**: every dialogue line gets a face or a reaction; every action gets
  one wide that establishes the space before a close-up.
- **Continuity**: note screen direction and eyeline per shot in `action`; two
  consecutive shots with the same camera setup should be merged or re-staged.

Write `shotlist.csv` with exactly these columns (see
[the schema](references/shotlist-schema.md) for field-by-field guidance):

```
id,scene,seconds,shot_size,camera,action,dialogue,assets,sfx,status
S01,title,3.4,INSERT,static,"لوگو با فنر باز می‌شود",-,logo,whoosh,planned
```

## 5. Validate — this is the gate

```bash
node studio/cli.mjs project projects/<name>
```

Blocking: missing columns, duplicate ids, non-positive seconds, total >5% off
`target_duration`. Warnings: sub-8-frame shots, ids that do not match `S01`.

Iterate the CSV — never the scene code — until this passes. Cheap iteration
belongs in the cheapest file.

## 6. Revision protocol

When notes arrive, change the CSV first and re-run the validator:

| Note | Action |
|---|---|
| "خط را عوض کن" | Edit `dialogue`, re-run `vo-plan`, re-check the line fits the shot |
| "این پلان طولانی است" | Shave `seconds` from this row and give them to a neighbour |
| "یک پلان کم دارد" | Insert `S03b` (suffix, never renumber the rest) |
| "کوتاه‌ترش کن" | Cut beats from the bottom of the beat sheet first, then trim air |

Renumbering is forbidden: ids appear in file names, render logs and, once
delivered, in the client's notes.

## Output contract

- `script.md` — beats + lines, with VO lines marked `VO:` and on-screen text `GFX:`.
- `shotlist.csv` — validates clean via `cli project`.
- `renders/vo.srt` — timing plan from `vo-plan`, for the animatic.
- A spoken duration for every line, summing to ≤ 55% of the runtime.

## Common failures

- **Script written to length by word count only** → the film overruns; air was never budgeted.
- **Dialogue not separated from on-screen text** → the VO reads the CTA the viewer is already reading.
- **Shot list written after the animation** → you now document accidents instead of directing them.
- **One shot per sentence** → machine-gun cutting; group lines into coverage.
