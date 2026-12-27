---
name: animating-scenes-in-code
description: Animates shots as pure functions of time in the SVG render engine — easing, timing charts, the principles of animation translated into code, camera, secondary motion and review loops. Use when a shot must actually move, when motion feels floaty, stiff, linear or over-animated, when a shot needs a beat breakdown, or when writing or refactoring a scene file.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "6 · animation"
---

# Animating in code

A frame is `draw(t)`. Same time, same pixels — no timers, no random, no state.
That single rule buys determinism (re-render shot 12 and get shot 12), parallel
renders, diffable tests, and animation you can debug by reading four numbers.

## When to use this skill

- A shot exists as a blockout and must become animation.
- Motion feels linear, floaty, sticky, or "like a slideshow".
- A client says "make it snappier" and you must translate that into numbers.
- You are writing or refactoring anything under `scenes/`.

## The scene contract

```js
export default {
  id: 'demo', width: 1920, height: 1080, fps: 24, duration: 14.4,
  background: '#121212',
  defs: '…<linearGradient id="…">…',           // static or (ctx) => string
  shots: [
    { id: 'S01_title', from: 0, to: 3.4,
      draw(t, { local, progress, frame, scene }) { return '…svg fragment…'; } },
  ],
};
```

Rules the engine enforces or expects:

1. **Pure.** No `Date.now()`, no `Math.random()` (use `rng(seed)`), no globals.
2. **`t` is global, `local` is per-shot.** Animate with `local`; sequence with `t`.
3. **Return an SVG fragment.** The engine wraps it in `<svg>` with the viewBox.
4. **No NaN.** One NaN kills the whole render. Keep numbers rounded (`round()`).
5. **Shots must tile the timeline** — `cli timing` reports gaps and flashes.

## Workflow for one shot

1. **Break the shot into beats.** Write them down: `0.0 settle → 0.3 head turns
   → 0.9 line starts → 1.6 blink → 2.2 exit`. Four to six beats per 3-second shot.
2. **Block it.** Grey boxes and a capsule at the right positions for the first and
   last beat. Render two stills:
   ```bash
   node studio/cli.mjs still studio/scenes/demo.mjs --time 3.6 --out renders/b1.png
   ```
3. **Add the spine** — the one movement the shot is about. Everything else is
   secondary and must wait for it.
4. **Add secondary motion** — overlap, follow-through, breathing, cloth, a blink.
   Rule: secondary motion amplitude ≤ 25% of the main action's.
5. **Review against the principles** (below), fix, then render the shot range:
   ```bash
   node studio/cli.mjs render studio/scenes/demo.mjs --from 3.4 --to 7.6 --out renders/s02.mp4 --crf 20
   ```
6. **Contact-sheet it** and check poses, not playback — a sheet exposes bad
   silhouettes that playback hides:
   ```bash
   node studio/cli.mjs sheet renders/s02.mp4 --out renders/s02-sheet.png --cols 4 --rows 2 --every 0.4
   ```

## The principles, as code

| Principle | In this engine | Notes |
|---|---|---|
| Squash & stretch | `pose.squash` (`>1` stretch, `<1` squash) | on impacts only; ±8% is plenty |
| Anticipation | a small move in the opposite direction before the main one | 2–4 frames at 24 fps |
| Staging | silhouette + one accent per frame | check in greyscale |
| Straight ahead / pose to pose | `keyframes()` for pose-to-pose, springs for straight-ahead drift | pick one per shot |
| Follow through | `spring()` on the *end* of a movement, offset by 2–3 frames | head, hands, cloth |
| Slow in / slow out | `ease.outCubic`, `ease.inOutCubic` | linear = robot |
| Arcs | interpolate positions on a curve, not a straight line | `lerp` on an angle, not on x/y |
| Secondary action | breathing `breathe()`, blinking `blinkAt()`, `noise1()` drift | amplitude ≤ 25% |
| Timing | frames per action: a blink 3–4, a head turn 6–10, a step 8–12 | at 24 fps |
| Exaggeration | pose angles beyond natural by 10–20% | on the hero pose only |
| Solid drawing | the rig's proportions | never inline a "special" version |
| Appeal | expressions from the fixed set | a new face is a new asset |

## Timing that reads

At 24 fps: **1 second = 24 frames**. Convert every note to frames before coding.

| Action | Frames | Seconds |
|---|---|---|
| blink | 3–4 | 0.14 |
| head turn | 6–10 | 0.3–0.4 |
| hand gesture | 8–12 | 0.4–0.5 |
| step (per foot) | 8–12 | 0.35–0.5 |
| card enter | 10–14 | 0.45–0.6 |
| logo impact | 14 | 0.6 |
| camera push-in | 48–96 | 2–4 |

"It feels slow" → cut frames from the *hold*, not from the action.
"It feels floaty" → shorten the action and add 2 frames of settle.
"It feels stiff" → add overlap (2–3 frames offset) and one arc.

## Easing choices

| Curve | Use for | Avoid for |
|---|---|---|
| `linear` | rotations of a continuous spinner | anything organic |
| `outCubic` | entrances, UI, text | exits |
| `inCubic` | exits | entrances |
| `inOutCubic` | camera moves, reversible changes | 1-frame decisions |
| `outBack` | cards, buttons (slight overshoot) | faces, text |
| `spring` | settle after an impact, secondary motion | the main action of a shot |
| `outElastic` | almost nothing | text, logos, faces |

More curves and worked examples: [motion-cookbook.md](references/motion-cookbook.md).

## Camera

```js
camera({ width: W, height: H, zoom: 1 + 0.04 * progress, x: -20 * progress })
```

- Zoom 1.00 → 1.06 over 3 s is a strong, subtle push-in.
- Never zoom more than 1.15 on vector art — the line weights start to lie.
- Pan by moving `x/y`, and move the whole set, not the actor alone (that is
  staging, not camera).
- Add `shake` only for impact, 1–2 px, decaying.

## Performance (measured on 2 vCPU)

| Resolution | fps rendered | 15 s film |
|---|---|---|
| 960×540 | ~70 | 5 s |
| 1920×1080 | ~16–30 | 20 s |

If a render is slow, the draw call is doing too much: count elements per frame
(> 400 is a smell), remove per-frame text shaping where possible, or drop to
`--scale 0.5` while iterating and only render the full frame for review.

## Review loop

```bash
node studio/cli.mjs timing studio/scenes/demo.mjs   # frame accounting
node studio/cli.mjs still  … --time <beat>          # pose check
node studio/cli.mjs render … --from A --to B        # shot check
node studio/cli.mjs sheet  …                        # silhouette check
```

Approve poses on stills, motion on playback, and pacing on the animatic. Mixing
those three reviews is how notes contradict each other.

## Acting: a track, not a pose list

A character that is placed at a position and posed once is a cut-out that slides.
Give every actor a **track** — one declarative object sampled at `t` — and blend
three layers instead of assigning one pose:

```
BASE     idle breathing (standing) or the walk cycle (phase = distance ÷ stride)
GESTURE  weighted targets from a small library, each with a 0.28 s fade envelope
FACE     expression, gaze, blink, and lip-sync visemes from the spoken line
```

```js
const sara = performance({
  style: 'sara', x: 860, y: 1010, seed: 0.6,
  walk: [{ at: 0.4, dur: 2.8, fromX: 2080, toX: 860 }],
  lines: [{ at: 3.2, to: 10.6, text: 'مامان، امروز در کلاس …' }],
  gestures: [{ at: 4.0, dur: 2.6, type: 'present' }],
  looks: [{ at: 2.0, to: [-0.9, 0], hold: 18 }],
  moods: [{ at: 0, type: 'happy' }],
});
sara.draw(t);   // fully performed
```

Rules that keep it honest:

1. **Enter by walking.** No character appears in frame without crossing the edge;
   distance, not time, drives the foot phase, so feet never skate.
2. **Speak with a mouth.** A line without a lip-sync window is a subtitle, not acting.
3. **Elbows bend inward, not outward.** In this rig `a1` is measured from straight
   down and `a2` adds to it; a hand in front of the waist is `a1 ±8, a2 ∓40`. Splayed
   straight arms (`a1 ±38, a2 ±4`) read as a T-pose and kill the acting.
4. **Left is negative.** `a1 > 0` swings toward +x for *both* arms — mirroring the
   number is always a bug.
5. **Never stop moving.** Between gestures the base layer keeps breathing; a frozen
   actor is the tell that separates a film from a slideshow.

## Camera without a camera operator

One slow move per scene is enough to keep the frame alive: a 2–4 % push, a pan
under 40 px, both linear in local time. Write it as a transform on the whole scene
so it never fights the staging:

```js
const p = local / duration;
const s = 1 + 0.03 * p;
`translate(960 540) scale(${s}) translate(${-960 - 20 * (p - 0.5)} -540)`
```

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Everything moves at once | No spine | Pick the one movement; delay the rest |
| Text "wobbles" | Sub-pixel positions each frame | `round()` positions to whole pixels |
| Motion is smooth but dead | Only easing, no overlap | Add 2–3 frame offsets and one arc |
| Determinism broken (frame 100 ≠ frame 100) | `Math.random()` or `Date.now()` | `rng(seed)` / derive from `t` |
| Render explodes at one frame | NaN from a divide by zero (`/ (to - from)`) | Guard with `Math.max(1e-6, …)` |
| Shot feels like a slide transition | Everything enters with the same curve and duration | Vary duration per element, stagger 2–4 frames |
| Character reads as a moving cut-out | Static pose + translate | Give them a track: walk cycle, gestures, gaze, blink, lip-sync |
| Arms splay like a doll | Elbows posed outward (`a1 ±38, a2 ±4`) | Bend inward: `a1 ±8, a2 ∓40`; check the gesture grid at full size |

## Output contract

A finished shot: renders clean at full resolution, its frames are accounted for
by `cli timing`, poses read at thumbnail size, secondary motion present, no
placeholder colour, and a contact sheet reviewed by the director.
