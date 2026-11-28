# Sync rules: tolerances, anchors, decisions

Read this before judging any clip. Every number below is in frames at the film's frame rate (24 fps: 1 frame = 41.7 ms).

## Sign convention

`offset = picture - sound`. Positive: the mouth moves **after** the sound (the sound is early). Negative: the mouth moves **before** the sound (the sound is late). A `move` in edit.json is frames to move the picture: negative = earlier. A line measured at +5 is fixed with `move: -5`.

## Tolerances

People notice sound that arrives early sooner than sound that arrives late (ITU-R BT.1359: about 45 ms early, 125 ms late).

| Measure | Accept | Notes |
| --- | --- | --- |
| Onset, sheet (mouth opens) | on the onset frame or 1 frame before | 1 frame after is borderline; 2 or more after is a fix |
| Line median, analyze | -3 to +2 | Per-word times jitter 1 to 2 frames (Flow's delivery, whisper's timing) |
| Line spread, analyze | p10 at least -6, p90 at most +4 | Not applied to lines of 3 words or less |
| Wide shot, soft focus, mouth under 40 px | about plus or minus 3 | The mouth cannot be read, so nobody can see the error |
| Mouth under narration or off-screen song | must stay closed | Any visible talking motion is a fix, whatever the offset |

## Anchor frames (cues)

| Anchor | What the sheet must show |
| --- | --- |
| `onset` | Mouth starts to open on this frame (or 1 before) |
| `continues` | The clip opens mid-line: the mouth is already moving at frame 0 |
| `lips close` / `lips open` | m, b, p: lips together on the first frame, parting on the second |
| `held vowel` | Sung note of 0.45 s or longer: mouth open and steady |
| `pause` | Mouth closed (or closing) inside a line |
| `mouth closes` | Mouth closed within 2 frames after this |
| `runs on` | The line continues into the next clip: the mouth is still moving at the cut |

## Classes (analyze)

| Class | Meaning | Default action |
| --- | --- | --- |
| `ok` | Within tolerance by Flow's speech | Confirm on the sheets, then sign off |
| `constant` | Off by a steady amount | `move: <frames>` |
| `drift` | Flow spoke steadily faster or slower (8% or less over the line) | `move: [onset, end]` (the line plays at a slightly changed speed) |
| `pace` | Flow's pace differs by more than 8% | Regenerate; or cover part of the line with a reaction (overlay) and move the rest |
| `irregular` | Pauses fall in different places | Cover the worst part, or regenerate |
| `unclear` | Under 40% of the words matched (singing, a shout, music over Flow's voice) | `mouth` with a box, and the sheets |

`analyze` measures Flow's own speech, which drives Flow's mouths, but Flow does not always move the mouth exactly with its own speech. The sheets are the final word. On 2026-11-28 a line that measured -0.5 after its move still showed the mouth opening 1 frame after the onset.

## What retiming can and cannot do

A clip's slot in the film never moves. Inside it, `edl` can:

- **Drop frames at a cut**: a hard cut inside the clip, or the clip's head or tail (they are cuts too). This is invisible. The solver drops frames this way first.
- **Change speed** in a stretch with no on-screen line: 96 to 104% is invisible on most shots; 92 to 108% is the hard limit. Watch anything past 4% at full speed.
- **Hold the last frame** for up to 8 frames at the tail, only when the clip's last shot is still. Check it on a sheet (`sheets --range`).

It can never add frames before the first frame or after the last: a Flow clip has no handles. So:

- A line that must move **later** needs slack before it. A line at the very start of the clip (`continues`) cannot move later.
- A line that must move **earlier** needs slack after it. A line that runs on into the next clip cannot move earlier at its end.
- Two lines in one clip that need very different moves need a cut or a long silent stretch between them.

When the solver says NOT FEASIBLE, choose one of these, in order of preference:

1. **Cover**: an overlay (another clip's reaction shot, a cutaway, or a pick-up) over the part that cannot be fixed, then move the rest.
2. **Hand-made segments** (`fixes.Vnn.segments`) when an editor's eye sees a better place to drop or slow frames.
3. **Regenerate**: the storyboard's prompt for that video, unchanged unless the failure is the prompt's fault (see the storyboard skill's "Faces under narration" and step 5). Or a pick-up (`## Pick-up N`, edit mode **overlay**) for the covered stretch.

## When to regenerate (any one is enough)

- `pace`, or `irregular` over more than half the line, and no cover shot fits the story.
- The wrong character's mouth moves, or a mouth moves under narration or an off-screen song phrase, in a shot that cannot be covered.
- The mouth stays shut through a held sung vowel or most of a line.
- Any character drifts off-model (`.agents/rules/character-consistency.md`): never fix it in the edit, never use the clip as a reference.
- A needed move is NOT FEASIBLE and no cover fits.

Record the reason in `regenerate` in edit.json. When the new take arrives in the clips folder (`Video N - Title (take 2).mp4`), `ingest` picks it up, then run analyze for it and remove it from `regenerate`.

## Off-screen narration

- A narrated action lands on its stressed word, or 0 to 3 frames after it; never before the word.
- Cuts fall on a breath or between phrases, not in the middle of a word, unless the cut is the beat.
- A new subject appears at the cut where the narration names it, never before.

Check these on `sheets --range a-b` of the moment, or in Studio. `analyze` reports shots that Flow moved or merged against the storyboard's shot times; those are the first places to look.
