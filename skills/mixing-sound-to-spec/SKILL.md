---
name: mixing-sound-to-spec
description: Builds the soundtrack for an animation to a delivery spec — music bed, sound effects, dialogue ducking, loudness normalisation and stems. Use when voice, music and effects must be combined, when the mix is too quiet or too loud on a phone, when dialogue is buried under music, or when a master must hit -14 LUFS with -1 dBTP true peak.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "8 · sound"
---

# Mixing to spec

Delivery platforms do not care how the mix sounds in the studio; they normalise
to a number. Hit the number with a clean, dialogue-first mix and the film will
sound the same everywhere.

## When to use this skill

- VO, music and SFX exist and must become one track.
- Dialogue is unintelligible on a phone speaker.
- The upload sounds quieter than everything else in a feed.
- A master needs to pass `cli verify`.

## The spec

| Item | Master | Notes |
|---|---|---|
| Integrated loudness | **−14 LUFS** | platforms turn louder masters down; quieter ones stay quiet |
| True peak | **≤ −1 dBTP** | AAC encoding overshoots; −1.5 for safety |
| Sample rate / layout | 48 kHz, stereo | mono is accepted but stereo is the default |
| Audio codec (delivery) | AAC-LC 256 kb/s | uncompressed WAV for the archive |
| Dialogue level | −18 to −15 LUFS short-term | measured while speaking |
| Music under VO | −18 to −14 dBFS | ducked further when the VO is present |

## Workflow

### 1. Collect stems, name them, never mix raw takes

```
audio/vo/mix_vo.wav        one placed VO stem (all lines, no processing)
audio/music/bed_final.wav  finished music, unmastered
audio/sfx/…                individual cues, named by shot: S02_footsteps.wav
```

A stem must be able to stand alone in a re-mix six months later.

### 2. Duck the music under the voice

```bash
node studio/cli.mjs mix --voice audio/vo/mix_vo.wav --music audio/music/bed_final.wav \
     --out renders/mix_raw.wav --duck 12 --music-gain -8
```

Side-chain compression at ~12 dB of ducking keeps Persian dialogue legible
without the music "pumping": attack ~8 ms, release ~320 ms.

### 3. Add effects on the frame, not near it

An effect that lands 3 frames late reads as a different event. Cut SFX to the
frame, then trim 1–2 frames so it *feels* in sync (sound leads picture by a hair).

### 4. Normalise in two passes

```bash
node studio/cli.mjs normalize renders/mix_raw.wav --out renders/mix_14lu.wav --target -14
```

One-pass `loudnorm` drifts about 1 LU; two-pass (measure, then apply measured
values) lands within ~0.1 LU. The CLI does both passes for you.

### 5. Mux onto picture and verify

```bash
node studio/cli.mjs mux --video renders/master_silent.mp4 --audio renders/mix_14lu.wav --out renders/master.mp4
node studio/cli.mjs verify renders/master.mp4 --profile youtube --duration 14.4
```

### 6. Listen on three systems

1. **Phone speaker** — the real delivery. If a word is lost here, it is lost.
2. **Headphones** — check sibilance (`س`, `ش`) and clicks at edits.
3. **Loud** — check the true peak does not distort after AAC.

Then check the numbers, not the memory:

```bash
node studio/cli.mjs loudness renders/master.mp4
```

## Music without a licence risk

- Commission or license the bed; keep the licence text in `audio/music/LICENCE.md`.
- For animatics and internal review only:
  ```bash
  node studio/cli.mjs temp-bed --out renders/bed.wav --duration 14.4
  ```
  A synthesised pad, deterministic, no rights issues — never ship it as final.

## Mixing numbers that solve real notes

| Note | Change |
|---|---|
| "موسیقی بلند است" | Reduce music gain 3 dB and raise ducking to 14 dB — do not raise the VO |
| "صدا خش دارد" | Check peaks: anything above −3 dBFS on the raw take is clipped |
| "گوینده خسته است" | Re-record, do not EQ; or shorten the line |
| "یکنواخت است" | Add a 2 dB rise into the CTA and 0.4 s of silence before it |
| "در اینستاگرام کم است" | The master is below −14 LUFS; normalise, do not compress harder |

## Output contract

- `audio/vo/mix_vo.wav` — placed, unprocessed dialogue stem.
- `renders/mix_raw.wav` — full mix before loudness work.
- `renders/mix_14lu.wav` — normalised mix, 48 kHz stereo, true peak ≤ −1 dBTP.
- `renders/master.mp4` — picture + mix, `verify` green.
- `audio/LICENCE.md` — provenance for every non-original sound.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Mix sounds loud but flat | Heavy limiting instead of normalising | Two-pass loudnorm, no extra limiter |
| Dialogue buried | No ducking | `mix --duck 12`, music −8 dB |
| Clicks at line edits | Hard cuts without room tone | 20 ms fades, keep room tone under edits |
| Sync drift over the film | Audio at 44.1 kHz mixed with 48 kHz picture | Everything 48 kHz, one sample rate |
| Different loudness per platform | Re-encoded per platform by hand | One −14 LUFS master, platform profiles from it |
