---
name: directing-animation-productions
description: Runs a 2D animation production end to end — stage order, approval gates, shot status board, decision log and retake budget. Use when starting a new animation project or ad, when the user asks what to do next or where a project stands, when deciding whether a shot may advance to the next stage, when triaging review notes, or when a deadline, scope or client note threatens the schedule.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "0 · orchestration"
---

# Directing an animation production

The job is not to make things beautiful. The job is to make the *cheap* things
fail first: a wrong word in the script costs minutes, the same wrong word inside
a coloured frame costs days. Every gate below exists to catch an error one stage
earlier than it would otherwise be caught.

## When to use this skill

- A new brief lands and nobody knows the order of work.
- A review note arrives ("make him warmer") and you must decide what it costs.
- Someone asks "can we animate this now?" — the answer is a gate check, not a mood.
- A deadline moves and scope must be cut without breaking the film.

## The stage map

| # | Stage | Skill that does the work | Artefact produced | Gate |
|---|---|---|---|---|
| 0 | Brief | this skill | `project.json`, one-page brief | **G0** brief locked |
| 1 | Script + shot list | `writing-script-and-shot-list` | `script.md`, `shotlist.csv` | **G1** `cli project` passes |
| 2 | Style bible | `designing-the-style-bible` | `bible/style-bible.md`, turnaround sheets | **G2** looks approved |
| 3 | Storyboard / blockout | `storyboarding-and-animatics` | panel sheet, blockout scene | — |
| 4 | Animatic | `storyboarding-and-animatics` | timed cut with temp VO | **G3** timing approved |
| 5 | Rig | `rigging-vector-actors` | actor in `studio/lib/rig.mjs` | — |
| 6 | Animation | `animating-scenes-in-code` | `scenes/*.mjs` shots | **G4** picture lock |
| 7 | Voice | `directing-voice-performance` | `audio/vo/*.wav` + marks | — |
| 8 | Sound + mix | `mixing-sound-to-spec` | `audio/mix.wav` | **G5** audio approved |
| 9 | Render + encode | `rendering-and-encoding` | `renders/*.mp4` | — |
| 10 | QC + delivery | `qc-and-delivering` | delivery package | **G6** QC pass |

Hard rule: **no stage begins before the gate above it is signed**. The one legal
exception is a *proxy* pass — a 0.5×, 12 fps, blockout-quality render used to
argue about pacing. Proxies never reach a client as a deliverable.

## Workflow

1. **Scaffold the project.**
   ```bash
   node studio/cli.mjs new projects/<name>
   ```
   Fill `project.json` (id, spec, fps, target duration, palette, deliverables)
   and `shotlist.csv`. Keep the id stable; it becomes the file-naming root.

2. **Freeze the numbers before any drawing.** fps (24 for cinematic, 30 for
   UI/motion-graphics), aspect (16:9 master, 9:16 + 1:1 derived), duration.
   Changing fps later changes every duration in the pipeline — it is a
   re-quote, not an edit.

3. **Validate the shot list at every change.**
   ```bash
   node studio/cli.mjs project projects/<name>
   ```
   Blocking errors: duplicate ids, non-positive seconds, durations >5% off
   target, missing columns. Warnings worth reading: shots under 8 frames.

4. **Track status on the CSV, not in chat.** One row per shot, one status word
   from the fixed set: `planned → layout → animated → comped → approved`,
   plus `retake`. Update it the same day a shot moves; a status board that lags
   by a week is fiction.

5. **Keep a decision log** at `projects/<name>/docs/decisions.md`, one line per
   decision, in this shape:
   ```
   2026-12-26 · G2 · accent stays #FF6B35, no second orange · owner: director
   ```

6. **Triage every review note** into one of three buckets before acting:
   - **Creative** (new idea, new line): needs a change order, may re-open a gate.
   - **Craft** (timing, pose, colour within the bible): fix in the current stage.
   - **Technical** (broken file, wrong export): fix now, log it, never discuss it
     as creative work.

7. **Run the QC gate last, once.**
   ```bash
   node studio/cli.mjs verify renders/master.mp4 --profile youtube --duration <s>
   ```

## The retake budget

Plan 15–25% of animation time for retakes. Spend it in this order:
1. Anything that breaks the story (a shot the audience cannot read).
2. Anything that breaks a character's model (off-model face, wrong colour).
3. Timing that makes the film feel slow at the animatic stage — never re-time at
   the render stage; re-time the CSV and re-render.
4. Polish (secondary motion, particles, grain).

If retakes exceed 30%, the problem is upstream: the style bible or the animatic
gate was passed too early. Go back a gate rather than working weekends.

## What "done" means per stage

- **G0 brief**: one page, one message, one audience, one duration, one deliverable list.
- **G1 script**: every shot has a reason to exist; durations sum to target; each line fits one breath.
- **G2 style**: palette with hex codes, type scale, motion vocabulary, turnaround sheet per character.
- **G3 animatic**: the story reads with sound off; no shot is under 8 frames unless deliberately a flash.
- **G4 picture lock**: every frame renders deterministically, no placeholder text, contact sheets reviewed shot by shot.
- **G5 audio**: −14 LUFS integrated, ≤ −1 dBTP, dialogue intelligible over music on a phone speaker.
- **G6 QC**: `verify` passes for every delivery profile, captions match the mix, archive folder complete.

## Failure modes this skill exists to prevent

| Symptom | Real cause | Fix |
|---|---|---|
| Endless "one more pass" on look | No style bible gate | Approve G2 in writing, then refuse look notes |
| Film feels slow but every shot is fine | Animatic was skipped or approved on paper | Re-cut the CSV, re-render the animatic (minutes, not days) |
| Character drifts between shots | No rig / no model sheet | `rigging-vector-actors` |
| Export rejected by platform | QC was a vibe, not a check | `qc-and-delivering` |
| Client notes arrive after delivery | Gates were never signed | Put gate names and dates in `decisions.md` |

## Output contract

When this skill finishes a turn, the user should have: the current stage number,
the gate status, the next concrete command to run, and any blocking error quoted
verbatim from `cli project` / `cli verify`.
