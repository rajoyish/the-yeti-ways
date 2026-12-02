# Automate video creation: setup for Claude Code, Codex, and Antigravity

The `flow-videos` skill and the Flow Video Runner extension turn a finished storyboard into its Flow clips with no clicking from you. For every `## Video N - <Title>`, they:

1. attach the images that video needs, and paste its Agent prompt;
2. link the Characters, send the prompt, and wait for the clip;
3. name the clip `V<N> - <Title> - take 1`, and save its last frame as `End frame V<N>` for the next video;
4. file the clip in its `Video N - …` collection, and the end frame in the next video's collection.

You ask your assistant once ("generate the videos for prompts/…-storyboard.md") and watch.

All three assistants use the same skill and the same extension. The skill runs in one of two modes:

| Mode | You need | The agent | Best for |
| --- | --- | --- | --- |
| **Extension mode** | The Flow Video Runner extension (1.2.0 or later) installed in the browser your agent drives | Loads a small bridge that hands the storyboard to the extension, then only watches | Every assistant, and especially Codex and Antigravity: the extension does the collection drags itself |
| **Runner mode** | Nothing beyond the agent's browser tool | Loads the extension's code into the page, watches, and makes one mouse drag per clip and per end frame (11 for a 6-video film) | Claude Code, whose Chrome tool drags well, or when the extension can't be installed |

The agent picks the mode by itself: it uses extension mode whenever the extension is in the tab.

Tested on 2026-11-30 with Claude Code and Claude in Chrome, in runner mode, on `prompts/babu-yeti-silver-mist-fox-60s-storyboard.md` (6 videos generated and filed). Extension mode, and the Codex and Antigravity steps below, follow the same code but have not yet run end to end. Report anything that differs.

---

## 1. One-time setup (whichever assistant you use)

### 1.1 Tools on this Mac

- **Node.js 20 or later**: check with `node -v`. The skill's scripts and the little local server that hands the runner to the browser are Node.
- **Google Chrome**, signed in to the Google account that has your Flow plan (Google AI Pro or Ultra; each 10-second Omni 1.2 Flash clip at 720p costs about 15 credits).

### 1.2 Link the skills

From the repository root:

```sh
sh .agents/link-agents.sh
sh .agents/link-agents.sh --check
```

This makes every skill in `.agents/skills/` visible to Claude Code (through `.claude/skills/`) and to older Antigravity installs (through `.agent`). Codex and current Antigravity read `.agents/skills/` directly. Start a new session afterwards, or reload the assistant's skills.

### 1.3 Install the Chrome extensions

Install them in the **Chrome profile your agent's browser uses** (see each assistant below; Antigravity's browser uses a profile of its own). For each folder: open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose the folder.

| Extension | Folder | Needed for |
| --- | --- | --- |
| **Flow Video Runner** | `tools/flow-video-runner` | Extension mode, and running videos from its side panel yourself |
| Flow Storyboard Downloader | `tools/flow-collection-downloader` | Creating the film's project and its `Video N - …` collections, and downloading the finished clips at 1080p |
| Flow Character Linker | `tools/flow-character-linker` | Optional: the **@ Link** button, for pasting prompts by hand |
| Flow Account Seeder | `tools/flow-account-seeder` | Optional: moving Characters, plates, and cards to another Flow account when credits run out |

After a `git pull` that changes an extension, click its reload arrow in `chrome://extensions` and reload the Flow tab. The runner checks the version and tells you when the extension is older than 1.2.0.

### 1.4 Two one-time permissions

- **Local network.** The first time the agent's Flow tab fetches the runner from this Mac (`http://127.0.0.1:8765`), Chrome may ask whether flow.google.com may access devices on your local network. Click **Allow**. If you don't, the agent pastes the runner instead, which works but is slower.
- **Debugging bar.** In extension mode, Chrome shows "Flow Video Runner started debugging this browser" for a second during each collection drag. It closes by itself. Don't click **Cancel**, or that drag fails (the runner retries it twice).

### 1.5 Flow settings the run relies on

`/flow-agent-setup` sets these for each film; check them if you set up a project by hand:

- **Agent settings → Confirm before generating: Never.** With **Always**, the Agent stops to ask before every clip. The runner answers one question with "yes", then stops.
- **Video defaults: Omni 1.2 Flash**, in the film's aspect ratio, 1 output.
- The **Flow Agent** panel is open in the project (its "What do you want to create?" box).

---

## 2. The pipeline for each film

The same with every assistant (Codex writes `$skill` where the others write `/skill`):

| Step | Command or tool | Result |
| --- | --- | --- |
| 1 | `/cinematic-clips`, `/storyboard-60s`, … | `prompts/<film>-storyboard.md` |
| 2 | `/flow-character-builder <storyboard>` | A file per new story cast member in `prompts/characters/` |
| 3 | `/create-flow-assets <storyboard>` | Plates and Character images in `references/` |
| 4 | Flow Storyboard Downloader → **Create project & collections**, then upload the plates to the film's project and the Character images to the **Characters** project | The film's project with `Video 1 - …` to `Video N - …` |
| 5 | `/flow-characters <storyboard>` | The story cast saved as Flow Characters |
| 6 | `/flow-agent-setup <storyboard>` | Plates named, three Memory cards, Agent and View settings |
| 7 | **`/flow-videos <storyboard>`** | Every clip generated, named, its end frame saved, both filed in their collections |
| 8 | Check each take; regenerate any that miss (`/flow-videos` with "regenerate Video 3") | |
| 9 | Flow Storyboard Downloader → **Download videos**, then `/flow-audio-edit` | The finished film |

---

## 3. Claude Code

**Browser:** Claude in Chrome, the Chrome extension that lets Claude Code drive your own signed-in Chrome.

1. Install **Claude in Chrome** from the Chrome Web Store and sign in with your Claude account.
2. In Claude Code, connect it with `/chrome`, or start the session with `claude --chrome`. Claude opens its own tab group in your normal Chrome profile, where you are already signed in to Flow. Install the extensions from 1.3 in this same profile.
3. In Claude in Chrome's settings, allow **flow.google.com**.
4. Ask:

   ```text
   /flow-videos prompts/babu-yeti-silver-mist-fox-60s-storyboard.md
   ```

   Or in plain words: "Generate all the videos for the Silver Mist Fox storyboard in Flow." You can also ask for "only Videos 3 to 6", or "regenerate Video 4".

Claude builds the runner, serves it, opens the film's project, and starts. Between checks it posts a progress line ("Video 3: generating"). In runner mode it does each collection drag with its mouse tool.

**Fewer permission prompts.** Allowing these commands for the project saves a prompt per step: `node .agents/skills/flow-videos/scripts/make-runner.mjs` and `node .agents/skills/flow-characters/scripts/serve-runner.mjs`. Use `/permissions`, or answer "Yes, and don't ask again" the first time each runs.

---

## 4. Codex

**Skills:** Codex finds `flow-videos` in `.agents/skills/`. Call it with `$flow-videos` or by describing the job.

**Browser:** Codex needs a browser tool that can open a tab, run JavaScript in the page, and, for runner mode, make a mouse drag.

1. **Run Codex on this Mac** (the CLI, the IDE extension, or the desktop app), not as a cloud task. The browser must reach the local server on `127.0.0.1`, and the storyboard and Node scripts are on this Mac.
2. Turn on Codex's browser use with your own Chrome, and sign in to Flow in the browser it drives. If Codex drives a separate browser profile, sign in to Flow there and install the extensions there too.
3. **Use extension mode**: install **Flow Video Runner** (1.3) in that browser. The agent then never has to drag, which is the step browser tools differ on most.
4. Allow Codex to run `node` in this repository: approve the first `make-runner.mjs` and `serve-runner.mjs` runs, or use an approval mode that allows local commands.
5. Ask:

   ```text
   $flow-videos prompts/babu-yeti-silver-mist-fox-60s-storyboard.md
   ```

If the extension can't be installed in Codex's browser, runner mode still works when its tool can drag. Its mouse works in page pixels, so the drag points come from `__fvrDragAt(innerWidth)`. If neither works, the clips are still generated, named, and given end frames, and only the filing fails: build the runner with `--no-organize` and drag the clips into their collections yourself.

---

## 5. Antigravity

**Skills:** Antigravity reads `.agents/skills/` (older versions `.agent/skills/`, which `link-agents.sh` provides). Call it with `/flow-videos` or by describing the job.

**Browser:** Antigravity's browser agent drives Chrome through the **Antigravity browser extension**, in a Chrome profile of its own.

1. Set up Antigravity's browser (it installs its extension the first time an agent opens a page), then open `https://flow.google.com` in **that** browser and sign in to the account with your Flow plan.
2. In that same profile, open `chrome://extensions` and install **Flow Video Runner** and the **Flow Storyboard Downloader** (1.3). Extension mode is the one to use here.
3. Let the agent run terminal commands: set the terminal's auto-execution policy to allow `node`, or approve the first `make-runner.mjs` and `serve-runner.mjs` runs.
4. Ask:

   ```text
   /flow-videos prompts/babu-yeti-silver-mist-fox-60s-storyboard.md
   ```

Antigravity's page actions also use page pixels. In runner mode the drag points come from `__fvrDragAt(innerWidth)`; the same fallbacks as Codex apply.

---

## 6. During and after a run

- **Time.** About two to four minutes per video: one to three minutes for Flow to render, the rest for attaching, linking, the end frame, and filing. A 6-video film takes 15 to 25 minutes.
- **Credits.** One generation per video (about 90 credits for six at 720p). Regenerating a video costs another.
- **Stop.** Tell the agent to stop: it calls `__fvrStop()`, and the run ends after its current step. In the extension's side panel, use **Stop**.
- **Resume.** Run it again. Finished videos are skipped, wherever they are filed, and a clip still rendering is waited for, not sent again.
- **Check every take.** The run checks the mechanics, not the picture. Watch each clip, and in particular check that its last frame suits the next video. To redo one, move its take and `End frame V<N>` to the Flow trash, then ask for "regenerate Video N" (and the videos after it, which open on its end frame).
- **Don't use the Flow tab** while a run is going. Clicking or scrolling in it can move a tile from under a drag or close the picker mid-step. Use another tab or window.

### When something goes wrong

| The agent reports | What to do |
| --- | --- |
| `"Plate - …" is not in this project` | Upload the plate and run `/flow-agent-setup` to name it |
| `"End frame V3" is not in this project` | Video 3's end frame wasn't saved: ask the agent to save it, or regenerate Video 3 |
| `No saved Character for @…` | Run `/flow-characters <storyboard>` |
| `The Agent did not start a clip. It said: "…"` | Check the active Agent response and the media grid. If the Agent refused, follow the storyboard skill's refusal steps (`cinematic-clips` section 8), fix the prompt, and run again. |
| `Flow left the prompt in the composer after Send` | Flow did not accept the prompt within 30 s. Before you resume, check whether the draft is still in the Agent composer and whether a clip is already processing; resuming while it renders sends the video twice. Extension mode clicks Send through Chrome's debugger, and falls back to a plain click (logged) if the debugger can't attach. |
| `The Agent's prompt box is not showing` | Open the Flow Agent panel in the project |
| `This tab is in "…", not "<film>"` | Open the film's own project (its name must match the storyboard's title) |
| `… older than 1.2.0` | Reload the Flow Video Runner in `chrome://extensions`, then reload the Flow tab |
| `did not move to "Video N - …" after 3 tries` | Drag that tile onto its collection yourself, then run again |
| The run hangs on the first step | Chrome's local-network prompt is waiting: click **Allow** in the Flow tab |

---

## 7. Without an assistant

The extension runs by itself too. Open the film's project in Flow, click the Flow Video Runner icon, drop the storyboard on the side panel, choose the video range, and click **Generate videos**. See [README.md](README.md).
