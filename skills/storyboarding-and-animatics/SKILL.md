---
name: storyboarding-and-animatics
description: Turns a shot list into storyboard panels, a code blockout and a timed animatic with temporary sound so pacing is judged before animation. Use when planning camera and staging, when a film feels slow or confusing and needs a re-cut, when you need a preview to show a client, or when deciding whether a shot is ready to animate.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "3–4 · storyboard & animatic"
---

# Storyboard → blockout → animatic

The animatic is the cheapest place to be wrong. At this stage a re-cut costs
minutes; after colour it costs days. Everything here is built to make the cut
arguable while it is still free.

## When to use this skill

- A shot list exists and the film has to be *seen* before it is drawn.
- A client asks "how long does it feel?" — show an animatic, not a description.
- A film feels slow, confusing or weightless, and you must find the shot that
  causes it.
- You need to decide staging and camera for a shot before animating it.

## Three artefacts, in order

| Artefact | Resolution | Purpose | Who reads it |
|---|---|---|---|
| Panel sheet | 1600 px wide contact sheet | composition, camera, staging | director, client |
| Blockout scene | 0.5×, 12 fps | timing of *blocking* | animator |
| Animatic | 0.5–1×, 12–24 fps + temp VO/music | pacing, story clarity | everyone, and it is a gate |

## Workflow

### 1. Panels — one per shot, cheap and specific

Each panel fixes exactly four things: **framing** (shot size), **subject
placement**, **camera angle/direction**, and **the key pose**. Nothing else.

- Draw or generate at 16:9, keep one consistent style for all panels.
- Mark screen direction with an arrow; write the shot id in the corner.
- A panel with two possible readings is a shot you have not designed.

Keep panels in `storyboard/panels/S01.png` … and assemble a sheet:

```bash
# after exporting a silent blockout: one image, all shots, in order
node studio/cli.mjs sheet renders/blockout.mp4 --out renders/panels.png --cols 4 --rows 2 --every 2
```

### 2. Blockout in code — the shot in the engine, not in a drawing app

Scaffold from `templates/project/scenes/main.mjs`, which reads `shotlist.csv` and
renders one timed card per shot. Replace each shot's `draw()` with grey boxes for
set, a capsule for the actor, and the camera move:

```js
draw(t, { local, progress }) {
  const zoom = 1 + 0.06 * progress;             // push-in over the shot
  return camera({ width: W, height: H, zoom },
    rect({ x: 380, y: 300, width: 900, height: 560, fill: '#1B1B1F' }),
    actor({ x: 620 + 120 * progress, y: 866, height: 640, pose: poses.walk(progress) }),
  );
}
```

Rules: grey blocks, no colour polish, no polish at all — if it only works
because of the gradient, it does not work.

### 3. Animatic — timing with sound

```bash
node studio/cli.mjs vo-plan --script script.txt --wpm 150 --fps 12 --srt renders/vo.srt
node studio/cli.mjs temp-bed --out renders/bed.wav --duration 14.4
node studio/cli.mjs render projects/<name>/scenes/main.mjs \
     --out renders/blockout.mp4 --scale 0.5 --fps 12
node studio/cli.mjs mux --video renders/blockout.mp4 --audio renders/bed.wav --out renders/animatic.mp4
```

Render at **12 fps** — half the frames, same information about pacing. Keep
24 fps for any motion that must be judged (fast actions, whips).

### 4. Read the animatic like an editor

Watch it three times, each time for one thing:

1. **Story** — muted. Can you tell what happens without sound? If not, the
   panels are ambiguous, not the animation.
2. **Pacing** — with sound. Note the second you get bored or lost; that second
   belongs to a specific shot id.
3. **Rhythm** — count cuts. A 15 s film with 4 shots is slow; with 14 shots it is
   a montage. Either can be right, but it must be a decision.

Fix by editing `shotlist.csv` (durations, insert `S03b`), re-run
`cli project`, re-render. Three passes is normal; ten means the script is wrong.

### 5. The gate (G3)

Approve the animatic in writing when:

- [ ] the story reads with the sound off,
- [ ] every shot ≥ 8 frames unless it is a deliberate flash,
- [ ] VO lines fit their shots (from `vo-plan`),
- [ ] no shot exists without a reason,
- [ ] client/director has heard the pacing, not just seen stills.

Log it: `2026-12-26 · G3 · animatic v03 approved, 346 frames · owner: director`.

## Coverage and staging cheat sheet

| Need | Shot | Note |
|---|---|---|
| Establish a space | WS | hold ≥ 1.5 s before a cut-in |
| Emotion | CU/MCU | eye line matters more than mouth |
| Action clarity | MS + a wide | the wide proves the space, the MS sells the effort |
| Object importance | INSERT | 0.8–1.5 s is enough; longer feels like an advert |
| Transition | — | cut on action, not on stillness |

More in [coverage-and-staging.md](references/coverage-and-staging.md).

## Output contract

- `storyboard/panels/` + `renders/panels.png` sheet.
- `renders/blockout.mp4` (0.5×, 12 fps) and `renders/animatic.mp4` (with temp sound).
- `renders/vo.srt` timing plan.
- A signed G3 line in `docs/decisions.md`.

## Common failures

- **Skipping the blockout** → timing decisions get made inside animation, where they are expensive.
- **Polishing the animatic** → the client reviews the gradient, not the pacing.
- **Rendering the animatic at 24 fps full-res** → 5× the render time for the same decision.
- **Fixing pacing by re-rendering instead of re-cutting the CSV** → the CSV is the source of truth; keep it that way.
