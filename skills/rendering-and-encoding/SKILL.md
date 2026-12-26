---
name: rendering-and-encoding
description: Renders scenes to frames and encodes delivery-grade video — deterministic frames, proxies, H.264 settings, faststart, PNG sequences for NLEs, contact sheets and automated checks. Use when rendering a shot or a film, when an export looks soft, banded or refuses to play, when a render is too slow, or when the same frame must come out byte-identical twice.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "9 · render"
---

# Rendering and encoding

Rendering is the only stage where "it looks fine on my machine" is not an excuse:
the output either passes the numbers or it does not.

## When to use this skill

- A scene must become a file.
- An export is soft, banded, blocking, or the platform re-encodes it badly.
- A render takes too long and iteration is suffering.
- A frame must be reproducible for review or regression.

## The render chain

```
draw(t) → SVG string → resvg (Rust) → raw RGBA → ffmpeg (libx264) → MP4
```

No browser, no timers. Two consequences worth knowing:

- **Determinism**: frame N is a pure function of the scene; re-rendering gives the
  same pixels. Contact sheets can be diffed, and a "random" flicker is always a
  bug, never a mystery.
- **Speed**: piping raw frames into ffmpeg skips thousands of PNGs on disk.
  Measured on 2 vCPU: ~70 fps at 960×540, ~16–30 fps at 1920×1080.

## Workflow

### 1. Iterate on a proxy, decide on the master

```bash
# while animating: half resolution, fast preset
node studio/cli.mjs render studio/scenes/demo.mjs --out renders/proxy.mp4 --scale 0.5 --preset veryfast --crf 24

# review: full resolution for the shots under review only
node studio/cli.mjs render studio/scenes/demo.mjs --from 3.4 --to 7.6 --out renders/s02.mp4 --preset medium --crf 18
```

Never send a proxy to a client without saying it is one.

### 2. Check the frame accounting before the long render

```bash
node studio/cli.mjs timing studio/scenes/demo.mjs
```

`worn` frames, gaps, or shots under 8 frames are cheap to fix now and expensive
to discover in a 20-minute render.

### 3. Encode to spec

The CLI already applies these; know them because one day you will type ffmpeg by
hand:

```
-c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high -level 4.1
-g <2×fps> -movflags +faststart -c:a aac -b:a 256k -ar 48000 -ac 2
```

| Setting | Why | Wrong value looks like |
|---|---|---|
| `-crf 18` | visually lossless for flat vector art | `28` → banding in gradients |
| `-preset slow` | better quality per bit | `ultrafast` → blocking |
| `-pix_fmt yuv420p` | every player supports it | `yuv444p` → black screen on phones |
| `-profile:v high -level 4.1` | platform recommendation | rejected by older devices |
| `+faststart` | moov atom first, starts playing immediately | long wait on upload |
| `-ar 48000` | matches the mix | resampled drift, clicks |

Master for archive: `-crf 16 -preset slower`, plus a ProRes or PNG sequence if
the client may re-edit.

### 4. Verify before you deliver

```bash
node studio/cli.mjs verify renders/master.mp4 --profile youtube --duration 14.4
node studio/cli.mjs probe  renders/master.mp4
node studio/cli.mjs sheet  renders/master.mp4 --out renders/sheet.png --cols 4 --rows 2 --every 2
```

`verify` fails on: wrong resolution, wrong fps, non-`yuv420p`, missing faststart,
missing/short audio, loudness outside the profile, duration drift.

### 5. Keep the working files

- `renders/frames/` (via `--png-dir`) when an NLE or After Effects must take over.
- `renders/master_silent.mp4` separate from `renders/master.mp4` (audio is muxed,
  not baked, so a re-mix never re-renders picture).

## Speed troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Render crawls at 1080p | Too many elements per frame | Count them; > 400 is a smell |
| Text-heavy frames are slow | Text shaping every frame | Pre-render static text to a `defs` symbol or reuse a group |
| One frame takes forever | A filter/blur over a huge area | Replace blur with a gradient |
| Disk I/O spikes | Writing PNGs per frame | Drop `--png-dir`; pipe raw frames (default) |
| Render restarts repeatedly | NaN in draw() | Guard divisions; `round()` all numbers |

## Output contract

- Proxy for iteration, master for approval, both named with version + date.
- `verify` green for every profile in `project.json` → `deliverables`.
- Contact sheet reviewed shot by shot.
- Silent master kept separately from the muxed master.
