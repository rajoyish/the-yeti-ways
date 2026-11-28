---
name: lip-sync-edit
description: Edit and assemble a Yeti film's 10-second Google Flow clips against its recorded master audio (story-with-song.wav, story-full.wav, or a song) with ffmpeg, whisper.cpp and Remotion (npx create-video), frame-accurately. The master is the timeline and is never cut. Measures every on-screen spoken or sung line against Flow's own speech, retimes inside each clip's 10 seconds (frames dropped at cuts, gentle speed changes, short tail holds), times visuals to off-screen narration, renders labelled frame-by-frame contact sheets and SyncCheck previews, decides retime, cover, or regenerate, keeps the clips' embedded sound effects in sync (Demucs), and mixes the /flow-music-score stems under the voice (sidechain ducking, music out under the song, -14 LUFS). Works for any storyboard in prompts/ (audio-first films with a film timeline, rhyme films, Flow-audio films). Use for "edit the film", "assemble the clips", "lip sync", "sync the clips to the audio", "frame-accurate edit", "final mix", "render the film", or /lip-sync-edit.
---

# Lip-sync edit: clips to the master audio

Pipeline: **init → ingest → scaffold → cues → analyze → fix → edl → sheets / preview → sign off → sfx → score → mix → render → qc.**

`SKILL` = `.agents/skills/lip-sync-edit` (Claude Code reaches it through `.claude/skills/lip-sync-edit`). Run every command from the repository root:

```bash
node SKILL/scripts/edit.mjs <command> <slug> [...]
```

**Needs:** Node 18+, ffmpeg/ffprobe, `whisper-cli` with `~/.cache/whisper-cpp/ggml-medium.en.bin` (`sh .agents/skills/record-story/scripts/setup-whisper.sh --check`), npm and network access the first time (create-video, Remotion's headless Chrome). Optional: Demucs (step 7). The scripts use no other packages and run on macOS, Windows and Linux.

**Where things go.** Everything a run makes stays in the project but out of git, in `edits/<slug>/` (`/edits/` is in `.gitignore`): `edit.json` (the edit's decisions, the one file to edit by hand), `report.md`, `embedded-sfx.md`, `work/` (whisper caches, cues, analysis, EDL, mix buses), `remotion/` (the Remotion project, its `public/clips/` proxies, `public/warp/` retimed stretches), `out/` (sheets, previews, mix, film). Never commit any of it, never write into `prompts/` or the clips folder, and never edit the master audio.

**The rules that never bend.**
1. The master is the clock. Clip N fills film frames `(N-1) x 240` to `N x 240` (at 24 fps), always. Retiming happens inside that slot.
2. Only an approved take goes in the film. A clip that drifts off-model is regenerated, never repaired in the edit (`.agents/rules/character-consistency.md`).
3. The agent cannot hear. Whisper and level meters are checks, not a listen: the user listens once at full speed before the film is called done.

Read [references/sync-rules.md](references/sync-rules.md) before judging any clip: sign convention, tolerances, anchors, classes, and when to regenerate.

## 0. Inputs

| Input | Where | Notes |
| --- | --- | --- |
| Storyboard | `prompts/<film>-storyboard.md` | `## Video N - Title` sections (and `## Pick-up N - Title`) |
| Clips folder | usually `~/Downloads/<Film Title>/` | Flow names: `Video 7 - The Boast.mp4`, `Video 17 - ... (take 2).mp4`, `Pick-up 1 - ....mp4` |
| Master audio | `~/Downloads/speech-takes/<story>/story-with-song.wav` (or `story-full.wav`) | Exactly the film's length. The timeline's `master` names it |
| Film timeline | `speech-prompts/<story>-film-timeline.json` | Found automatically. It marks every line and sung phrase on or off screen |
| Score stems | `~/Downloads/flow-music-score/<film>/` | From `/flow-music-score`; may come later (step 8) |

Ask for any path you cannot find. If the clips are still downloading, start anyway: every step works on the clips that are there, and missing ones show as a red slate in previews and black in the film. Run `ingest` again as more arrive (it skips files changed in the last 15 s and Chrome's `.crdownload` files).

### Other kinds of storyboard

- **Audio-first story film** (`/story-to-storyboard` section 9, `film-timeline.json`): the full workflow, as written.
- **Rhyme or song film** (`/nursery-rhyme-storyboard`): the master is the song WAV. With a timeline (from `film-audio.mjs --song`), lines come from it. Without one, `cues` makes lines from whisper's pauses, all off-screen; mark any lip-synced phrase in `edit.json` `cueOverrides` (`{ "L012": { "mode": "on", "speaker": "Babu Yeti", "kind": "song" } }`) and run `cues` again.
- **Flow-audio film** (30 s or 60 s storyboards with Flow's own sound, no recording): Flow's mouths already match Flow's audio. Make the master by joining the clips' audio in order (`ffmpeg -f concat ... -vn master.wav`) and init with it. Every line is in sync by construction; use the skill for assembly, embedded SFX (`raw` mode), the score, the mix and QC.
- **Other frame rates or sizes**: set `fps`, `width`, `height` and `clipFrames` in `edit.json` before `ingest`.

## 1. Init and ingest

```bash
node SKILL/scripts/edit.mjs init prompts/<film>-storyboard.md --clips "<clips folder>" --audio "<master.wav>" [--score "<stems dir>"]
node SKILL/scripts/edit.mjs ingest <slug>
```

`<slug>` is the storyboard name without `-storyboard.md`. `init` warns if the timeline's master length differs from the audio's (wrong file) or its clip count from the storyboard's. It never overwrites the decisions in an existing `edit.json`.

`ingest` picks one take per video (a pin in `takes`, else the highest `take N`, else the newest), checks each clip (24 fps constant, 240 frames, size, audio), and makes an all-intra, constant-rate proxy (`remotion/public/clips/V07.mp4`), so every frame is a keyframe and Studio and renders seek exactly. It also saves Flow's audio (`work/flow/V07.wav`). Report any PROBLEM line; a clip that is not 240 frames shifts nothing (its slot is fixed) but its timing must be checked by eye.

## 2. Remotion project and cues

```bash
node SKILL/scripts/edit.mjs scaffold <slug>     # once: npx create-video@latest --blank, templates Film + SyncCheck
node SKILL/scripts/edit.mjs cues <slug>
```

`cues` transcribes the master once with whisper.cpp (DTW word times, cached) and writes `work/cues.json`. Every line takes its start and end from the timeline (the recording's manifest, or times corrected by ear), snapped to the sound within 0.15 s. Its words get whisper's times, and every on-screen line gets anchor frames (onset, lips close and open on m/b/p, held sung vowels, pauses, mouth closes). For sung lines the timeline's by-ear phrase times win over whisper's, which runs 0.2 to 1 s late on singing. It reports lines where whisper heard under half the words: their inner times are estimates.

## 3. Measure

```bash
node SKILL/scripts/edit.mjs analyze <slug> [V7,V10]
```

For each clip it reports:

- **Every on-screen line**: Flow's own speech (which drives Flow's mouths) aligned word by word to the master, as an offset in frames with its median, spread and trend, and a class (`ok`, `constant`, `drift`, `pace`, `irregular`, `unclear`).
- **A suggested `move`**, tried in the solver: FEASIBLE, or why not.
- **Shots Flow moved or merged** against the storyboard's shot times, and cuts that fall inside an on-screen line.

`report.md` collects it all, one row per clip.

For an `unclear` line (a song, a shout, music over the voice), measure the picture instead: read a box around the speaking mouth off a sheet (pixels of the 1920x1080 frame) and run

```bash
node SKILL/scripts/edit.mjs mouth <slug> V07 --box 820,360,320,230 [--line V07.2] --save
```

It correlates mouth motion with the master's voice and gives the lag in frames with its strength (strong, weak, none). `--save` stores the box, and SyncCheck then shows a zoomed inset of that mouth on every frame and sheet. Save a box for every clip with an on-screen line: the inset is what makes a mouth readable on a sheet.

## 4. Fix

Decide each clip with [references/sync-rules.md](references/sync-rules.md), then write the decision in `edit.json`:

| Key | Example | Effect |
| --- | --- | --- |
| `fixes.V07.move` | `{ "V07.2": -5 }` or `{ "V07.2": [-7, -2] }` | Moves that line's picture (negative = earlier; a pair is onset and end). The solver drops frames at a cut first, changes speed only where no on-screen line is (92 to 108%), and holds the tail at most 8 frames |
| `fixes.V07.segments` | `[{ "src": [0, 96], "dst": [0, 96] }, ...]` | Hand-made retime, overrides `move`. Must tile 0 to 240 in `dst` |
| `overlays` | `{ "src": "P1", "in": 36, "at": 3180, "len": 60, "sfx": "base" }` | Covers film frames `at` to `at+len` with frames `in...` of another clip or a pick-up. The base clip's sound keeps playing unless `"sfx": "overlay"` |
| `overlays` with `"reverse": true` | `{ "src": "V06", "in": 144, "at": 6763, "len": 88, "reverse": true }` | The same, played backwards (baked once): a climb up becomes a climb down. Use it when the user's replacement shot moves the wrong way for the narration |
| `zooms` | `{ "from": 960, "to": 1142, "scale": 1.2, "x": 0.6, "y": 0 }` | Punches in on film frames `from` to `to` (end exclusive) about point (x, y), 0 to 1 of the frame, to crop an edge out: a body part that should not show, a flaw at the frame's edge. `y: 0` keeps the top and crops the bottom. Use the shot's own cuts as `from`/`to`, and keep every head and tuft in frame (check with `sheets --range`) |
| `zooms` with `scale2`, `x2`, `y2` | `{ "from": 1200, "to": 1283, "scale": 1.0, "scale2": 1.15, "x": 0.5, "y": 0.3 }` | A slow push or drift across the range: a reframe that does not look frozen |
| `dissolves` | `{ "at": 240, "len": 5 }` | A 5-frame dissolve at film frame `at`: the outgoing frame, held, fades over the incoming clip (Flow clips have no frames past their end). `joins --apply` writes them for abrupt joins |
| `fixes.Vnn.noDrop` | `true` | The solver absorbs the move by a speed change instead of dropping frames at a cut. Use it when dropped frames read as a jump; keep the drop when the speed would pass 108% |
| `regenerate` | `{ "V10": "Flow spoke Gombu's line 15% fast" }` | Listed in the report and in `qc` until a new take is ingested and checked |
| `accepted` | `{ "V07": "sheets 2026-11-28: onsets within 1 f" }` | Sign-off after the frame-by-frame check. `qc` fails until every on-screen clip has one |
| `takes` | `{ "V17": "Video 17 - The Rhino Chief.mp4" }` | Pins a take |

`analyze --apply` writes every FEASIBLE suggestion as `fixes.Vnn.move` marked `auto` (never over a hand-made fix). Treat it as a draft: apply, then go through step 5 for each.

**User edit requests** come as film timecodes ("zoom 0:40 to 0:47", "replace the shot at 4:42 with the footage from 0:56"). Turn each timecode into film frames (seconds x fps), find its clip (`floor(seconds / 10) + 1`) and that clip's cuts (`analyze` prints them, or `ffmpeg ... select='gt(scene,0.3)'`), and make a frame sheet of the clip (`fps=2,tile=5x4`) to see the shot. Snap the edit to the shot's own cuts. Read the narration under it (`work/cues.json`): if the replacement contradicts the words, say so and offer the fix (`reverse`, a different source), and render the options as short previews (`cd edits/<slug>/remotion && node render.mjs Film ../out/previews/<name>.mp4 --frames a-b`). A take the user replaced or deleted in the clips folder is picked up by `ingest`; its separation and whisper caches are rebuilt automatically.

**Regenerating.** Use the video's own Agent prompt from the storyboard. If the failure is the prompt's (a close face under narration, a cut inside a line), fix the prompt as the storyboard skill says first. For a covered stretch, ask the storyboard skill for a pick-up (`## Pick-up N`, edit mode **overlay**). Download the new take into the clips folder, then run `ingest`, `analyze Vnn`, and step 5 again.

## 5. Build and check frame by frame

```bash
node SKILL/scripts/edit.mjs edl <slug>                 # edl.json, retimed stretches, embedded SFX layer
node SKILL/scripts/edit.mjs analyze <slug> V7          # after a fix: the line should now read ok
node SKILL/scripts/edit.mjs sheets <slug> V7           # out/sheets/V07.2-1.jpg ... (3x2, labelled)
node SKILL/scripts/edit.mjs sheets <slug> --range 1620-1640   # any stretch: a narration beat, a tail hold
node SKILL/scripts/edit.mjs preview <slug> V7          # out/previews/V07-sync.mp4, with sound
```

Each sheet frame shows:

- the film frame and timecode;
- the clip, the source frame, and the speed;
- the anchor due on that frame (green onset, blue lips, amber held vowel, red close), with its word;
- the line, with the current word lit and ON SCREEN or OFF SCREEN;
- a strip of the master's level;
- the mouth inset, when a box is saved.

Look at every sheet of every on-screen line (open the image). Check:

- **onset**: the mouth opens on the onset frame or 1 before;
- **lips**: closed then open on m/b/p;
- **held vowels**: the mouth stays open;
- **end**: closed within 2 frames;
- **other faces**: no other mouth moving.

Then check every narrated beat (`--range`) and every tail hold. Fix and repeat until the clip passes, then write its `accepted` line with what was checked. Ask the user to watch the previews of anything borderline at full speed; frame-perfect can still feel wrong, and the reverse.

For live stepping: `cd edits/<slug>/remotion && npx remotion studio`, choose **SyncCheck**, and use the arrow keys. Studio playback may skip frames: judge from sheets or rendered previews, never from Studio playing at speed.

## 5a. Wrong mouths and abrupt joins (no reshoots)

Flow sometimes moves a face's mouth under someone else's voice (the Narrator's, another character's, an off-screen chorus), and sometimes a join between two videos jumps although the next video was made from the last one's end frame. Both are fixed in the edit, without regenerating:

1. **Abrupt joins (measured).** `node SKILL/scripts/edit.mjs joins <slug>` compares the last frame before every join with the first frame after it. A join the storyboard expects to continue (`make the first frame match the image End frame`) whose picture jumps (difference 12 or more, and at least 4 times the motion around it) is abrupt. `--apply` sets a 5-frame dissolve on each. Planned cuts (`a cut away from End frame`) stay hard cuts.
2. **Wrong mouths (looked at).** Make a frame sheet of every clip from the rendered picture: `ffmpeg -ss <start> -t 10 -i out/<slug>-picture.mp4 -vf "fps=3,scale=320:-1,tile=6x5:padding=3:color=white" -frames:v 1 out/review/Vnn.jpg`. Look at each one against the words under it (`work/cues.json`). A mouth that opens and closes under a voice that is not its own is wrong, unless the words describe that face doing it ("It squeaked that…", "…and smiled", "Nimbu's chirrup", a hum or trill). Close and medium faces under narration are where Flow fails most; dialogue clips usually move only the speaker. Stack three sheets per image (`vstack`) to review faster.
3. **Fix order for a wrong mouth.** First, **cover** it with an overlay of a fitting shot: a listener, or the place itself, chosen to bridge into the next words, never a shot that contradicts the story (a character already on the stone before the narration says he climbs it, a shot whose zoomed-out frame shows what a `zooms` crop removed). Second, **reframe** it with a moving `zooms`. No mouth patches and no outside lip-sync services. In a song, cover only clear failures: covering most of the song hides the singers.
4. **Restore dropped frames** where `noDrop` keeps every speed within 108%, and re-run `analyze` on those clips to confirm the lines still read ok.
5. Render with progress, then `qc`, then list every change with its timecode for the user (they check them while watching the film).

## 6. Off-screen narration and the cut

The picture follows the narration, as the storyboard wrote it (sync-rules, Off-screen narration). `analyze` notes every shot Flow moved against the storyboard's shot times: check each one with `sheets --range` around the narrated word. A shot that arrives early (a subject before its name) or a mouth moving under narration is covered with an overlay or regenerated.

## 7. Embedded sound effects

Some clips carry effects that Flow timed to the picture (a splash, a tap, a thump). They come from each clip's own audio, so they move with the picture through every retime and cover.

```bash
node SKILL/scripts/edit.mjs sfx <slug>                # scan: embedded-sfx.md, candidate hits per clip
sh SKILL/scripts/setup-demucs.sh --check              # Demucs installed?
node SKILL/scripts/edit.mjs sfx <slug> --separate     # Demucs voice/effects split of every clip
```

Flow speaks the narration over almost every clip, so without separation there is little clean audio between words. Demucs (`htdemucs`, two stems) removes Flow's voices and keeps the effects and Flow's own music. It is about 2 GB (PyTorch): ask the user before running `setup-demucs.sh` (it needs Python 3.10 to 3.12). If pip dies with `ValueError: invalid literal for int()` in `truststore/_macos.py`, Python cannot read the macOS version because Homebrew's `pyexpat` needs a newer libexpat than macOS 26.0.x ships; the script and `sfx` put Homebrew's expat first (`brew install expat` if it is missing).

Set each clip that keeps its effects in `edit.json` `sfx`:

| Mode | Source | Use |
| --- | --- | --- |
| `off` (default) | none | No embedded sound |
| `stem` | Demucs `no_vocals` | Effects under speech. Add `windows` so Flow's own music does not double the score |
| `gate` | Flow audio with Flow's speech muted | Short, clean effects between words, no Demucs |
| `raw` | Flow audio as it is | Flow-audio films only |

A clip's entry looks like `"V12": { "mode": "stem", "windows": [[2.1, 3.4]], "gainDb": -2 }`, with windows in clip seconds.

The user confirms each window by listening (`embedded-sfx.md` lists the candidates beside the storyboard's `Sound:` line). Then run `edl` again: it builds `work/sfx-layer.wav`, exactly the master's length, every piece placed and retimed with its picture.

## 8. Score

Run `/flow-music-score` with the master this edit uses (`--audio <story-with-song.wav>`, not `story-full.wav`, when the film has a song), and give it `edits/<slug>/embedded-sfx.md`: in the cue sheet, the Foley and Sound Effects columns say `-` (embedded) wherever a clip keeps its own effects, so nothing doubles. Leave the movements for the song window light or silent: the song carries its own accompaniment. Then set `score` in `edit.json` to the stems folder. The score's length is the master's, so it can be made while clips are still being fixed. Never regenerate a score the user has approved.

## 9. Mix

```bash
node SKILL/scripts/edit.mjs mix <slug>
```

| Bus | Treatment (edit.json `mix`) |
| --- | --- |
| Master voice (narration, dialogue, song) | 0 dB, untouched: every other level is set against it |
| Score music | `music` dB (default -8), out across each song with 1.5 s ramps (`songMusic`: `out`, `duck`, or `keep`), ducked under the voice by a sidechain compressor (ratio 8, 20 ms attack, 450 ms release) |
| Ambience | `ambience` dB (default -18), 80 Hz high-pass, light duck (ratio 2) |
| Score foley and SFX | `foley`, `scoreSfx` dB: gap fillers only |
| Embedded SFX layer | `embedded` dB (default 0): Flow mixed them under its own speech already |
| Final | Two-pass loudnorm to `target` -14 LUFS, true peak `tp` -1 dBTP, exactly the master's sample count |

It reports how far the bed sits under the voice while anyone speaks (aim: median 15 to 20 dB, worst 5% at least 10 dB) and warns outside that. Change the gains in `edit.json` and run it again; the stems are never altered. Run `edl` afterwards so Studio previews the new bed. Ask the user to listen for any effect or note that masks a word.

## 10. Render and QC

```bash
node SKILL/scripts/edit.mjs render <slug>    # Remotion Film (muted) + the mix -> out/<slug>.mp4
node SKILL/scripts/edit.mjs qc <slug>
```

`render` and `preview` print a progress line every 2% (frames rendered and encoded, elapsed, ETA), from Remotion's `renderMedia` through `remotion/render.mjs`, so the progress shows in a terminal and in a captured background log. A full 1080p film renders at roughly 15 to 25 frames a second on an Apple-silicon Mac. When it runs in the background, read the last progress line to report how far it has got.

`qc` passes only when all of these hold:

- the frame count equals the master's frames and the length matches it;
- the loudness is within 1 LU of the target and the true peak is under its limit;
- whisper hears at least 97% of the master's words in the film, in place within 0.25 s;
- every clip with an on-screen line is `accepted`, nothing is left in `regenerate`, and no clip is missing.

Then the user watches the film once at full speed with sound.

## 11. Subtitles

```bash
node SKILL/scripts/edit.mjs subtitles <slug> [--speakers] [--chars 42] [--lines 2]
```

It writes `out/<slug>.srt` and `out/<slug>.vtt` (upload either to YouTube as closed captions) from `work/cues.json`, so every caption uses the script's own words and punctuation, timed to the master, which is the film's clock (retimes and overlays never move the sound).

- Lines split at a clip cut are joined again.
- Captions break at punctuation: at most 2 lines of 42 characters and 6 seconds each, at least 1 second, held 0.4 s after the last word unless the next caption starts sooner.
- Sung lines are marked with ♪.
- `--speakers` adds `MAMA YETI:` when a character other than the Narrator starts speaking.

Run `cues` first if the timeline changed. Read the first captions, one dialogue line and one song line before handing them over.

## Hand-off

Link `out/<slug>.mp4`, `out/<slug>.srt`, `report.md`, and the sheets folder. Say:

- what passed QC, and anything that failed;
- the clips retimed, with their speed changes, drops and holds;
- the clips covered;
- the clips to regenerate, and why;
- the clips still missing;
- the embedded SFX kept;
- the mix levels;
- what still needs the user's ears and eyes.

Nothing in `edits/` is committed.

## Improving this skill

Each run teaches something. When a step fails or a check misleads, fix the script or the rule here, and add a dated line below. Keep the line to what changed and why.

- 2026-11-28 (Garden of Voices, first run): reference words must not carry their master `start` into `align()`, or unmatched words look matched (offsets of 6000 frames). Per-word offsets jitter 1 to 2 frames, so lines are judged by median and trend, never by one word. Pure speed warps could not absorb most offsets; dropping frames at cuts (including the clip's head and tail) and short tail holds made most moves feasible. One `asplit` of the master feeding two sidechain compressors stalled ffmpeg (the bed went silent after 403 s), so each key now reads the master separately. Flow's speech is a proxy: a line at -0.5 f by audio still opened 1 frame late on the sheet, so the sheets decide.
- 2026-11-28 (same run, render and QC): the full 11,150-frame 1080p film rendered in 8 min 44 s. `render` and `preview` now go through `remotion/render.mjs` so progress prints every 2% (the CLI's `--log=error` hid it). `qc` had the same `align()` bug (coverage always 100%); fixed, the true figure was 98.5%. Whisper re-times a few sung words and shouts by 0.3 to 1 s on the same audio, so `qc` fails on moved words only above 2%.
- 2026-11-28: the Demucs install first failed everywhere, and the agent wrongly blamed its sandbox. The cause was Homebrew Python's `pyexpat` missing `_XML_SetAllocTrackerActivationThreshold` in the system libexpat on macOS 26.0.1, so `platform.mac_ver()` was empty and pip crashed. Fixed with `DYLD_LIBRARY_PATH=/opt/homebrew/opt/expat/lib` in `setup-demucs.sh` and for Demucs runs. Read the real traceback before blaming the environment. One Demucs call for all clips separated 31 clips in about a minute, with Flow's voice about 18 dB above the rest.
- 2026-11-28 (all 47 clips): measured against Flow's own singing, every song clip (V35 to V45) read 10 to 65 frames off with no consistent shift, and the picture check (`mouth`) found no correlation either. Flow sings the song with its own phrasing, so its mouths follow that, not the recording: whisper offsets on song clips are not a basis for moves. Judge song clips on the sheets (open on held vowels, closed on m/b/p) and regenerate the ones that fail; never auto-apply their moves. `sfx --separate` now redoes a clip whose Flow audio is newer than its stem (a replaced take). Added `zooms` and reversed overlays for the user's first edit notes (crop Babu's feet at 0:40, a climb-down at 4:42 made from the climb-up at 0:56 played backwards).
- 2026-11-28 (no-reshoot pass): 18 of the 26 joins meant to continue from an end frame jumped (difference 15 to 52), and were fixed with 5-frame dissolves from the held last frame. In a frame review of all 47 clips, one face clearly talked under the Narrator (Video 6, Babu's close-up); it was covered with the golden empty glade from Video 2, which bridges into "One golden evening". Most mouths that moved under narration fitted the words (squeaked, smiled, chirrup, trill), so always read the words before calling a mouth wrong. Three of four dropped-frame spots were restored with `noDrop` (speeds 102.8 to 106.9%); Video 21 kept its head drop (121% otherwise).
