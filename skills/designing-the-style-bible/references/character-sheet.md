# Character sheet — prompt, checks, storage

## Why a sheet and not a portrait

A single portrait encodes one angle. The moment a shot needs a profile, a
three-quarter turn or a back view, the model has no information and invents.
A sheet is the *reference set* for the whole film. It is also the only artefact
that lets a second artist (or a second model) stay on model.

Seeds do not solve this: a seed reproduces a sampling path, not an identity.
Reference images plus a frozen text block do.

## The prompt block (≤ 80 words, reused verbatim)

Write this once, paste it at the **front** of every prompt — models weight the
opening of a prompt most heavily.

```
CHARACTER BLOCK — مراد
Iranian man, 38, 6.5 heads tall, compact build. Round face, close-cropped dark
hair (#221E1C), warm mid-brown skin (#F0C39C), short beard, dark eyes. Signature
outfit: burnt-orange shirt (#FF6B35), charcoal trousers (#242430), off-white
sneakers. Flat vector style, 3 px uniform outline, no gradients, no texture.
```

Then the varying blocks, in this order:

```
POSE: standing, weight on left leg, hands relaxed.
CAMERA: front, eye level, full body.
STYLE: <same words every time — or omit, since the block already says it>
NEGATIVE: photorealistic, 3D render, busy background, extra fingers, props in hands.
```

## The turnaround prompt

```
Character turnaround sheet of [CHARACTER BLOCK].
Five full-body views in one row on a plain light-grey background: front,
three-quarter left, left profile, back, three-quarter right.
Same outfit, same proportions, same colours in every view. Neutral standing pose,
arms relaxed, even studio lighting, no props, no scenery.
Below the row, three head close-ups: neutral, smiling, surprised.
```

## Approval checklist (reject the sheet, not the shot)

- [ ] Height in heads identical across all five views
- [ ] Hairline and beard shape identical front vs back vs profile
- [ ] Accessory (scarf, watch, bag strap) on the **same side** in every view
- [ ] Shoe shape and colour identical
- [ ] Palette matches the bible exactly (sample the pixels; do not trust your eye)
- [ ] Silhouette reads at 10% size (shrink the image — the shape must survive)
- [ ] Face still recognisable when cropped to a 64 px thumbnail

If one panel is wrong, fix **that panel** and re-store the sheet — do not
re-roll the whole set, and never "fix it in the shot".

## Storage

```
bible/refs/<character>/
  turnaround_v01.png        full sheet (approve this one)
  turnaround_v01_crops/     one crop per view (attach these to generations)
  prompt_block.txt          the frozen block, copy-pasted from here only
  palette.txt               sampled hexes: skin, hair, shirt, trousers, shoes
```

Version bumps (`v01 → v02`) only when the design changes; every shot prompt
records which version it used.
