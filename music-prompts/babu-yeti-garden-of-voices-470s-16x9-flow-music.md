# Babu Yeti and the Garden of Voices — 465s Flow Music & Sound Design Guide

The soundtrack as four separate, voice-free stems (music, ambience, foley, sound effects) for **"Babu Yeti and the Garden of Voices"**, generated in [Google Flow Music](https://www.flowmusic.app/) (Lyria 3.5) with the **Flow Music Score Runner** extension (`tools/flow-music-score-runner/`), and cut to the film's master recording **story-with-song.wav: exactly 464.547 s** (22298240 frames @ 48000 Hz; 47 videos of 10 s, the last ending at 07:44.55). The master holds the narration, the dialogue, and the song "Many Voices, One Song" (05:40.9 to 07:33.0), which carries its own accompaniment.

### Project context
- **Voice track:** `/Users/rajoyish/Downloads/speech-takes/babu-yeti-garden-of-voices/story-with-song.wav` (`464.547 s`)
- **Storyboard:** [babu-yeti-garden-of-voices-470s-16x9-storyboard.md](../prompts/babu-yeti-garden-of-voices-470s-16x9-storyboard.md)
- **Speech blocks:** [babu-yeti-garden-of-voices-speech-blocks.md](../speech-prompts/babu-yeti-garden-of-voices-speech-blocks.md)
- **Song:** [babu-yeti-garden-of-voices-song-flow-music.md](babu-yeti-garden-of-voices-song-flow-music.md) (G major, 96 BPM)
- **Edit:** `edits/babu-yeti-garden-of-voices-470s-16x9/` (`/lip-sync-edit`; the clips keep no embedded sound effects, so these stems carry all of them)

### Stems

| Stem | Made from | File | Premiere |
| --- | --- | --- | --- |
| Music (score & soundtrack) | the Sound Box Prompts below | `babu-yeti-and-the-garden-of-voices-music-score.wav` | A2, about −16 dB, ducked against Dialogue |
| Ambience (atmosphere) | the cue sheet's Ambience column | `babu-yeti-and-the-garden-of-voices-ambience.wav` | A3, about −14 to −18 dB |
| Foley | the cue sheet's Foley column | `babu-yeti-and-the-garden-of-voices-foley.wav` | A4, about −8 to −12 dB |
| Sound effects | the cue sheet's Sound Effects column | `babu-yeti-and-the-garden-of-voices-sfx.wav` | A5, about −6 to −10 dB |

Every stem is exactly `464.547 s` long, the same as `story-with-song.wav` on A1. The music stem is taken out across the song in the mix (`--dips`), because the song brings its own band.

---

## Musical architecture & leitmotifs

| Motif / character | Lead instrumentation | Emotional quality & function |
| --- | --- | --- |
| Babu Yeti | high bamboo flute, a sweet trill | proud and showy in the first act, small and hopeful after his apology |
| Gombu Tortoise | low, warm cello | slow, kind, steady |
| Mili Red Panda | light whistle-flute | calm and firm |
| The Meadow Mice | madal taps | busy little feet; jumbled when everyone argues |
| Nimbu Tree Frog | wooden guiro | playful, then bossy |
| Mama Yeti | warm, lower bamboo flute melody over a slow madal | tender, wise; the meadow lesson |
| The glade together | all five, G major, 96 BPM | the happy ending, leading into the song |

Speech density: the narration and dialogue cover 64–92 % of every spoken video; the longest pause is 4.2 s at 07:30.3, after the song. The music stays sparse and low-mid under speech, and its changes fall on the story's beats.

> [!IMPORTANT]
> Every take is generated with Compose **Instrumental** on. The Sound Box Prompts are music only; ambience, foley and sound effects come from the cue sheet and are generated as their own stems over the same movement windows.

---

## Movements

3 movements, each at most 3:00 including the 4 s crossfade overlap: 150.00 s + 160.00 s + 154.55 s = 464.55 s.

### Movement 1: The Proud Little Voice
- **Film Window:** `00:00.0 – 02:30.0` (Videos 1 to 15)
- **Target Duration:** **150 seconds**
- **Meter & Tempo:** 4/4, 92 BPM, G major
- **Sound Box Prompt:**
  ```text
  [Style: Pure Instrumental Himalayan Folk Storybook Score, Strictly No Vocals, No Singing]
  Bamboo flute, madal hand drum, low cello, light whistle-flute, wooden guiro.
  A soft bamboo flute melody floats over a gentle madal pulse, warm and storybook, quiet and sparse in the low-mid range. At 0:20, the flute steps back as a low cello plays one long warm note, then a light whistle-flute answers. At 0:30, light madal taps patter like tiny feet, then a playful wooden guiro scrape, then the flute returns softly. At 0:40, the bamboo flute plays a sweet, high, trilling tune, light and happy. At 0:50, the flute grows a little grander and the madal steps up to a brisk walk. At 1:00, a showy little flute flourish, then the music drops to almost nothing. At 1:10, a short silence, then one low cello note wobbles. At 1:20, a soft questioning madal pluck, then the low cello plays gently and keeps playing softly under the words. At 1:40, a grumpy little madal bump and a low wobbling cello note. At 1:50, a calm, firm little whistle-flute phrase. At 2:06, the madal starts a restless tapping. At 2:10, the madal taps faster and the guiro scrapes in little bursts, a busy jumbled rhythm, still quiet. At 2:20, the jumble slows and thins, leaving one tired cello note and a curious madal pluck that carries on into the next scene without an ending. No vocals, no synths.
  ```

---

### Movement 2: Mama Yeti's Meadow
- **Film Window:** `02:30.0 – 05:10.0` (Videos 16 to 31)
- **Target Duration:** **160 seconds**
- **Meter & Tempo:** 4/4, 88 BPM, G major
- **Sound Box Prompt:**
  ```text
  [Style: Pure Instrumental Himalayan Folk Storybook Score, Strictly No Vocals, No Singing]
  Wooden guiro, madal hand drum, bamboo flute, low cello.
  A playful guiro scrape and a light madal tap open, quiet and sparse in the low-mid range. At 0:10, guiro and madal bounce a little bossily, then a small doubtful madal pluck. At 0:20, a soft hopeful bamboo flute phrase as the madal settles. At 0:30, the flute plays a bright, fresh new phrase for a new afternoon. At 0:40, a warm, gentle, lower bamboo flute melody over a soft slow madal, tender and wise. At 0:57, one bright madal tap. At 1:00, the madal stops and a single small flute note hangs in the air. At 1:10, the warm flute melody returns slowly. At 1:24, a soft rising phrase. At 1:30, a light, bright flute melody skips along over a soft madal. At 1:40, a sweet, simple flute answer, then a warm phrase. At 1:50, the warm flute melody, slow and tender. At 2:00, a soft low cello note joins the flute, tender and slow. At 2:10, the flute walks softly down the scale over a gentle madal step. At 2:20, a small hopeful flute melody, then the low cello warms. At 2:30, low cello and flute play together, warm and slow, and a soft glowing chord swells gently as the sun goes down, carrying on into the next scene without an ending. No vocals, no synths.
  ```

---

### Movement 3: One Happy Song
- **Film Window:** `05:10.0 – 07:44.55` (Videos 32 to 47)
- **Target Duration:** **154.55 seconds**
- **Meter & Tempo:** 4/4, 96 BPM, G major
- **Sound Box Prompt:**
  ```text
  [Style: Pure Instrumental Himalayan Folk Storybook Finale, Strictly No Vocals, No Singing]
  Bamboo flute, madal hand drum, low cello, light whistle-flute, wooden guiro.
  The bamboo flute, the madal, the low cello and the whistle-flute come in one by one into a gentle, happy tune in G major, soft under the words. At 0:10, the tune grows fuller: light madal taps, a playful guiro scrape, a warm cello line and a high bamboo flute trill. At 0:20, the tune softens to the bamboo flute and low cello alone, warm and slow. At 0:28, the music thins to a very quiet, sustained low cello note on G, almost silent, and stays that quiet and still, with no melody and no rhythm, for a long rest. At 2:22, the music wakes softly into a slow, peaceful bamboo flute and cello phrase. At 2:30, a last gentle flute phrase over soft cello, and the theme resolves on a final soft G major chord that fades out completely by 2:34. No vocals, no singing.
  ```

---

## Ambience, foley & sound effects cue sheet

Per video, with no voice-like sounds. Separate sounds with `;`. The extension turns each column into its own stem, at movement-relative times. Evening in the glade (V01–V18), the next afternoon (V19–V31), sunset into evening (V32–V45), night (V46–V47).

| Video | Film Time | Title / Scene | Ambience (Atmosphere) | Foley | Sound Effects |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **V01** | `00:00 - 00:10` | Once Upon a Time | Evening birdsong high in the trees; light breeze through rhododendron leaves | — | — |
| **V02** | `00:10 - 00:20` | The Big Flat Stone | Evening birdsong; light breeze | Small soft feet padding on grass; slow heavy tortoise steps | — |
| **V03** | `00:20 - 00:30` | Low and Deep | Evening birdsong; light breeze | Tortoise shell shifting on grass; soft fur rustle | — |
| **V04** | `00:30 - 00:40` | Tiny Feet and a Chirrup | Evening birdsong; light breeze | Tiny feet drumming on a wooden root; small hop on a branch; leaves shaking | — |
| **V05** | `00:40 - 00:50` | High and Sweet | Evening birdsong; soft breeze | Soft fur rustle as a hand pats a chest | — |
| **V06** | `00:50 - 01:00` | One Golden Evening | Evening birdsong; soft breeze | Small footsteps swishing through grass; hands scraping on stone; climbing onto stone | — |
| **V07** | `01:00 - 01:10` | The Boast | Soft breeze | Fur rustle as a chest puffs out | — |
| **V08** | `01:10 - 01:20` | Stunned | Soft breeze in the grass | — | — |
| **V09** | `01:20 - 01:30` | One Another | Soft breeze in the grass | Grass rustling as heads turn; one slow tortoise step | — |
| **V10** | `01:30 - 01:40` | Others Praise You | Soft breeze in the grass | Soft fur rustle | — |
| **V11** | `01:40 - 01:50` | Phooey | Soft breeze | One small foot stamping on stone; fur rustle as arms fold | — |
| **V12** | `01:50 - 02:00` | Showing Off | Soft breeze | Furry tail swishing through grass | — |
| **V13** | `02:00 - 02:10` | Full of Yourself | Soft breeze | Soft shuffle in the grass | — |
| **V14** | `02:10 - 02:20` | Everyone at Once | Soft breeze; grass rustling | Many tiny feet scurrying in grass; furry tails swishing | — |
| **V15** | `02:20 - 02:30` | A Long, Long While | Leaves rustling high in the old tree; fading breeze | — | — |
| **V16** | `02:30 - 02:40` | Hey, Everyone | Leaves rustling | Small hop onto a branch; branch leaves shaking | — |
| **V17** | `02:40 - 02:50` | The Rhino Chief | Leaves rustling | Small webbed feet slapping on bark | — |
| **V18** | `02:50 - 03:00` | Kind and Wise | Leaves rustling; grass rustling | Tiny feet in grass | — |
| **V19** | `03:00 - 03:10` | The Next Afternoon | Bright afternoon birdsong; light breeze | Soft fur rustle as someone sits on stone | Faint flutter of butterfly wings |
| **V20** | `03:10 - 03:20` | Mama Yeti Arrives | Afternoon birdsong; light breeze | Soft heavy footsteps in grass | Butterfly wings fluttering past |
| **V21** | `03:20 - 03:30` | Anyone Proud? | Afternoon birdsong | Grass rustling | — |
| **V22** | `03:30 - 03:40` | A Small, Quiet Voice | Soft afternoon breeze | — | — |
| **V23** | `03:40 - 03:50` | She Pointed to the Meadow | Afternoon breeze; flowers nodding | Grass rustling as she kneels | — |
| **V24** | `03:50 - 04:00` | Which Garden? | Flowers rustling in the breeze | — | — |
| **V25** | `04:00 - 04:10` | All Nodding Together | Flowers rustling in the breeze | — | A bee buzzing past |
| **V26** | `04:10 - 04:20` | Many Kinds of Flowers | Flowers rustling in the breeze | Soft fur rustle | — |
| **V27** | `04:20 - 04:30` | Many Voices Together | Soft breeze in the flowers | — | — |
| **V28** | `04:30 - 04:40` | Touched His Heart | Soft breeze | Soft fur rustle as a hand rests on a chest | — |
| **V29** | `04:40 - 04:50` | Down From the Stone | Soft breeze | Small feet on stone; small feet stepping down onto grass; footsteps in grass | — |
| **V30** | `04:50 - 05:00` | I'm Sorry | Soft breeze | Hands clasping; soft fur rustle | — |
| **V31** | `05:00 - 05:10` | Of Course | Evening birdsong returns; soft breeze | One slow tortoise step | — |
| **V32** | `05:10 - 05:20` | The Whole Glade Sang | Evening birdsong; soft breeze | — | — |
| **V33** | `05:20 - 05:30` | One Happy Song | Evening birdsong; soft breeze | Tiny feet drumming on a root; small hop on a branch | — |
| **V34** | `05:30 - 05:40` | He Gave Up His Pride | Evening birdsong; soft breeze | Soft fur rustle | — |
| **V35** | `05:40 - 05:50` | The Song Begins | Faint evening birdsong; soft breeze | — | — |
| **V36** | `05:50 - 06:00` | One Small Voice | Faint evening birdsong; soft breeze | — | — |
| **V37** | `06:00 - 06:10` | Hum, Hum | Faint evening birdsong; soft breeze | — | — |
| **V38** | `06:10 - 06:20` | Soft and Low | Faint evening birdsong; soft breeze | — | — |
| **V39** | `06:20 - 06:30` | Every Line | Faint evening birdsong; soft breeze | — | — |
| **V40** | `06:30 - 06:40` | Big and Small | Faint evening birdsong; soft breeze | — | — |
| **V41** | `06:40 - 06:50` | The Sweetest Song | Faint evening birdsong; soft breeze | — | — |
| **V42** | `06:50 - 07:00` | Side by Side | Faint evening birdsong; soft breeze | — | — |
| **V43** | `07:00 - 07:10` | Over the Hills | Faint evening birdsong; soft breeze | — | — |
| **V44** | `07:10 - 07:20` | Blue and White | Faint evening birdsong; soft breeze | — | — |
| **V45** | `07:20 - 07:30` | The Last Note | Faint evening birdsong; soft breeze | — | — |
| **V46** | `07:30 - 07:40` | Let Others Praise You | Evening crickets; soft breeze | — | Soft magical twinkle as fireflies rise |
| **V47** | `07:40 - 07:45` | The Sweetest Song of All | Evening crickets | — | Faint magical twinkle of drifting fireflies |

---

## In-app corrections (Flow Music)

- **Vocals crept in:** retake the movement in the extension (Compose Instrumental is already on). If it repeats, add `Absolutely no human voice of any kind.` to that Sound Box Prompt.
- **Too busy under narration:** add `Sparse, soft, low-mid accompaniment; no melody under the first 20 seconds.` to the Sound Box Prompt and retake.
- **Movement 3 does not go quiet for the song:** no retake needed; the mix takes the music out across 05:39.4–07:34.5 (`--dips`). Retake only if its opening or ending is wrong.
- **An effect is missing or too loud:** edit that video's cell in the right column (fewer, clearer sounds), save, and retake that movement in that stem's layer.
- **Music or a melody in an effect stem:** retake it; if it repeats, shorten that movement's cells to plain nouns (`footsteps on grass`, `fur rustle`).

---

## Run, verify, and place

1. Check the guide: `node .agents/skills/flow-music-score/scripts/check_score_guide.mjs music-prompts/babu-yeti-garden-of-voices-470s-16x9-flow-music.md --audio "/Users/rajoyish/Downloads/speech-takes/babu-yeti-garden-of-voices/story-with-song.wav" --storyboard prompts/babu-yeti-garden-of-voices-470s-16x9-storyboard.md`
2. Generate in the extension's side panel: drop this guide and `story-with-song.wav` → **Generate & build all 4 stems** → `Downloads/flow-music-score/babu-yeti-and-the-garden-of-voices/babu-yeti-and-the-garden-of-voices-{music-score,ambience,foley,sfx}.wav`.
3. Verify each stem: `node .agents/skills/flow-music-score/scripts/verify_bed.mjs --bed <stem.wav> --audio "/Users/rajoyish/Downloads/speech-takes/babu-yeti-garden-of-voices/story-with-song.wav"`
4. Mix the stems, music out across the song: `node .agents/skills/flow-music-score/scripts/mix_stems.mjs --dir ~/Downloads/flow-music-score/babu-yeti-and-the-garden-of-voices --audio "/Users/rajoyish/Downloads/speech-takes/babu-yeti-garden-of-voices/story-with-song.wav" --dips "339.4-454.5:-40,foley@339.4-454.5:-40,sfx@339.4-454.5:-40,ambience@339.4-454.5:-8"` → `babu-yeti-and-the-garden-of-voices-mix.wav` (music, foley and effects out under the song, ambience 8 dB lower: Flow Music fills a long cue-less window with sounds of its own) (−20 LUFS bed for ducking), then verify it like a stem.
5. Premiere Pro, either way, everything at `00:00:00:00` under `story-with-song.wav`:
   - **Mix:** `babu-yeti-and-the-garden-of-voices-mix.wav` on A2, tagged Music, Ducking against Dialogue (Sensitivity 6, Duck Amount −8 dB, Fade 400 ms), **Generate Keyframes**.
   - **Stems:** each on its own track (see Stems above), levels set by ear; mute the music, foley and sound-effects stems from 05:39 to 07:34 under the song, and lower the ambience.
