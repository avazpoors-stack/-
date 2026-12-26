---
name: teaching-grammar-on-screen
description: Turns a grammar point into a dramatised story event plus on-screen teaching objects — the mistake, the in-place correction, the named rule, the measured highlight, and the intonation arrow. Use when a film must actually teach grammar (simple present, do/does, possessives, question forms), when a lesson has to be dramatised instead of narrated, when a grammar card must sit over a scene without hiding it, or when a highlight/underline drifts off the word it teaches.
license: MIT
metadata:
  version: "1.0"
  pipeline_stage: "5 · teaching layer"
---

# Teaching grammar on screen

A learner does not acquire a form because a card showed it. They acquire it
because someone in the story *needed* it, got it wrong in a way that felt
familiar, and heard it fixed inside the same sentence. The card is the receipt,
not the purchase.

## When to use this skill

- A film, lesson video or explainer must teach a specific grammar point.
- The brief says "the student must be able to *use* it by the end".
- A grammar card is on screen but the scene behind it died.
- An underline, pill or highlight sits under the wrong word (or half of it).
- Someone asks for "an explanation scene" and the honest answer is a story beat.

## The five-beat grammar sequence

Every grammar point in a narrative lesson runs these beats, in this order. No
beat may be skipped, and the rule may never arrive before the mistake.

| # | Beat | Screen | Sound |
|---|---|---|---|
| 1 | **Seed** | the form used correctly in narration, never named | normal VO |
| 2 | **Mistake** | wrong bubble + the wrong word lifts out as a chip | the character says it out loud |
| 3 | **Correction** | *same* bubble flips red → green, chip replaced | a second character, not a narrator |
| 4 | **Name** | card arrives, scene recedes behind a 34 % scrim | teacher VO names the rule |
| 5 | **Use** | a later scene uses the form with no card at all | normal dialogue |

Beat 5 is the one that gets cut for time and is the only one that proves
learning. Protect it: give it a whole scene where nothing is taught.

### Choosing the mistake

Use the error the audience actually makes, in their own accent of the language:

- Persian speakers drop the third-person **-s** → `My mother cook sabzi polo.`
- they carry the auxiliary over from the person → `Does you like…?`
- they use a subject pronoun where a possessive is needed → `This is I sabzeh.`

An error nobody makes teaches nothing and quietly insults the class.

## The correction happens in place

```js
// one bubble, two states — the flip IS the lesson
const bubble = bubbleEn({
  x: 250, y: 250, w: 700,
  text: corrected ? 'My mother cooks sabzi polo.' : 'My mother cook sabzi polo.',
  hl:   corrected ? ['cooks'] : ['cook'],
  state: corrected ? 'good' : 'bad',
  t: clamp((lt - T.wrong) / 0.5),
});
```

Same position, same width, same tail. A cut to a different bubble reads as two
ideas; a flip reads as one idea being repaired. Keep the torn-out word on screen
as a `wordChip` between the two states so the swap has somewhere to travel.

## Cards: one rule, two columns, measured highlights

Never inline Persian and English inside one text element in a card. Persian is
shaped at render time, so its advance width cannot be measured, and layout by
guess is what slides a highlight off its word.

```
+--------------------------------------------------+
|  [chip درس ۳]                        عنوان قانون  |   ← title right, chip left
|--------------------------------------------------|
|  مثال انگلیسی (LTR, چپ‌چین)        توضیح فارسی (RTL) |
+--------------------------------------------------+
```

Rules that make a card readable at 1080p:

1. **One rule per card.** Two rules on one card = neither is read.
2. **Reveal from the right.** The clip sweeps right → left, matching reading
   direction, ~0.9 s.
3. **Scrim 0.34 while a card is up.** The set stays visible, the card stays
   legible. 0.55+ only when the card is the whole beat.
4. **Highlight is measured, not estimated** — `measure(word, {size, weight})`
   from real font metrics; pill height ≈ 0.14 × font size.
5. **Body ≥ 32 px, title 40 px, tag 22 px** at 1920 wide. Anything smaller is a
   texture, not a sentence.

`screens/` cards in this repo come from `studio/lib/teach.mjs`:
`grammarCard`, `enSentence`, `wordChip`, `bubbleEn`, `intonationCard`, `caption`.

## Intonation is a picture, not a note

Yes/no questions rise at the end; wh-questions fall. Show it:

- draw the arrow **while** the line is spoken, growing from 55 % → 100 % of the
  sentence width,
- put the arrow **under** the sentence, never through it,
- label it in the audience language (آهنگ صعودی), not in phonetics,
- reuse the *same* arrow geometry for the drill so recognition transfers.

## Silence is a teaching tool

After a card lands, hold it. A visible 3-second "read it" ring converts a pause
from a mistake into an instruction. Learners cannot read four options in 1.2 s
and a film that never waits teaches at the speed of the edit, not of the brain.

## Anti-patterns

| Smell | Why it fails | Fix |
|---|---|---|
| Narrator explains before anyone errs | rule with no need = no retention | move the rule after the mistake |
| Card covers the speaking character's face | audience splits attention | scrim + re-stage, or move the card |
| Three rules on one card | nothing lands | split into three beats |
| Wrong/right shown side by side | reads as a comparison, not a repair | flip one object in place |
| Translation line under every sentence | the eye stops reading English | translate only the two hardest lines |
| Highlight drawn as a fixed fraction of card width | slides off with a different word | measure it |

## Checklist before the scene ships

- [ ] Mistake is one the target learner actually makes.
- [ ] Correction is spoken by a character, in the same shot, in the same bubble.
- [ ] Rule is named only after the correction.
- [ ] Every English highlight is measured, at the shipped font size and weight.
- [ ] Intonation arrow appears with the sound, not before or after it.
- [ ] A later scene uses the form with no teaching object on screen.
- [ ] Cards never cover a mouth that is speaking.
- [ ] Read-back pause is at least 2.5 s and is visible.

See `references/card-layout.md` for the grid and the numbers, and
`references/drill-design.md` for turning one correction into a five-minute
practice loop.
