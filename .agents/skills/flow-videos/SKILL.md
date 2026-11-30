---
name: flow-videos
description: >-
  Generate every video of a Yeti storyboard in Google Flow, one after another, on the user's behalf, by driving
  their signed-in Flow tab with browser automation and the Flow Video Runner extension's own code
  (tools/flow-video-runner/content.js). For each `## Video N - <Title>` it attaches the images its `Images:` line
  names (a plate, or the previous video's `End frame V<N-1>`) from Flow's + picker, pastes its `Agent prompt:` word
  for word into the Flow Agent's prompt box, links every @Name in the Cast line as a Character chip, sends it, waits
  for the clip to render, renames it `V<N> - <Title> - take <k>`, opens it, saves its last frame and names it
  `End frame V<N>` for the next video, then moves the clip into its `Video N - <Title>` collection and the end frame into the collection of the video that opens on it. Skips videos already done (found by name wherever they are), so a run can stop and resume. Use for "generate
  the videos", "make all the clips", "run the storyboard in Flow", "automate the video generation", "generate
  Video 3 again", or /flow-videos. Takes a storyboard from prompts/ whose Flow project is set up
  (/flow-characters, /flow-agent-setup).
---

# Generate a storyboard's videos in Flow

Pipeline: **storyboard → `make-runner.mjs` → serve → load the runner in the film's Flow project → `__fvrRun()` → watch with `__fvrWait()` → check each take → report.**

`SKILL` = `.agents/skills/flow-videos` (Claude Code reaches it through `.claude/skills/flow-videos`). Run every command from the repository root. It needs Node.js and a browser-automation tool that can open a tab and run JavaScript in the page (Claude in Chrome's `javascript_tool`, Antigravity's browser, or Codex's browser tool).

Setup for Claude Code, Codex, and Antigravity: [tools/flow-video-runner/SETUP.md](../../../tools/flow-video-runner/SETUP.md).

**Two modes, one code.** The Flow Video Runner extension (`tools/flow-video-runner/`) holds all the code; browser-automation tools cannot click its side panel, so the skill reaches it from page JavaScript in one of two ways:

| Mode | When | What runs the generation | Who drags clips into collections |
| --- | --- | --- | --- |
| **Extension** (`--extension`) | The extension, version 1.2.0 or later, is installed in the browser the agent drives (the page's `document.documentElement.dataset.flowVideoRunner` shows its version) | The installed extension; the agent loads a small bridge that hands it the plan (`window.postMessage`) and follows `#fvr-state` | The extension (`chrome.debugger`) |
| **Runner** (default) | No extension, or an older one | The extension's `content.js` and `storyboard.js`, loaded into the page | The agent, with its browser tool's mouse drag (section 3) |

Check the dataset first and pick the extension mode when it is there: it needs no drags from the agent. Never run both modes in one tab at once.

## 0. Before starting

- The film's project exists in Flow under the storyboard's title, with its plates uploaded and named `Plate - <Location>`, the three instruction cards in Agent settings → Memory, and Video defaults on Omni 1.2 Flash in the film's aspect ratio (`/flow-agent-setup`). Confirm before generating should be **Never**, or the Agent stops to ask before every clip (the runner answers one question with "Yes, generate it now", then stops).
- Every `@` story cast member is a saved Character (`/flow-characters`). The runner stops at a video whose Cast line names a Character it cannot link, before sending anything.
- Generating costs Flow credits (about 15 per 10-second clip at 720p with Omni 1.2 Flash; check the prompt box settings). Say how many videos will be generated and that they use credits, and go ahead only when the user asked for the generation in this session.

## 1. Make the runner

```bash
node SKILL/scripts/make-runner.mjs prompts/<film>-storyboard.md [--extension] [--from N] [--to N] [--regenerate 3,5] [--out <file.js>]
```

It prints each video with the images it attaches, the Characters it links, and the end frame it saves. `--from`/`--to` limit the run; `--regenerate` makes a new take of those videos even when one exists (the new take is `take 2`; its end frame is not replaced unless the old one is deleted first, see section 5). `--no-organize` leaves the clips and end frames in the main grid. `--start-minutes` (default 4) and `--render-minutes` (default 12) are the time limits for the Agent to start a clip and for Flow to finish it.

## 2. Load it in the film's project

1. Open a new tab (Claude in Chrome: `tabs_context_mcp` with `createIfEmpty`) at `https://flow.google.com/`, open the project named after the film, and make sure the Flow Agent panel is open (its "What do you want to create?" box). If Flow asks to sign in, stop and ask the user; never type credentials.
2. Serve the runner in the background: `node .agents/skills/flow-characters/scripts/serve-runner.mjs <runner.js>` (port 8765; it rereads the file on every request, so a rebuilt runner needs no restart).
3. Load and start it in one call (Flow enforces Trusted Types):

```js
const ac = new AbortController(); setTimeout(() => ac.abort(), 8000);
const t = await (await fetch("http://127.0.0.1:8765/runner.js", { signal: ac.signal })).text();
const p = trustedTypes.createPolicy("flow-videos-" + Date.now(), { createScript: s => s });
(0, eval)(p.createScript(t)) + " | " + __fvrRun()
```

The same lines load either mode: the runner answers `flow-videos runner ready: …`, the bridge `flow-videos bridge ready (extension <version>): …`, and `__fvrRun()` in the bridge says plainly when the extension is missing or older than 1.2.0 (then reload it in `chrome://extensions`, reload the tab, or rebuild without `--extension`). If the fetch aborts (Chrome's local-network prompt, or an agent whose browser cannot reach this machine's 127.0.0.1), paste the file's text as the JavaScript call instead and then call `__fvrRun()`.

## 3. Watch

```js
await __fvrWait(35)   // status, the current video and step, done, skipped, errors, the last log lines
```

Call it again while `status` is `running`, with a one-line progress note to the user between calls (which video, which step). A clip takes about one to three minutes to render; the whole video, with attaching, linking, and the end frame, about two to four. Each step:

| Step | What it does |
| --- | --- |
| submit | Clears the Agent's prompt box, attaches each image from the + picker (film's project, All), pastes the prompt, links the @ Characters (Characters project), sends |
| generate | Waits for a new clip tile to appear and finish (`flow-pending-tile` gone, a thumbnail in place). If the Agent answers without starting one, it answers one confirmation question with yes; otherwise it stops with the Agent's words |
| rename | Names the clip `V<N> - <Title> - take <k>` |
| end frame | Opens the clip, skips to its last frame, Save frame, back to the grid, renames `Saved frame from …` to `End frame V<N>` |
| organize | Moves the clip onto its `Video N - <Title>` collection and `End frame V<N>` onto the collection of the video that opens on it (`Video N+1 - …`), the Flow Storyboard Downloader's layout. A video already done but left in the main grid is moved too |

**The drags (runner mode only) are yours.** In extension mode the extension drags and `__fvrWait` never asks. Flow moves a tile into a collection only on a real mouse drag onto the collection's row in the Library list, which page code cannot make. So at each move the runner pauses, logs `Drag needed: "<item>" onto "<collection>"`, and `__fvrWait` returns at once with `drag: { item, to, from: [x, y], onto: [x, y] }` in the coordinates of a 1568-pixel-wide screenshot (`__fvrDragAt(<width>)` gives them for another width; check the frame width your screenshots report; a browser tool that takes page (CSS) pixels uses `__fvrDragAt(innerWidth)`). Do the drag with the browser tool (Claude in Chrome: `computer` `left_click_drag` from `from` to `onto`; Antigravity's and Codex's browser tools: their mouse drag, press at `from`, move, release at `onto`), then call `__fvrWait` again: it confirms `Moved …` once the tile leaves the grid, or asks again (three tries, two minutes each). Every video makes two drags (one for the last video). The extension does the drags itself with `chrome.debugger`.

`__fvrStop()` stops after the current step. A page reload loses the runner: load it again and call `__fvrRun()`; finished videos are skipped, and a clip still rendering from before is waited for rather than sent again.

## 4. Check each take

The runner checks the mechanics, not the picture. After each video (or at the end), open the take or screenshot its last frame and check it against its Agent prompt: the beats in order, every Yeti on-model (fur colour, tuft, no horns, five fingers), Babu Yeti's scale beside a grown-up, the magic in its own colour, and the last frame matching the next video's `Images:` line description. A take that fails: tell the user, and with their go-ahead regenerate it (section 5).

## 5. Fix and resume

- **Stopped with an error**: read `__fvrState.errors`, screenshot the tab, fix the cause, then `__fvrRun()` again; it resumes at the stopped video.
  - `"<name>" is not in this project`: the plate is missing or not yet renamed (`/flow-agent-setup`), or the previous video's end frame was not saved.
  - `No saved Character for @<Name>`: build it with `/flow-characters`.
  - `The Agent did not start a clip. It said: "…"`: a refusal or a question. For a refusal, follow the storyboard skill's refusal steps (cinematic-clips section 8), change the storyboard, rebuild the runner, and run again.
  - `The clip did not finish`: Flow is slow or the clip failed; look at the tile.
- **The end frame is the wrong shot** (Flow moved a shot within the clip): open the take, pause on the right frame, Save frame, and rename it `End frame V<N>` by hand (or with the Flow Storyboard Downloader's **Save frame at playhead**), deleting the wrong one first.
- **Regenerate a video**: move its wrong take and, if it has one, its `End frame V<N>` to the trash in Flow, then `make-runner.mjs … --from N --to N --regenerate N` and run. Every later video that opens on that end frame should be regenerated too.

## 6. Hand off

Stop the server and close the tab you opened. Report each video with its take name, its end frame, and the collections they are in, anything skipped or regenerated, any error, and how the takes looked. The Flow Storyboard Downloader downloads the takes at 1080p from the collections. Next: `/flow-audio-edit` to assemble the film.

## Checklist

- [ ] The run happened in the project named after the storyboard, with the user's go-ahead to spend credits.
- [ ] Every video has a take `V<N> - <Title> - take <k>` in its own collection, and every video a later one opens on has `End frame V<N>` in the next video's collection.
- [ ] Each take was checked by eye against its prompt, and the user was told about any that failed.
- [ ] No browser call awaited longer than about 35 s; no credential typed; the server stopped and the tab closed.
