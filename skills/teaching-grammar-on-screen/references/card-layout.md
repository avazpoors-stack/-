# Card layout — the numbers

Everything here assumes 1920×1080, Vazirmatn, and the safe box at 90 %
(x 96…1824, y 108…972). Scale proportionally for other masters.

## Grammar card

```
w = 760 … 900        padding = 34
title = 40 / 700     tag = 22 / 700 (chip h 42, radius 21)
divider = 2 px, 30 % of the soft ink, 18 px under the title
body = 34 / 500      example = 32 / 500
row gap = 0.52 × body size
accent spine = 10 px wide, on the RIGHT edge (RTL), inset 22 px
radius = 24          shadow = x+6 y+10, black 16 %
```

Height is computed by laying the rows out first, then sizing the panel. Never
size a panel by a formula — the last row is the one that escapes.

## The two columns

| Column | Anchor | Direction | Width budget |
|---|---|---|---|
| English example | `text-anchor: start` at `x + pad` | ltr | `w − 2·pad` |
| Persian gloss | `text-anchor: end` at `x + w − pad` | rtl | unbounded — it may run long |
| Persian, below the example | same, y + 1.28 × size | rtl | `w − 2·pad` |

Persian is right-anchored so a too-long line grows *into* the card, never past
its edge. English is measured with `fitSize()` and shrinks until it fits.

## Highlight pill

```
y      = baseline + 0.10 × size
height = 0.14 × size
width  = measured width × 1.12, x − 0.08 × measured
colour = gold #FFB800 (correct state) / red #FF4D4D (error state)
```

A pill that covers the descender of *g/j/p* is too low. If the example has
descenders, raise by `0.03 × size` and drop the height to `0.11 × size`.

## Tint and emphasis

| Element | Fill | Stroke |
|---|---|---|
| Card (paper) | `#FBF7EF` | none |
| Card (dark, over a dark set) | `rgba(15,18,24,0.94)` | none |
| Chip / tag | accent at 16 % | none |
| Correct option | green at 16 % | green 3 px |
| Wrong option (picked) | red at 14 % | red 3 px |
| Neutral option | white at 5 % | white at 22 % |

## Scrim

`rect` full-frame `#080C12` at 0.34 while a card is up. 0.55 only if the card is
the entire beat (no story to keep). Fade in 0.4 s, out 0.5 s — never quicker,
or the scene flashes.

## Caption (dialogue)

```
x = 150, y = 880, w = 1180 (16:9)
plate h = 2.1 × size, radius 18, fill rgba(8,10,14,0.66)
speaker chip on the LEFT: 0.58 × size, accent at 18 %
text right-anchored at x + w − 26
```

Persian caption width cannot be measured; cap the size by character count:
`size = min(size, (w − 60 − chip) / (chars × 0.46))`. This errs small — a
slightly small caption is invisible, an overflowing one is a defect.

## Safe area

Cards and captions live inside the 90 % box. The accent spine sits *on* the
right edge of the card, at least 60 px inside the frame edge, so it survives a
platform crop of 5 %.
