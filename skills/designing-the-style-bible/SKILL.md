---
name: designing-the-style-bible
description: Builds and locks the visual identity for an animation — palette with hex codes, type scale, motion vocabulary, character turnaround sheets and frozen prompt blocks. Use when defining a look before production, when a character or background drifts between shots, when generating reference art with image tools, when writing a prompt for a character sheet, or when someone asks why a frame does not feel like the brand.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "2 · design"
---

# The style bible

Consistency is not a talent, it is a file. A bible that fits on one page and
contains numbers beats a 40-page mood board. Everything a frame may contain must
be derivable from it — colour, type, motion, silhouette.

## When to use this skill

- Starting a project: the look must be agreed before the first animated frame.
- A character "looks different" in shot 3 than in shot 1.
- You need to generate a character sheet, key art or a background with image tools.
- A new stakeholder arrives and asks what the brand looks like.

## What the bible must contain

Use `templates/project/bible/style-bible.md` as the skeleton. Non-negotiable:

1. **Palette with hex codes and a usage ratio** (70 / 20 / 8 / 2). "Warm orange"
   is not a colour; `#FF6B35` is.
2. **Type scale** — family, weights, pixel sizes at the master resolution,
   tracking, and the RTL rules (ZWNJ, Persian digits, `direction: rtl`).
3. **Motion vocabulary** — a table of named movements with duration + easing.
   This is what stops an animator from inventing a new personality per shot.
4. **Character sheets** — one turnaround per character, plus a frozen prompt block.
5. **Sound identity** — loudness target, music level under VO, a signature sting.
6. **Naming convention** — so a file says what it is without opening it.

## Workflow

### 1. Extract, do not invent, the palette

Start from the brand (site, app, previous films). Pick **four** colours and give
each a job:

| Role | Hex | Job | Max share of frame |
|---|---|---|---|
| background | `#121212` | everything sits on it | 70% |
| ink | `#F5F2EE` | text, main subject | 20% |
| accent | `#FF6B35` | **one** element per frame | 8% |
| highlight | `#FFB800` | chapter titles, secondary CTA | 2% |

Test: convert a frame to greyscale. If the accent is not the brightest thing in
the frame, the frame has no focal point.

### 2. Fix the type scale at master resolution

120 / 64 / 44 / 30 / 22 px at 1920×1080. Scale the whole ladder by the same
factor for other formats — never re-invent sizes per deliverable. Persian text
rules live in this repo's renderer: `direction: rtl`, one `<text>` per line,
ZWNJ preserved, `text-anchor: middle` for centred blocks.

### 3. Write the motion vocabulary

| Movement | Duration | Easing | Used for |
|---|---|---|---|
| enter | 0.4–0.6 s | `outCubic` | cards, text, icons |
| impact | 0.6 s | `spring(130, 17)` | logo only, once |
| camera move | 2–4 s | `inOutSine` | push-in, pan |
| exit | 0.3 s | `inCubic` | anything leaving before a cut |
| blink | 0.14 s | sine | every 2.6–3.6 s |

Banned by default: `outElastic` on text, two animations on one element, motion
with no narrative reason.

### 4. Character sheet — generate it, then freeze it

Follow [character-sheet.md](references/character-sheet.md). The short version:

- Five full-body views (front, 3/4 left, left profile, back, 3/4 right) + three
  head close-ups (neutral, smile, surprise), neutral background, even light,
  no props in hands.
- Generate 3–4 candidates, pick one, and **store it** in `bible/refs/<name>/`.
- Write the **prompt block** — a single ≤ 80-word paragraph — and paste it
  *verbatim* into every later generation. Paraphrasing is a new instruction.
- Re-generate the whole sheet if the outfit changes; do not stretch one sheet
  across a costume change.

A turnaround that is wrong is wrong forever: every shot inherits the error. Check
eye spacing, hairline, accessory side and shoe shape across all five views
before approving.

### 5. Turn the sheet into code

For code-driven 2D, the sheet's job is to give the rig its numbers. Record in the
bible: head-to-body ratio (e.g. 6.5 heads), shoulder width as a fraction of
height, limb thickness, the exact skin/hair/cloth hexes. Those numbers go
straight into `studio/lib/rig.mjs` — see `rigging-vector-actors`.

### 6. Approve, then enforce

Add to `projects/<name>/docs/decisions.md`:

```
2026-12-26 · G2 · palette frozen (bg #121212, ink #F5F2EE, accent #FF6B35, gold #FFB800) · owner: director
```

After G2, any look note either fits the bible (craft, fix it) or requires a bible
edit + a signed decision line (creative, re-open the gate). This is what keeps a
review round from becoming a redesign.

## Quality bar

- Every colour in every frame appears in the palette table.
- Exactly one accent element per frame.
- Type sits inside the 90% title-safe box.
- Each character has an approved turnaround and a frozen prompt block.
- Motion durations come from the vocabulary table, not from feel.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Character drifts shot to shot | Prompt paraphrased per shot | Freeze the block; attach the sheet to every generation |
| Palette drifts first | No hex codes in the bible | Add hex + usage ratio, re-check with a colour histogram |
| Every frame feels loud | Accent used on 3 elements | Enforce one accent per frame |
| Typography inconsistent | Sizes picked per layout | Use the 120/64/44/30/22 ladder |
| Endless look notes | No approved G2 | Written approval, then triage notes as craft vs creative |
