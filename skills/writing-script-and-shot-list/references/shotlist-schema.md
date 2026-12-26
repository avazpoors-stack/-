# shotlist.csv — field reference

Ten columns, fixed order. Extra columns are allowed (they are ignored by the
validator) but never reorder or rename these.

| Column | Type | Required | Rules | Example |
|---|---|---|---|---|
| `id` | string | yes | `S` + 2–3 digits, optional letter suffix. Unique. Never renumber. | `S03b` |
| `scene` | string | yes | Short beat name, reused across shots of the same beat. | `features` |
| `seconds` | number | yes | Planned duration. Sum must equal `target_duration` ±5%. | `3.8` |
| `shot_size` | enum | yes | `WS` wide, `MS` medium, `MCU` medium close, `CU` close, `ECU` extreme close, `INSERT`, `OTS` over-the-shoulder, `POV`. | `MCU` |
| `camera` | string | yes | `static`, `push-in`, `pull-out`, `pan-l`, `pan-r`, `tilt-up`, `hand-held`, `whip`. | `push-in` |
| `action` | string | yes | One sentence, present tense, physical. What the audience sees. | `مراد وارد می‌شود، می‌ایستد` |
| `dialogue` | string | no | VO line, or `-`. Keep ≤ 12 words. | `فصل یک.` |
| `assets` | string | no | `|`-separated asset keys that must exist before layout. | `merad|home` |
| `sfx` | string | no | Cue names for the sound stage. | `footsteps|cloth` |
| `status` | enum | yes | `planned`, `layout`, `animated`, `comped`, `approved`, `retake`. | `animated` |

## Why these rules exist

- **`seconds` is the only timing source.** Scene code reads it; if you also
  hard-code durations in `draw()`, the two drift and the animatic stops matching
  the shot list.
- **`assets` is a pre-flight list.** Layout that starts before an asset exists
  produces placeholder geometry that survives into comp.
- **`status` is written in one vocabulary** so `cli project` can count work:
  `animated=2 layout=1 planned=1`.
- **Suffix ids (`S03b`)** absorb inserts without invalidating render logs,
  review rounds and delivered notes.

## Minimal valid example

```csv
id,scene,seconds,shot_size,camera,action,dialogue,assets,sfx,status
S01,title,2.0,INSERT,static,"لوگو باز می‌شود",-,logo,whoosh,animated
S02,problem,3.0,MS,push-in,"مرد روی کاناپه می‌نشیند","هر روز همین.",merad|home,amb,planned
```

## Validation output

```
$ node studio/cli.mjs project projects/badane-reel-01
4 shots · 346 frames · 14.4s / target 14.4s
status: animated=2 layout=1 planned=1
  ✓ project valid
```

Errors name the CSV line number (`shotlist.csv:5: missing "camera"`), so fixing
never requires guessing.
