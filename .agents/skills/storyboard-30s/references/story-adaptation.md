# Story adaptation for wordless 30s and 60s films

Shared by `storyboard-30s` and `storyboard-60s`. It brings the adaptation, casting, story-file, and music parts of `story-to-storyboard` into the fixed-length films, without its narration, dialogue, voices, script, or audio-first pipeline. These films are **wordless**: no Narrator, no spoken line, no lyrics. The story is carried by picture, gesture, expression, music, and sound alone, so a film works in any language.

Read this file in full while planning (step 1 of either skill), before any Agent prompt is written. Where it and the skill disagree, the skill's numbered step names which part of this file applies.

## 1. Inputs

Both skills take any of three inputs, read with the same extraction list (step 1 of the skill):

- **A prose draft**: a fable, folk tale, bedtime story, or any plot, pasted or as a file path (often in `stories/`).
- **A short storyboard**: a 10 to 15 second storyboard of 3 to 4 shots, under `prompts/` or pasted.
- **A source storyboard** from `video-to-storyboard`: its five-column shot table. It is a guide to pace, energy, and sound, never a scene to copy.

Record in your working notes every character (named, unnamed, groups, any narrator voice), every place, every prop, every event in order, every quoted line, the moral or point, and the ending.

## 2. The cast map

Build one row per source character: its role in the plot (hero, helper, mentor, rival, the one who is tricked, bystander) and who plays it in the film.

1. **The Yetis are the heroes.** The characters the story is about and the audience roots for (the one with the idea, the one who acts, the one who learns) are played by Yetis. Choose by role: a small, young, clever, or curious hero is Babu Yeti; a strong, steady, fatherly, or elder hero is Papa Yeti; a caring, wise, motherly, or patient hero is Mama Yeti. Two heroes who are friends or partners can be two Yetis. A Yeti may still be rescued, helped, or taught by story cast: that is not losing. At least one Yeti is in every video, and the main emotional turn belongs to a Yeti, in a Close-Up or Medium Close-Up.
2. **A Yeti never plays the villain, the fool, or the one who loses.** The rival, the bully, the selfish one, the one who is tricked, and the bystanders are story cast. When the source has more heroes than the three Yetis, the extra heroes become story cast allies. When it has fewer, the remaining Yetis may join as family where the story is stronger for it (often in the ending), never as filler. Only the three Yetis ever appear: never a fourth, a duplicate, or a generic Yeti.
3. **When to recast.** Recast only when the source is someone else's story: a fable, folk tale, fairy tale, published or well-known story, or a `video-to-storyboard` breakdown of another video. Then every source character is replaced by a new character of a different kind: a different species for an animal, a different trade, age, or kind for a human, a new invented design for a creature. The film contains none of the source's species, character types, or names anywhere, not as a lead, a group, or a background extra. A fox fable has no fox in it. Keep each role's job in the plot: whoever owned the tree still lives in a tree, whoever flew still has a way to travel. When the source is the user's own original story or storyboard, keep its cast and roles where they work (a saved file in `prompts/characters/` stays), and recast only where the story is stronger for it.
4. **Any character Flow allows, in stylized 3D CGI.** Story cast may be humans, real-world animals, or invented creatures, all drawn in the Yetis' stylized 3D animated style as original designs (section 6 and section 10 of `prompt-assembly.md`): never photoreal, never a real person's likeness, never an existing film, game, or mascot design. Prefer a world that suits the Yetis (Himalayan forests, valleys, villages, snowfields) unless the source's place is part of its point. Reuse a file in `prompts/characters/` when one fits the role (and, when recasting, is not one of the source's kinds); otherwise choose a new Character name no file there uses.
5. **Heroes stay heroes.** The Yetis may be clever, cheeky, and playful, and they may outwit a bully, but they are never cruel, never mock someone weaker, and never win by greed. When the heroes win by a trick, keep the trick (it is the fun of the story), give it a reason that helps others (hungry neighbours, a shared place), and add one closing beat in which a Yeti turns toward kindness: sharing, inviting, apologising, or forgiving.
6. **Fill what the source forgot.** A prose draft leaves out what a film must show: where the heroes come from, why they want what they want, the light and time of day, how a character leaves and returns, and an ending picture. Add these from the story's own world, never a new problem, location, or character that changes the plot. Turn anything the safety filter would refuse (harm, weapons, a child in peril, cruelty) into effort, worry, and comedy, as the skill's filter section sets out.

## 3. Fitting the story to 30 or 60 seconds

The film has a fixed number of videos (three or six) and a fixed clock: the Climax peaks at film 00:15 in a 30s film and 00:30 in a 60s film, nothing after it introduces a new problem, and nothing before it resolves the main one. Keep every event of a short source, in order. When a long draft has more events than the videos hold:

- Merge events that make the same point into one beat, and drop minor events (a second attempt that repeats the first, a side errand), keeping the order of what remains.
- Never cut the Inciting Incident, the Climax, the Resolution, or the kindness beat.
- List every merge and cut in `## Story adaptation` (section 6), with why.
- If about half the events or more would have to go, say so before writing and recommend `/storyboard-60s` (from a 30s request) or `/story-to-storyboard` (a full-length spoken film) instead; write the short version only if the user still wants it.

## 4. Speech becomes picture

There is no Narrator and no dialogue. For every quoted line and every job a narrator would do, decide what the viewer sees instead, and keep the conversion as a two-column list (line or job, visual replacement) in your working notes; it does not go in the file. Use the intent of the line, not its words:

| Intent | Show it as |
| --- | --- |
| Excitement, "look what I found" | Holds the object up in both five-fingered hands, bounces on the spot, eyes wide, looks back at the others for approval |
| Claiming, "it's mine" | Hugs the object to chest, turns half away, cheeky grin |
| A gentle "wait" | Raises one open five-fingered hand, slow head shake, kneels to eye level |
| A question | Head tilt, one open hand turned up, eyebrows raised, eyes on the one asked |
| "No" or an admission | Looks down at own feet, shoulders drop, toe drawing a line in the snow |
| Explaining a consequence, "how would you feel if" | A mime in three parts at chest height, one per beat: points at the listener, mimes the scenario (cheek resting on the back of one flat hand held beside the jaw for sleep, a thing cradled in both hands), then turns one hand over to show it empty. Hands never go up beside or above the head |
| Imagining | Hold on the face as the expression changes; a glance toward the thing they would lose |
| A secret thought or plan | A close shot of the thinker's face, mouth closed: eyes narrow, a slow sideways glance at the thing, then a small sly smile or a nod to self |
| A trick or persuasion | The trickster's showy gesture toward the prize, then the listener's face changing in its own reaction shot |
| Comfort or agreement | An arm around the shoulders, a nod, a forehead touch |
| Decision | Straightens up, nods once to self, picks up the object with purpose |
| Pride or approval | Warm smile, a gentle pat on the shoulder, the parents exchange a look |
| "Once upon a time", the opening | The establishing shot of the place, then the hero doing what is normal for them |
| Time passes, a journey | A scene break to the new light (dawn to dusk), or a walk-through: leaving frame on one path, arriving on another |
| The moral | Shown, never said (section 5) |

No thought bubbles, speech bubbles, written signs, or on-screen text. No lip movement that reads as speech.

**Wordless voice sounds are allowed**: a giggle, a gasp, a sigh, a hum, a yawn, a cheer with no words, and an animal's own call (a bleat, a squeak, a hoot). Each is written in the `Sound:` line where it happens, in plain words (`Babu Yeti's small breathy giggle`), never as a word or a line. The mouth opens only for that sound, in the shot and beat where it happens. Every `Sound:` line still ends `No dialogue, no lyrics.`

## 5. The moral, shown

The moral is never spoken and never written in an Agent prompt or on screen. It lands in the last video: the kindness beat or the resolving act, done by a Yeti, with the feeling it leaves played in a Close-Up or Medium Close-Up of a Yeti's face, then the ending picture held. The moral sentence appears only in `## Story adaptation`, in Instruction 2 (so the Agent knows what the ending means), and in the story file.

## 6. Music and sound

Without voices the score carries more of the story. Design it for this story as section 5 of `cinematic-direction.md` sets out, and plan it across the whole film in your notes before writing the first prompt:

- A palette of two to five instruments chosen for the story's world and mood. Give each hero or the main rival a short motif on one instrument (a bamboo flute for Babu Yeti's idea, a bassoon for a grumpy rival), and bring a new instrument in only on a story beat (warm strings for the kindness beat). Never reuse a past film's palette by habit.
- How the music moves: which instruments lead in which videos, where it builds to the Climax, the one beat where it stops, how it resolves in the last video. The music at each handoff is the same on both sides of the cut.
- The ambient bed of each location, and the materials of the action sounds (leaves, wood, fruit, grass, stone, snow), each described from scratch: the soft thud of a ripe mango landing in grass, never a stock effect name.
- Comic beats get comic sound in plain words (a low wobbling bassoon note as a face puckers), never a named effect.
- The wordless voice sounds of section 4 sit on top of the music, which dips under them.

Summarise the palette, the motifs, the arc, and where it stops in Instruction 2.

## 7. `## Story adaptation` in the storyboard

Straight after the opening paragraphs, and after the line `Adapted story: [stories/<slug>-story.md](../stories/<slug>-story.md)` that ends them, the storyboard holds:

```markdown
## Story adaptation

| Source character | Role in the plot | Film character | Why |
| --- | --- | --- | --- |
| <as named in the source> | <hero, rival, ...> | <Character name> | <one short reason> |

- <Each change, addition, merge, or cut, and why.>
- <How each quoted line or narrated passage is carried without words, in one line each, only for the ones that matter to the plot.>

Moral: <one sentence>.
```

Name the source in one sentence above the table (the user's draft, a known fable, a `video-to-storyboard` source). For a recast source, this table and the story file's `## Original draft` are the only places the source's species, character types, and names may appear.

Title the film after the Yeti who carries the story (`Babu Yeti and the Sour Mango Trick`).

## 8. The story file

Alongside the storyboard, save the converted story to `stories/<slug>-story.md`, the same `<slug>` as the storyboard with no duration and no orientation. Create `stories/` if it does not exist.

- **If a story file of the same story already exists** (from a longer film, often a spoken one), do not change it and do not write a second one: link it from the storyboard's `Adapted story:` line, and name the new storyboard in its italic line only if the user agrees. Never rewrite a spoken film's story into a wordless one. A separate wordless story, `stories/<slug>-30s-story.md` or `-60s-story.md`, is written only when the user asks.
- **If another file has that name but is a different story**, choose a different slug for both files.

The file holds, in order:

1. `# <Title>`, the storyboard's title without the duration, then one italic line: `Adapted from the user's draft for the storyboard [prompts/<storyboard file>](../prompts/<storyboard file>).` (or `Adapted from <the source> for ...`).
2. `## Cast`: one line per character in the film, Yetis first, each `**<Character name>**: <who they are in the story, in a sentence>`. Film character names only.
3. `## Story`: the whole film retold as warm, readable prose for a young audience, in the film's order, with the film's cast, places, props, and additions. It follows the videos first to last, leaves out nothing that happens on screen, and adds nothing the film does not show. It has **no quoted speech**, because the film has none: describe what each character does, how their face changes, and the sounds they make ("Babu Yeti giggled and hugged the mango to his chest"). Use paragraphs, never video headings, timestamps, shot types, camera, sound design, or Flow wording. It ends with the moral, in one sentence, the same as in `## Story adaptation`.
4. `## Moral`: the moral in one sentence.
5. `## Original draft`: the source exactly as given, quotes included, in a `text` code block. For a source storyboard, its file path instead of a copy.

Pick-ups do not change the story file.

## 9. Older storyboards

When either skill revises an older 30s or 60s storyboard, add `## Story adaptation` and the story file only for a full rewrite of the story, or when the user asks. Pick-ups, cover-only work, and format upgrades (the skill's "Revise an older storyboard" step) leave them out and change no story beat.

## 10. Checks

Add these to the skill's verify list:

- [ ] `## Story adaptation` has a row for every source character, a list of changes, merges, and cuts, and the moral; the title leads with the Yeti who carries the story.
- [ ] Every hero role is a Yeti; no Yeti plays the villain, the fool, or the loser; only Papa Yeti, Mama Yeti, and Babu Yeti appear; a trick win has a reason that helps others and a closing kindness beat.
- [ ] For a recast source: `grep -i` each source species, character type, and name finds it only in the `## Story adaptation` table, the sentence above it, and the story file's `## Original draft`.
- [ ] Every event of the source is in the film in order, or listed as merged or cut; the Inciting Incident, Climax, and Resolution are all there.
- [ ] No `Voices:`, `Speech:`, or `Song:` line, no Narrator, and no quoted word in any Agent prompt; every wordless voice sound is in a `Sound:` line in plain words, and every `Sound:` line ends `No dialogue, no lyrics.`
- [ ] The moral is shown in the last video by a Yeti's act and face, and is written nowhere in an Agent prompt.
- [ ] Instruction 2 names the music palette, the motifs, the arc, and the moral.
- [ ] The story file exists (or the existing one is linked), the storyboard's `Adapted story:` line links it, its `## Story` covers every video in order with no quoted speech, its moral matches, and its `## Original draft` is the source exactly as given.
