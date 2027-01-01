# AGENTS.md — how an agent should use this repo

You are working in an animation studio repo. The knowledge lives in `skills/`,
the precision lives in `studio/`. Read this file first, then load **one** skill.

## Loading order

1. This file (context: what the repo is).
2. `skills/directing-animation-productions/SKILL.md` if the task is vague
   ("make a film", "what's next", "review this").
3. Otherwise load the **one** skill matching the task, then only the
   `references/` file it points at.

Do not load several skills "for context". Each `SKILL.md` is written to be
sufficient on its own for its stage.

## Task → skill

| The user wants | Skill |
|---|---|
| Start a project, plan stages, triage notes, decide "is it ready" | `directing-animation-productions` |
| Script, beats, shot list, runtime estimate, Persian copy | `writing-script-and-shot-list` |
| Look, palette, type, character sheets, image prompts | `designing-the-style-bible` |
| Storyboard panels, blockout, animatic, pacing | `storyboarding-and-animatics` |
| A character that stays consistent, poses, lip-sync shapes | `rigging-vector-actors` |
| Make a shot move, fix floaty/stiff motion, camera | `animating-scenes-in-code` |
| Teach a grammar point in-story, grammar card, highlight, intonation | `teaching-grammar-on-screen` |
| End-of-film quiz, pause + answer reveal, distractors | `building-quiz-scenes` |
| Narration, casting, VO timing, mouth sync | `directing-voice-performance` |
| Music, SFX, ducking, loudness, mix | `mixing-sound-to-spec` |
| Render, encode, proxies, "export looks bad" | `rendering-and-encoding` |
| Final checks, platform versions, delivery package | `qc-and-delivering` |

## Commands you will actually run

```bash
bash tools/bootstrap.sh                       # once per machine
node studio/cli.mjs doctor                    # environment sanity
node studio/cli.mjs check                     # validate skills + scenes
node studio/cli.mjs project projects/<name>   # validate shot list, print board
node studio/cli.mjs still  <scene> --time 6 --out renders/s.png [--guides]
node studio/cli.mjs render <scene> --out renders/x.mp4 --scale 0.5 --fps 12
node studio/cli.mjs timing <scene>            # frame accounting
node studio/cli.mjs vo-plan --script script.txt --wpm 145 --srt renders/vo.srt
node studio/cli.mjs mix --voice a.wav --music b.wav --out renders/mix.wav
node studio/cli.mjs normalize renders/mix.wav --out renders/mix_14lu.wav
node studio/cli.mjs mux --video v.mp4 --audio a.wav --out renders/master.mp4
node studio/cli.mjs verify renders/master.mp4 --profile youtube --duration 14.4
node studio/cli.mjs sheet renders/master.mp4 --out renders/sheet.png
```

## Non-negotiable rules

1. **Frame = pure function of time.** No `Math.random()` (use `rng(seed)` from
   `#studio/time.mjs`), no `Date.now()`, no state between frames.
2. **`shotlist.csv` is the only source of timing.** Change durations there, not
   in scene code; then run `cli project`.
3. **Iterate cheap, decide expensive.** Proxy renders while working, full
   resolution only for review.
4. **Never claim a delivery without `cli verify`.** Quote the failing check
   verbatim instead of guessing.
5. **Persian content is RTL.** `direction: rtl`, one `<text>` per line, keep
   ZWNJ (نیم‌فاصله), Persian digits in copy.
6. **Edits to `studio/lib/*` are cross-cutting.** They affect every scene: run
   `node studio/cli.mjs check` and re-render the demo after changing them.
7. **Don't invent gate approvals.** If a gate is not signed in
   `docs/decisions.md`, say so.

## Style of answering

- Answer in the user's language (Persian by default in this repo).
- Give the next concrete command, not a lecture.
- When something is wrong, quote the tool output (error, verify line) and fix it.
- Keep the numbers: fps, frames, seconds, LUFS.

## The series

`docs/series/` holds a six-episode animated series adapted from the grade-9 book.
Start at its `INDEX.md` (generated), and read `HANDOFF.md` before writing any
line of dialogue. Five gates, one command:

```bash
npm run gates     # vocabulary, runtime budget, voice separation, index drift, engine
```

## Repo map

```
README.md            overview (Persian)
AGENTS.md            this file
docs/                research, pipeline, tech decisions, quality bar
skills/              12 SKILL.md packages (+ references/)
studio/              render engine: cli.mjs + lib/ + scenes/ + assets/fonts
templates/project/   scaffold: project.json, shotlist.csv, bible, scenes/main.mjs
tools/               bootstrap.sh, build-demo.sh
projects/            real projects (scaffolded, git-ignored renders)
docs/series/         the six-episode series: bible, voices, screenplays, index
```
