// Flow Storyboard Downloader — service worker.
//
// The content script clicks Download > 1080p Upscaled (or 720p) in Flow and
// "arms" a name here first. Upscaling takes minutes and this worker may be asleep by
// the time Flow starts the file, so the armed name lives in storage.session.
// When the next video download appears, it is renamed to
// "<folder>/<Video N - Title>.mp4" and its progress is tracked by id.

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

const S = chrome.storage.session;
const ARM_TTL = 20 * 60 * 1000; // upscaling can take several minutes

// Windows-safe file and folder names.
function safe(name) {
  return name
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");
}

function looksLikeVideo(item) {
  return /^video\//i.test(item.mime || "") || /\.(mp4|webm|mov)$/i.test(item.filename || "") || /\.(mp4|webm|mov)(\?|$)/i.test(item.finalUrl || item.url || "");
}

// The armed name is kept in memory too, because suggest() must be called
// synchronously: in an MV3 service worker Chrome does not wait for a listener
// that returns true, so a suggest() made after an await is silently ignored and
// the file keeps Flow's own name in the Downloads root. The content script
// polls "job-status" every 2 s while it waits, which keeps this worker (and
// the in-memory copy) alive; storage.session restores it if the worker restarts.
let armedNow = null;
const restoreArm = S.get("armed").then(({ armed }) => { if (armed && !armedNow) armedNow = armed; });
let armQueue = restoreArm;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// With no subfolder, only a file directly in a folder named "Downloads" counts,
// so a same-named video in another film's subfolder is not taken for this one.
// (The extension cannot read Chrome's real download path; with a custom
// download location the root check never matches and the video is fetched.)
function findDownload(name, folder) {
  const parts = [folder, name].map(safe).filter(Boolean).map(escapeRegex);
  if (!safe(folder || "")) parts.unshift("Downloads");
  const path = parts.join("[\\\\/]");
  return chrome.downloads.search({
    filenameRegex: `[\\\\/]${path}( \\(\\d+\\))?\\.(mp4|webm|mov)$`,
    orderBy: ["-startTime"],
  });
}

// msg: {name, folder, key, skip}. With skip off, an existing file is replaced.
async function armDownload(msg) {
  const hits = await findDownload(msg.name, msg.folder);
  const complete = hits.find((item) => item.state === "complete" && item.exists);
  if (complete && msg.skip !== false) return { complete: complete.filename };
  const active = hits.find((item) => item.state === "in_progress");
  if (active) return { id: active.id };
  // A reservation for the same name with no download in progress is stale (a
  // failed upscale, a closed tab): this run takes it over and clicks again.
  if (armedNow && Date.now() - armedNow.at <= ARM_TTL && !(armedNow.name === msg.name && armedNow.folder === msg.folder)) {
    throw new Error("Another upscale is awaiting its download. Try again after it starts.");
  }
  armedNow = { ...msg, at: Date.now() };
  await S.set({ armed: armedNow });
  return { ok: true };
}

chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  const armed = armedNow;
  if (!armed || Date.now() - armed.at > ARM_TTL || !looksLikeVideo(item)) return;
  const ext = ((item.filename || "").match(/\.(mp4|webm|mov)$/i) || [".mp4"])[0].toLowerCase();
  const folder = armed.folder ? safe(armed.folder) + "/" : "";
  const filename = folder + safe(armed.name) + ext;
  suggest({ filename, conflictAction: armed.skip === false ? "overwrite" : "uniquify" });
  armedNow = null;
  // Clear the stored arm now, not behind the queue: if the worker restarts
  // before the queued write, restoreArm must not bring a used name back.
  S.set({ armed: null }).catch(console.error);
  const remember = async () => {
    const { jobs = {} } = await S.get("jobs");
    jobs[item.id] = { key: armed.key, filename };
    await S.set({ jobs });
  };
  armQueue = armQueue.then(remember).catch(console.error);
});

// Flow's grid → Library drag listens to trusted pointer events only, so press,
// move in small steps, and release with the DevTools protocol. Chrome shows a
// "started debugging this browser" bar while attached, which can push the page
// down, so the positions are measured in the page *after* attaching, from the
// elements the content script marked with data-fsd-drag="src" and "dst".
async function realDrag(tabId) {
  const target = { tabId };
  await chrome.debugger.attach(target, "1.3");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const mouse = (type, { x, y }, extra = {}) =>
    chrome.debugger.sendCommand(target, "Input.dispatchMouseEvent", { type, x, y, button: "left", pointerType: "mouse", ...extra });
  const measure = async () => {
    const { result } = await chrome.debugger.sendCommand(target, "Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const c = (el) => { if (!el) return null; el.scrollIntoView({ block: "center", inline: "nearest" });
          const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
        const dst = c(document.querySelector('[data-fsd-drag="dst"]'));
        const src = c(document.querySelector('[data-fsd-drag="src"]'));
        return { src, dst };
      })()`,
    });
    return result?.value || {};
  };
  try {
    await wait(900); // let the debugging bar settle the layout
    const { src: from, dst: to } = await measure();
    if (!from || !to) throw new Error("drag source or target not found on the page");
    await mouse("mouseMoved", from, { button: "none" });
    await wait(150);
    await mouse("mousePressed", from, { buttons: 1, clickCount: 1 });
    await wait(300);
    const steps = 30;
    for (let i = 1; i <= steps; i++) {
      const p = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
      await mouse("mouseMoved", p, { buttons: 1 });
      await wait(25);
    }
    // Hover over the target a moment, wiggling slightly, so the drop zone registers.
    for (const dx of [0, 3, -3, 0]) { await mouse("mouseMoved", { x: to.x + dx, y: to.y }, { buttons: 1 }); await wait(150); }
    await mouse("mouseReleased", to, { buttons: 0, clickCount: 1 });
    await wait(300);
  } finally {
    await chrome.debugger.detach(target).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    switch (msg?.type) {
      case "arm": {
        const result = armQueue.then(() => armDownload(msg));
        armQueue = result.catch(() => {});
        return result;
      }
      case "disarm": {
        // msg.key: clear only that run's reservation. No key (Stop): clear any.
        const run = async () => {
          if (!armedNow || (msg.key && armedNow.key !== msg.key)) return { ok: true };
          armedNow = null;
          await S.set({ armed: null });
          return { ok: true };
        };
        const result = armQueue.then(run);
        armQueue = result.catch(() => {});
        return result;
      }
      case "drag":
        // The content script marked the source and target with data-fsd-drag.
        await realDrag(sender.tab.id);
        return { ok: true };
      case "job-status": {
        // Find the download made for msg.key (the latest one if several).
        const jobs = (await S.get("jobs")).jobs || {};
        const [id, job] = msg.id ? [msg.id, {}] : Object.entries(jobs).filter(([, j]) => j.key === msg.key).pop() || [];
        const [item] = id ? await chrome.downloads.search({ id: Number(id) }) : [];
        const { armed } = await S.get("armed");
        return { job: item ? { filename: item.filename, ...job, id: item.id, state: item.state, path: item.filename, error: item.error } : null, armed: !!armed };
      }
      case "already-downloaded": {
        const hits = await findDownload(msg.name, msg.folder);
        return { complete: hits.find((item) => item.state === "complete" && item.exists)?.filename };
      }
      default:
        return undefined;
    }
  })().then(reply, (e) => reply({ error: String(e) }));
  return true;
});
