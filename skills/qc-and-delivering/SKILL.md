---
name: qc-and-delivering
description: Runs the final quality-control pass and assembles the delivery package — technical verification, creative checks, captions, platform versions, naming, archive. Use when a film is finished and must be delivered, when an upload was rejected or looks wrong after upload, when a client needs multiple formats, or before archiving a project.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "10 · QC & delivery"
---

# QC and delivery

A correct film can still fail. Text outside the safe area, a missing faststart, a
caption track that disagrees with the mix, a 9:16 version that was squashed
instead of re-framed — all of these are delivery failures, not animation
failures.

## When to use this skill

- A master is finished and must go out.
- An upload was rejected, looked soft, or played with silent audio.
- One film must ship as 16:9, 9:16 and 1:1.
- The project is going into the archive.

## Workflow

### 1. Technical verification — the only step that is not a judgement call

```bash
node studio/cli.mjs verify renders/master.mp4 --profile master  --duration 14.4
node studio/cli.mjs verify renders/youtube.mp4 --profile youtube --duration 14.4
node studio/cli.mjs verify renders/reels.mp4   --profile reels   --duration 14.4
```

Every check must pass: resolution, fps, `yuv420p`, faststart, audio stream,
48 kHz stereo, loudness −15…−13 LUFS, true peak ≤ −1 dBTP, duration within
0.15 s. If a check fails, fix the render, not the expectation.

### 2. Creative QC — watch it three ways

1. **Muted, full size**: does the story read? Any frame with a broken silhouette,
   floating character, text clipping, or an accent colour used twice?
2. **On a phone, at arm's length**: are captions legible, is the CTA readable,
   is dialogue intelligible over music?
3. **Frame by frame on the transition frames**: any pop, flicker, one-frame
   flash, or element that jumps between shots?

Then the sheet:

```bash
node studio/cli.mjs sheet renders/master.mp4 --out renders/qc-sheet.png --cols 5 --rows 3 --every 1
```

### 3. Text, captions, safe areas

- Persian text must sit inside the 90% title-safe box; reels additionally keep
  the bottom 35% clear of platform UI.
- Subtitles: `SRT` from the same timing plan that drove the animatic
  (`cli vo-plan --srt`), so captions and mouths agree.
- Burned-in captions: use the project font and far more contrast than you think
  (a 2 px dark stroke, or a solid plate at 70% opacity).
- Check digits: Persian numerals in copy, Latin in URLs.

### 4. Make the other formats by re-framing, never by scaling

| Deliverable | Method | Never |
|---|---|---|
| 9:16 | re-stage the scene at 1080×1920 (move the subject, re-break the layout) | squash 16:9 |
| 1:1 | centre-punch, keep the subject inside a 1:1 square | letterbox with black bars |
| 4:5 | same as 1:1 with more headroom | crop a title |

In code this is a second scene file that shares the components:

```js
export const dims = { '16:9': [1920, 1080], '9:16': [1080, 1920] };
```

### 5. Assemble the package

```
delivery/<project>_<version>_<date>/
  01_master/master_<project>_v03_2026-12-26.mp4        (-crf 16, archive)
  02_platform/youtube_1080p.mp4
  02_platform/reels_9x16.mp4
  02_platform/square_1x1.mp4
  03_captions/<project>_fa.srt
  04_stills/poster.png, qc-sheet.png
  05_audio/mix_14lu.wav, vo_stem.wav
  LICENCES.md            music, fonts, stock, plugins
  README.md              what is inside, what changed in this version
```

Naming: `project_version_date`, versions increase only, never `final` and
`final2`.

### 6. Archive

- Source of truth is the repo: scenes, `shotlist.csv`, `project.json`, bible.
- Freeze the render inputs: record the engine version and the exact commands in
  `docs/build-log.md`.
- Keep the silent master and the mix separately — a re-mix must not require a
  re-render.

### 7. Sign off

```
2026-12-26 · G6 · v03 delivered: master + youtube + reels + srt · QC green · owner: producer
```

## The QC checklist (copy into the delivery note)

- [ ] `verify` green on every profile
- [ ] story reads muted
- [ ] no frame with two accent elements
- [ ] text inside 90% safe box; reels bottom 35% clear
- [ ] captions match the mix, Persian numerals correct
- [ ] dialogue intelligible on a phone speaker
- [ ] no pop/flicker on cut frames (checked frame by frame)
- [ ] 9:16 and 1:1 re-framed, not scaled
- [ ] poster/first frame chosen deliberately (it is the thumbnail)
- [ ] licences collected, archive complete, build log written

## Platform specs

Numbers, safe areas and per-network quirks: [delivery-specs.md](references/delivery-specs.md).

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Upload looks soft | Re-encoded from a low-CRF proxy, or upscaled | Encode the master at CRF 18 from full-res frames |
| Plays with no sound on iOS | Audio stream missing or 44.1 kHz mismatch | `verify` catches it; mux a 48 kHz AAC track |
| Black first second on the web | No faststart | `-movflags +faststart` |
| Reels version "squeezed" | Scaled instead of re-framed | Build a 9:16 scene |
| Captions out of sync by a shot | SRT generated from an older timing plan | Regenerate with the final `vo-plan` |
| Client re-edits and breaks titles | Only a burned-in MP4 delivered | Also ship the PNG sequence or a ProRes master |
