---
name: flow-audio-edit
description: Assemble and master a Yeti film from its 10-second Google Flow clips using Flow's own voices, music, and sound effects with no lip-syncing, no recorded narration, and no separate Flow Music score. Drives lip-sync-edit without modifying it: builds an exact-length master from the clips' own audio, applies 5-frame dissolves only on abrupt continuation joins, normalizes to -14 LUFS / -1 dBTP, generates per-clip review sheets, renders, and runs QC. Use for "edit with Flow's own audio", "no lip-sync", "keep the videos' voices and music", "assemble the clips", or /flow-audio-edit.
---

# Flow-audio edit: assemble clips with Flow's own sound

Pipeline: **flow-master → init → set width/height → ingest → scaffold → whisper check → cues → joins --apply → edl → mix → review sheets → render → qc → hand-off.**

`SKILL` = `.agents/skills/flow-audio-edit` (Claude Code reaches it through `.claude/skills/flow-audio-edit`).
`EDIT` = `.agents/skills/lip-sync-edit/scripts/edit.mjs`. Run every command from the repository root; **never copy or modify anything in `.agents/skills/lip-sync-edit`**.

**Needs:** Node 18+, `ffmpeg`/`ffprobe`, `whisper-cli` with `~/.cache/whisper-cpp/ggml-medium.en.bin`, and npm/network on first `scaffold` + `render` (Remotion headless Chrome).

## Rules for this edit

1. **The master is the clips' own audio.** Build `edits/<slug>/source/flow-master.wav` with `SKILL/scripts/flow-master.mjs`. It measures each clip's loudness, halves per-clip loudness jumps toward the film median (keeping louder cues slightly louder), and crossfades every join: Flow's audio is `9.980 s` with a ~`50 ms` silent head, so butted clips stop and start hard. Each clip but the last is extended by its own last `0.30 s` played backwards (`areverse`, which continues the same music and room tone) and faded out over `0.10 + 0.30 s` (`curve=qsin`); the next clip fades in over `0.30 s` from its own start; the last clip fades out over its final `0.40 s`. Every clip is placed with `adelay` at exactly `(N-1) x 10.000 s` and the clips are summed with `amix=normalize=0`, then padded/trimmed to exactly `N x 480000` samples at 48 kHz stereo, so the sound stays in sync with the picture. Never use the concat demuxer (it comes out ~0.12 s short). If running multi-input `ffmpeg` loops in a shell, use `bash`, not `zsh` (`zsh` reads `"$i:a"` as a path modifier). Check that the resulting WAV is exactly `N x 10.000 s` (`N x 480000` samples).
2. **No lip-sync work.** Skip `analyze`, `moves`, `mouth`, `fixes`, and `segments`. Flow's mouths already match Flow's audio.
3. **Master-only mix.** Leave `edit.json` `"sfx"` empty (`{}` / `off`) and `"score"` at `null`. The master already carries Flow's voices, music, and sound effects, so `"raw"` or a score would double them.
4. **Whisper.** Wait until `~/.cache/whisper-cpp/ggml-medium.en.bin` exists (`sh .agents/skills/record-story/scripts/setup-whisper.sh --check`). If it is missing, ask or run `sh .agents/skills/record-story/scripts/setup-whisper.sh` without `--check` before running `cues` or `qc`.

## 0. Inputs

- **Storyboard:** `prompts/<film>-storyboard.md` (`## Video N - Title` sections, vertical `9:16` or horizontal `16:9`)
- **Clips folder:** e.g. `~/Downloads/<Film Title>/` (`Video 1 - ....mp4` … `Video N - ....mp4`, 24 fps, 240 frames)
- **Slug:** `<film>` (storyboard filename without `-storyboard.md`)

## 1. Build the exact-length master

```bash
node .agents/skills/flow-audio-edit/scripts/flow-master.mjs prompts/<film>-storyboard.md --clips "<clips folder>"
```

This picks one take per video the exact way `ingest` does (pinned `takes` in `edit.json`, else highest `take N`, else newest), writes `edits/<slug>/source/flow-master.wav`, and checks that its length is exactly `N x 10.000 s` (`N x 480000` samples, 48 kHz stereo).

## 2. Init, dimensions, ingest, scaffold

```bash
node .agents/skills/lip-sync-edit/scripts/edit.mjs init prompts/<film>-storyboard.md --clips "<clips folder>" --audio edits/<slug>/source/flow-master.wav
```

Set `width` and `height` in `edits/<slug>/edit.json` from the storyboard's aspect ratio **before** `ingest` (so proxies are scaled to the film size):
- Vertical `9:16`: `"width": 1080, "height": 1920`
- Horizontal `16:9`: `"width": 1920, "height": 1080`

Verify `"score": null` and `"sfx": {}` in `edit.json`, then run:

```bash
node .agents/skills/lip-sync-edit/scripts/edit.mjs ingest <slug>
node .agents/skills/lip-sync-edit/scripts/edit.mjs scaffold <slug>
```

Check that `ingest` reports `N of N clips ready` with `0` missing and no unexpected frame-count problems.

## 3. Whisper check and cues

```bash
sh .agents/skills/record-story/scripts/setup-whisper.sh --check
```

If missing, run `sh .agents/skills/record-story/scripts/setup-whisper.sh` (about 1.5 GB) and wait until `~/.cache/whisper-cpp/ggml-medium.en.bin` exists. Then run:

```bash
node .agents/skills/lip-sync-edit/scripts/edit.mjs cues <slug>
```

With no film timeline, every line `cues` detects is `off` screen (`0 on screen`). Any Yeti sounds or voices Flow added are in sync by construction.

## 4. Joins, EDL, and mix

```bash
node .agents/skills/lip-sync-edit/scripts/edit.mjs joins <slug> --apply
node .agents/skills/lip-sync-edit/scripts/edit.mjs edl <slug>
node .agents/skills/lip-sync-edit/scripts/edit.mjs mix <slug>
```

- `joins --apply` adds 5-frame dissolves only on joins where the storyboard expects continuity (`make the first frame match the image End frame`) and the measured picture jump is abrupt (`>= 12` and `>= 4x` surrounding motion). Planned cuts stay hard cuts.
- `edl` builds `edl.json` with `0` retimed segments and `master` audio only.
- `mix` runs two-pass `loudnorm` on the master alone to `-14 LUFS`, true peak `-1 dBTP`.

## 5. Review sheets

Make one 6x5 review contact sheet per clip from the picture and inspect every sheet by eye for off-model frames (wrong fur color, missing/extra fingers, tails, wrong tuft, extra Yetis, clothes/accessories, or wrong proportions):

```bash
mkdir -p edits/<slug>/out/review
for n in $(seq -w 1 N); do
  ffmpeg -v error -y -i "edits/<slug>/remotion/public/clips/V${n}.mp4" \
    -vf "fps=3,scale=320:-1,tile=6x5:padding=3:color=white" -frames:v 1 \
    "edits/<slug>/out/review/V${n}.jpg"
done
```

Or extract at `10 * (n - 1)` from `edits/<slug>/out/<slug>-picture.mp4` (`-ss <start> -t 10`) after `render`. Never repair characters in the edit (`.agents/rules/character-consistency.md`): list any off-model clip for regeneration in Flow.

## 6. Render and QC

```bash
node .agents/skills/lip-sync-edit/scripts/edit.mjs render <slug>
node .agents/skills/lip-sync-edit/scripts/edit.mjs qc <slug>
```

`qc` checks: `N x 240` frames, `N x 10.000 s`, loudness within `1 LU` of `-14 LUFS`, true peak within limit (`tp + 0.5` dBTP), and 0 missing clips.
- If `qc` fails asking for frame-by-frame sign-off on any clip (`not signed off frame by frame: Vnn`), add `"accepted"` entries for those clips in `edits/<slug>/edit.json` (e.g. `"accepted": { "V03": "Flow audio, in sync by construction" }`) and re-run `qc`.
- On an instrumental / no-dialogue film, `whisper-cli` may hallucinate a stray grunt or breath (e.g. `"huh"`) in `work/master.words.json` and hear `0` words in `work/final.words.json` after AAC encoding, causing `qc` to report `0.0% of words heard in place` even though the master is the sole audio bus. Inspect `work/master.words.json` and `work/final.words.json` to confirm no real spoken line was lost, and report the exact `qc` output rather than editing `.agents/skills/lip-sync-edit`.

## 7. Hand-off

Link `edits/<slug>/out/<slug>.mp4` and report:
- joins dissolved (and which joins stayed hard/clean cuts),
- mix loudness (LUFS) and true peak (dBTP),
- full QC result (frames, duration, loudness, true peak, word match, pass/fail),
- any clips flagged for regeneration or visual details for the user to check by eye and ear while watching once at full speed.

## Improving this skill

- 2026-11-29 (Babu Yeti and the Holiday Haul 60s, first run): assembled 6 vertical 9:16 Flow clips (1080x1920, 24 fps, 1440 frames, 60.000 s) with Flow's own audio (`flow-master.wav` exact 2,880,000 samples). `joins --apply` added 5-frame dissolves on 4 abrupt continuation joins (`V02|V03`, `V03|V04`, `V04|V05`, `V05|V06`), keeping `V01|V02` clean. `mix` hit `-14.55 LUFS` / `-0.60 dBTP`, and `render` + `qc` measured `1440 frames, 60.000 s, -14.55 LUFS, TP -0.52 dBTP`. On this no-dialogue film, `whisper-cli` heard one `"huh"` at `26.12 s` on `flow-master.wav` and `0` words after AAC muxing, triggering `qc`'s `0.0% of words heard` check; documented that false positive so future runs inspect `master.words.json` / `final.words.json` instead of touching `lip-sync-edit`. Review sheets caught a wall-mounted antler tangling visually behind Papa Yeti's head in `V03` for user eye-check while confirming all characters stayed on-model.
- 2026-11-29 (Babu Yeti and the Holiday Haul 60s, no-reshoot pass): no-reshoot fixes are zooms that crop the faulty detail, checked on sheets (four snapped zooms in `V5` and `V6`; `V5`'s `2.0x` bell insert shifted `x` to `0.62` after the sheet showed duplicate pink fur at `0.42`). `flow-master.mjs` now applies a `15 ms` clip-end fade-out before padding and halves per-clip loudness jumps toward the film median, bringing `V3`'s hard `-23.8 dBFS` tail down to `-119.9 dBFS` at the pad and passing `qc` (`1440 frames, 60.000 s, -14.46 LUFS, TP -0.84 dBTP, 100.0%` words).
- 2026-11-29 (same film, audio joins): the 15 ms fade still left 70–100 ms of digital silence (-120 dB) at every join, which the user heard as abrupt stops and starts. `flow-master.mjs` now crossfades each join with a 0.30 s reversed-tail extension and a 0.30 s fade-in, placed with `adelay` and summed with `amix`; measured in 10 ms windows from -100 to +150 ms around each join, the lowest level is now the clips' own quiet passages (-23 to -43 dB in the final film) with no dropout, and `qc` passed (`1440 frames, 60.000 s, -14.50 LUFS, TP -0.84 dBTP`). Measure joins this way after any change to the master.
