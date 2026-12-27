---
name: rigging-vector-actors
description: Builds a reusable vector actor rig in code — proportions, joints, pose library, visemes, expressions and on-model checks. Use when a character must stay consistent across shots, when adding a new character or a new pose, when a face or limb looks wrong, when syncing a mouth to voices, or when converting an approved character sheet into numbers the renderer can use.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "5 · assets"
---

# Rigging vector actors

When the film is drawn by code, "on model" is a mathematical property: the same
`actor()` call with the same `height` produces the same silhouette in shot 1 and
shot 40. The rig is the character's model sheet.

## When to use this skill

- A character appears in more than one shot.
- A new pose or gesture is needed (point, wave, sit, shrug).
- A face reads wrong (eyes too low, hair seam, mouth too wide).
- A voice track needs lip-sync.
- A character sheet has been approved and must become numbers.

## The rig in this repo

`studio/lib/rig.mjs` — pure functions, no state, no DOM:

```js
import { actor, poses, blinkAt } from '#studio/rig.mjs';

actor({
  x: 640, y: 877,            // feet position (ground line)
  height: 700,               // total height in px — the primary scale control
  pose: poses.wave(t),       // named pose or a raw pose object
  expression: 'happy',       // neutral | happy | surprised | skeptical | sad | determined
  blink: blinkAt(t),         // 0 open … 1 closed
  viseme: 'A',               // rest A O U E I M F S L
  facing: 1,                 // 1 / -1 (mirrors the whole actor)
  colors: { shirt: '#FF6B35', skin: '#F0C39C' },
});
```

Everything is relative to `height`, so an actor scales without breaking
proportions — the same reason a model sheet carries head-units instead of pixels.

## Proportions (locked defaults)

| Part | Value | Note |
|---|---|---|
| head radius | `0.100 × height` | ~5 heads tall, stylised |
| shoulder line | `0.772 × height` from ground | |
| hip line | `0.440 × height` | legs slightly longer than torso |
| torso width | `0.180 × height` | taper via the torso path, not a rect |
| upper/lower arm | `0.163 × height` each | |
| upper/lower leg | `0.220 × height` each | hip + 2 segments = ground |
| arm/leg thickness | `0.047 / 0.062 × height` | round caps, 2 bones |
| shoulder joints | `±0.44 × torso width` | |

Change these only in the style bible and only with a decision-log line — every
existing shot inherits the change.

## Angles

`bone(x, y, deg, len)` returns `x + sin(deg)·len, y + cos(deg)·len`, so degrees are
measured from **straight down** and positive values swing toward **+x on screen**:

| `a1` | upper arm points |
|---|---|
| `0` | straight down |
| `+90` | horizontal, to the right of screen |
| `±180` | straight up |
| `-90` | horizontal, to the left of screen |

`a2` is added to `a1` for the forearm, so the forearm's absolute angle is `a1 + a2`.

Two consequences that cause most of the bugs in this rig:

1. **A left arm is negative.** There is no mirroring: `a1 = +40` swings right for
   *both* arms. `armL` needs `-40` to swing left. Positively-signed `armL` puts the
   hand across the chest.
2. **Elbows bend inward with the opposite sign to the upper arm.** Hands in front
   of the waist are `armR { a1: +10, a2: -42 }` and `armL { a1: -10, a2: +42 }`.
   A straight arm `{ a1: ±38, a2: ±4 }` reads as a splayed doll, not a gesture.

Resting arms: `armR { a1: 8, a2: -16 }`, `armL { a1: -8, a2: 16 }`. Check any new
pose in a rendered grid at full size before wiring it into a scene — a 14-pose
contact sheet at 0.5 scale hides crossed arms and detached hands.

## Preparing a hair fix in one paragraph (a real lesson)

Hair drawn as an arc whose centre is not the head centre leaves a skin seam:
the arc's apex sits *inside* the skull, and the exposed ring looks like a bald
band. The rig now draws the hair as an arc through the horizontal diameter plus a
fringe, clipped by a circle of the skull (`clipCircle`). If a character needs a
new hairstyle, keep the clip and change the fringe — never remove the clip.

## Adding a new character

1. Approve a turnaround (see `designing-the-style-bible`).
2. Copy the sheet's numbers into a character block in the scene:
   ```js
   const MERAD = { shirt: '#FF6B35', shirtDark: '#C74E20', pants: '#242430', skin: '#F0C39C', hair: '#221E1C', shoe: '#3B3B47' };
   ```
3. Vary **only** colour and `height` for a first pass. Silhouette differences
   (beard, hat, bag) belong in the rig as optional parts — add them behind a flag
   so no other character changes.
4. Render one still per expression and compare against the sheet with a contact
   sheet; if a panel mismatches, fix the rig, not the shot.

## Poses and gestures

`poses` ships with `idle`, `walk(phase)`, `wave(t)`, `present(t)`, `point(t)`,
`jump(t)`. A larger, corrected library lives in `studio/lib/perform.mjs`
(`GESTURES`: raise, lower, point, present, stir, reach, carry, shrug, think, nod,
lean, pickup, clap) together with the `track()` that blends base, gesture and face
layers. Prefer `track()` over hand-mixing poses: it owns the fades, the walk phase
and the gaze. Poses are functions of time, so they are deterministic and blend:

```js
const pose = { ...poses.walk(0.4), ...poses.wave(0.8) };  // walk + wave
```

Blend order matters: later keys win. For a walk that stops, ramp `walk` out with
`clamp` on its amplitude rather than switching poses in one frame.

## Lip-sync with visemes

Eleven mouth shapes cover Persian for a stylised film:

| Viseme | Persian letters | Shape |
|---|---|---|
| `A` | آ ا | wide open |
| `E` | اِ | medium, wide |
| `I` | ای | thin, wide |
| `O` | اُ | round, medium |
| `U` | او | small, round |
| `M` | م ب پ | closed line |
| `F` | ف و | lower lip on teeth |
| `S` | س ص ز ذ ض ظ ث | narrow slit |
| `L` | ل ر ن د ت … | small open |

Get the sequence from the timing plan, not by eye:

```bash
node studio/cli.mjs vo-plan --script line.txt --fps 24 --json
```

A viseme holds **2–4 frames** at 24 fps; change on the syllable, never per frame.
Mouth shapes on a flat face do not need phoneme accuracy — they need rhythm and
closure on bilabials (`M`), which is where the illusion lives.

## Quality bar

- The same character has the same height across shots unless the script says otherwise.
- Feet touch the ground line; a shadow anchors the contact.
- Eyes and mouth move within the face, never on the silhouette edge.
- Blinks happen every 2.6–3.6 s, offset per actor, 3–4 frames long.
- Expressions change on a beat, not continuously.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Character floats | No ground shadow / wrong `y` | `y` = ground line; add shadow ellipse |
| Head looks glued to torso | Head centre too low | `headCY = shoulderY − 1.02 × headR` |
| Limbs look like sticks | Two bones with identical width | Taper the lower segment to ~0.92× |
| Mouth drifts off face | Viseme scaled about the wrong origin | Mouth is placed in head-local space, scaled by `mouthOpen` |
| Character changes size between shots | `height` set per shot by eye | Set it once per scene from the shot list |
