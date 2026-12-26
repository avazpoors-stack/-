---
name: building-quiz-scenes
description: Designs end-of-film comprehension quizzes as timed scenes — question pacing, a visible pause for thinking, answer reveal, distractors that diagnose the actual error, and scoring cards. Use when a lesson video must end with questions, when a quiz feels rushed or unfair, when distractors are too easy to eliminate, or when quiz timing must be computed instead of guessed.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "5 · teaching layer"
---

# Building quiz scenes

A quiz shot is a timing problem wearing a design costume. The card is trivial to
draw; getting the pause right is what makes it teach. Get the pause wrong and the
best-written question becomes a decorative rectangle.

## When to use this skill

- A lesson, course video or explainer must end with N questions.
- The quiz feels rushed ("I couldn't even read the options").
- Distractors are so wrong they can be eliminated without knowing the rule.
- Quiz timing is a guess (`8 s each, I think`) instead of a computed number.
- There is a requirement for "a pause and then the answer".

## Timing is a computation, not a number

```js
export const quizBeat = ({ options = 4, pause = 2.4, prompt = 2.2, perOption = 1.0 }) => ({
  revealAt: prompt,                                   // when options start appearing
  answerAt: prompt + options * perOption + pause,     // when the tick lands
  total:    prompt + options * perOption + pause + 2.6,
});
```

| Component | Seconds | Why |
|---|---|---|
| prompt | 1.4–2.2 | read the question stem |
| perOption | 0.9–1.1 | read one option; four options ≈ 4 s |
| **pause** | **2.4–3.0** | think, decide, commit — the teaching window |
| reveal | 0.3–0.5 | tick, colour, settle |
| read-back | 2.5–3.0 | see the right answer once more |

Under 2.4 s of pause, learners report the quiz as unfair; over 4 s, the film
stalls. 2.6 s is the value that survives both complaints — use it unless the
audience is very young (add 0.6 s) or the content is aural only (minus 0.4 s).

On screen the pause must be **visible**: a closing ring, a shrinking bar, or a
counter. An invisible pause is read as a broken render.

## Distractors that diagnose

Build each wrong option from a real error, and know which one it is:

| Distractor | Diagnoses |
|---|---|
| `Sara go to school.` | dropped third-person **-s** |
| `Sara does go school.` | over-applied auxiliary |
| `Sara going school.` | tense/aspect confusion |
| `Does you like…?` | auxiliary not agreeing with person |
| `Yes, she do.` | short answer echoing the wrong auxiliary |
| `This is I sabzeh.` | subject pronoun instead of possessive |

Rules:

1. **One distractor per known error.** Four options = three teachable mistakes,
   not three random strings.
2. **Same length, same shape.** If the right answer is the only one with a
   capital letter, the quiz tests nothing.
3. **Never two right answers.** Check the tense and the person independently.
4. **The correct option is not always in the same slot.** Vary A–D across the
   set; keep an explicit `answer` index in data, never in the layout code.

## Scene structure

```
intro   5–8 s   what this is, how many questions, that there is a pause
per Q  14–15 s  7 × BEAT (see above)
outro   6–12 s  what the learner can now do, in their language
```

Five questions is the sweet spot for a 7–9 minute lesson; more than seven and
the film becomes a test. Put the score on screen only if the viewer can do
something with it (a worksheet number, a QR, a next step). A score with no next
step is a dead end.

## The reveal

- tick **inside** the option row, not floating beside it — the association must
  be physical;
- correct row: green fill 16 %, green stroke 3 px, ✓ at 70 % of row height;
- the picked-wrong row, if you show one: red at the same weight, ✗;
- never animate the tick with bounce — a quiz is a verdict, not a toy;
- hold the revealed state for ≥ 2.5 s before the next question.

## Anti-patterns

| Smell | Why it fails | Fix |
|---|---|---|
| Options appear at once, answer 1 s later | no thinking time | use `quizBeat` |
| Answer appears *with* the question | teaches nothing | reveal at `answerAt` |
| All four options are same-error variants | one rule, no diagnosis | mix three different errors |
| Quiz after credits / after the moral | viewers leave | quiz is the last teaching beat, then 6 s of closing |
| Score, no next step | dead end | name the next exercise, file or page |
| Random Answer order hard-coded in layout | impossible to vary | `answer` index lives in the question data |

## Checklist

- [ ] Every question's timing comes from `quizBeat()`, not a hand-picked number.
- [ ] Pause ≥ 2.4 s and is visible on screen.
- [ ] Distractors map to named errors, same shape, same length.
- [ ] `answer` index is data, varied across the set.
- [ ] Correct row held ≥ 2.5 s after reveal.
- [ ] Outro states what the learner can now do, in the audience's language.

See `references/quiz-timing.md` for a worked five-question schedule and a
spreadsheet-free way to re-time a whole quiz in one edit.
