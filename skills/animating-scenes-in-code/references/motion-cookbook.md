# Motion cookbook — worked recipes

All snippets assume:

```js
import { clamp, ease, lerp, norm, spring, tween, breathe, blinkAt, impact, keyframes } from '#studio/time.mjs';
import { actor, poses } from '#studio/rig.mjs';
import { g, rect, text, xform, camera, circle } from '#studio/svg.mjs';
```

## 1. Element entrance (card, text, icon)

```js
const p = clamp(local / 0.5);                    // 12 frames at 24 fps
const y = lerp(28, 0, ease.outCubic(p));
const o = clamp(p * 1.6);
xform({ y, opacity: o }, rect({ x: 0, y: 0, width: 400, height: 220, rx: 24, fill: '#1B1B1F' }))
```

Stagger siblings by 2–4 frames; identical durations read as a spreadsheet.

## 2. Impact / settle (logo, landing)

```js
const s = spring(local, { from: 0.76, to: 1, stiffness: 130, damping: 17 });
xform({ scale: s }, logoMark(...))
```
Add a 2-frame squash after a landing: `squash: 1 - 0.08 * Math.exp(-8 * (local - at))`.

## 3. Anticipation → action → settle

```js
const a = norm(local, 0.0, 0.12);                // 3 frames of anticipation
const b = norm(local, 0.12, 0.5);                // the action
const angle = -8 * ease.outCubic(a) + 104 * ease.inOutCubic(b);
```
The sign flip is the anticipation; without it the move looks weightless.

## 4. Arcs (hand travels on a curve, not a straight line)

```js
const th = lerp(-0.6, 1.1, ease.inOutCubic(p));  // sweep an angle
const x = cx + Math.cos(th) * r;
const y = cy + Math.sin(th) * r;
```
Interpolating `th` gives an arc; interpolating `x,y` separately gives a chord.

## 5. Reset-safe keyframes

```js
const scale = keyframes(local, [
  [0.0, 0.6], [0.2, 1.08, 'outBack'], [0.35, 1.0], [2.6, 1.0], [2.9, 0.98, 'inCubic'],
]);
```
The per-segment easing is the third element — the only way to get "snap in, hold,
ease out" without stacking tweens.

## 6. Secondary motion: breathing + drift

```js
const bob = Math.sin(t * 1.6) * 3 + noise1(t * 2, 11) * 2;
const sway = noise1(t * 0.8, 3) * 1.5;   // px, head/hand only
```
`noise1` is deterministic and smooth; `Math.sin` alone reads as a metronome.

## 7. Overlap (follow-through)

```js
const lead = ease.outCubic(norm(local, 0.2, 0.6));      // body
const hand = ease.outCubic(norm(local, 0.24, 0.66));    // hand, 1 frame late
```
One or two frames of delay per joint is the whole trick.

## 8. Camera push with a moving subject

```js
camera({ width: W, height: H, zoom: 1 + 0.05 * progress, x: -30 * progress },
  actor({ x: 640 - 60 * progress, y: 877, height: 700, pose: poses.walk(progress * 2) }))
```
Move the actor *less* than the camera pushes, or the push reads as a pan.

## 9. Text tracking-in (Persian)

```js
text({ x: W / 2, y: 700, size: 150, weight: 700,
       letterSpacing: lerp(26, 0, ease.outCubic(norm(local, 0.2, 1.3))),
       children: 'بدنه' })
```
Negative tracking at the end tightens a wordmark; keep ≥ -2 so joining letters
never collide.

## 10. Flash-cut / whip transition

```js
if (t > cut - 0.09) return rect({ x: 0, y: 0, width: W, height: H, fill: '#F5F2EE', opacity: 0.9 - 10 * (t - (cut - 0.09)) });
```
Two frames of a light frame reads as a whip-pan without any blur.

## Numbers worth memorising

- 8 frames = the shortest shot that is still a shot.
- 3–4 frames = a blink; 2 frames = a visible pop.
- 12 frames = one beat at 120 bpm.
- 0.4 s = the natural duration of a hand gesture.
- 25% = the maximum amplitude of secondary motion relative to the main action.
