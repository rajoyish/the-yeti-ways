# Flow Video Runner

**Setting it up with Claude Code, Codex, or Antigravity:** see [SETUP.md](SETUP.md).

A Chrome extension that generates a storyboard's videos in Google Flow one after another with the Flow Agent, the way you would by hand:

1. **Attach** the images the video's `Images:` line names (a plate, or the previous video's `End frame V<N-1>`) from the prompt box's **+** picker.
2. **Paste** its `Agent prompt:` block, word for word, into the Agent's prompt box.
3. **Link** every `@Name` in its `Cast:` line as a Character chip, with Flow's own @ picker (the Flow Character Linker's method).
4. **Send** it, and wait for the Agent to start the clip and for Flow to render it. If the Agent asks a confirmation question instead, it answers yes once; a refusal stops the run with the Agent's words.
5. **Name** the clip `V<N> - <Title> - take <k>`.
6. **Save the end frame**: open the clip, skip to its last frame, **Save frame**, and rename it `End frame V<N>`, which the next video attaches.
7. **File them**: drag the clip onto its `Video N - <Title>` collection in the Library list, and the end frame onto the collection of the video that opens on it (`Video N+1 - …`). The + picker still finds an end frame inside a collection. Flow takes only a real mouse drag here, so the extension drags with `chrome.debugger`; Chrome shows a "started debugging this browser" bar during each drag, which closes by itself. Don't click **Cancel** on it.

A video that already has a take (and its end frame, when a later video opens on it), in the main grid or a collection, is skipped (and filed, if it is still in the main grid), so you can stop and start again anywhere. A clip still rendering when the page reloaded is waited for, not sent again.

It works with any storyboard written by `cinematic-clips`, `storyboard-30s`, `storyboard-60s`, or `story-to-storyboard`: it reads the `# <Title> <N>s Storyboard` heading (the Flow project's name), each `## Video N - <Title>`, its `Images:` line, and its `Agent prompt:` block.

## Before you run it

- The film's project exists in Flow under the film's title (Flow Storyboard Downloader → **Create project & collections**), with its plates uploaded.
- `/flow-agent-setup <storyboard>` has named the plates `Plate - <Location>`, added the three instruction cards to Agent settings → Memory, and set **Confirm before generating** to **Never** and the video defaults to Omni 1.2 Flash in the film's aspect ratio.
- `/flow-characters <storyboard>` has saved every `@` story cast member as a Character.
- The Flow Agent panel is open in the project ("What do you want to create?").

Each video uses Flow credits (about 15 for a 10-second Omni 1.2 Flash clip at 720p).

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder (`tools/flow-video-runner`).
3. Reload the open Flow tab.

After you change a file here, click the reload arrow on the extension's card, then reload the Flow tab.

## Use

1. Open the film's project in Flow and click the toolbar icon to open the side panel.
2. Drop the storyboard `.md` from `prompts/` on the panel. It lists each video with the images it attaches, the Characters it links, and the end frame it saves.
3. Choose **From** and **to** (or leave them for every video), tick **New takes** to make a new take even where one exists, and click **Generate videos**.
4. Watch the log. **Stop** ends the run after its current step.

Check each take by eye as it lands: Flow does what the prompt says, not always what you meant. To redo a video, move its take and its `End frame V<N>` to the trash, then run that video again with **New takes** (and the videos after it, which open on its end frame).

When the run is done, the main grid holds only the plates and the collections, and each collection holds its take and the end frame it opens on, ready for the Flow Storyboard Downloader.

## For agents

The `flow-videos` skill (`.agents/skills/flow-videos/`) loads this extension's `content.js` and `storyboard.js` into the Flow tab as a runner, because browser-automation tools cannot click an extension's side panel. One file serves both, so keep everything the run does in `content.js`. In the page, `window.__fvr` holds its functions, `__fvrRun(opts)` starts, `__fvrWait(s)` reports (and returns at once when a drag is needed), `__fvrDragAt(width)` gives the drag's points, `__fvrStop()` stops.

## Agent bridge

An agent's browser tool can't click the side panel, but it can run JavaScript in the Flow page. The extension listens there:

```js
window.postMessage({ fvr: "start", plan, opts }, "*");   // plan: parseStoryboard(markdown); opts: { from, to, regenerate, organize }
window.postMessage({ fvr: "stop" }, "*");
JSON.parse(document.getElementById("fvr-state").textContent)   // { status, current, step, done, skipped, errors, log }
document.documentElement.dataset.flowVideoRunner                // the installed version
```

`node .agents/skills/flow-videos/scripts/make-runner.mjs <storyboard> --extension` writes this bridge for the `flow-videos` skill. In this mode the extension makes the collection drags itself.

## Icon

`icons/icon.svg` is the source. To render the PNGs on macOS: `qlmanage -t -s 512 -o /tmp icons/icon.svg`, then `sips -z <n> <n> /tmp/icon.svg.png --out icons/icon<n>.png` for 16, 32, 48, and 128.

## How it works

Flow's prompt box is a ProseMirror editor: the prompt goes in as a synthetic paste (line breaks become `<br>`), images and Characters come from Flow's own asset picker (`flow-add-menu-popover-content`: the project dropdown, the side tabs, `button.asset-item`, **Add to prompt**). A clip rendering in the grid is a `flow-grid-tile-container` holding a `flow-video-tile` with a `flow-pending-tile`; when that is gone and an `img.thumbnail` is there, the clip is done. Renaming is the tile's right-click **Rename**. The end frame uses the player's **Skip to next clip** (to the last frame) and **Save frame**, then **Back**.

Done videos are found by name with the + picker's search (`projectAssets()`), which covers the main grid and every collection. The move marks the tile and the Library row `data-fvr-drag="src"`/`"dst"` and asks the background for the drag; in the injected runner (the `flow-videos` skill) it publishes `state.drag` instead and waits for the agent's drag.

If Flow changes its UI, update `promptBox()`, `openPlusPicker()`, `attachImage()`, `pickerView()`, `projectAssets()`, `waitForClip()`, `renameTile()`, `saveEndFrame()`, and `moveToCollection()` in `content.js`.
