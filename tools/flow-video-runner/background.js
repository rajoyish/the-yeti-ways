// Flow Video Runner: open the side panel from the toolbar icon, remember the run's state for a panel opened
// mid-run, and provide native Chrome input for prompt submission and collection drags.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

// Flow's grid → Library drag listens to trusted pointer events only, so press, move in small steps, and
// release with the DevTools protocol (the Flow Storyboard Downloader's method). Chrome shows a "started
// debugging this browser" bar while attached, which can push the page down, so the points are measured
// after attaching, from the elements the content script marked data-fvr-drag="src" and "dst".
async function realDrag(tabId) {
  const target = { tabId };
  await chrome.debugger.attach(target, "1.3");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const mouse = (type, { x, y }, extra = {}) =>
    chrome.debugger.sendCommand(target, "Input.dispatchMouseEvent", { type, x, y, button: "left", pointerType: "mouse", ...extra });
  try {
    await wait(900);
    const { result } = await chrome.debugger.sendCommand(target, "Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const c = (el) => { if (!el) return null; el.scrollIntoView({ block: "nearest", inline: "nearest" });
          const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
        return { dst: c(document.querySelector('[data-fvr-drag="dst"]')), src: c(document.querySelector('[data-fvr-drag="src"]')) };
      })()`,
    });
    const { src: from, dst: to } = result?.value || {};
    if (!from || !to) throw new Error("drag source or target not found on the page");
    await mouse("mouseMoved", from, { button: "none" });
    await wait(150);
    await mouse("mousePressed", from, { buttons: 1, clickCount: 1 });
    await wait(300);
    for (let i = 1; i <= 30; i++) {
      await mouse("mouseMoved", { x: from.x + ((to.x - from.x) * i) / 30, y: from.y + ((to.y - from.y) * i) / 30 }, { buttons: 1 });
      await wait(25);
    }
    for (const dx of [0, 3, -3, 0]) { await mouse("mouseMoved", { x: to.x + dx, y: to.y }, { buttons: 1 }); await wait(150); }
    await mouse("mouseReleased", to, { buttons: 0, clickCount: 1 });
    await wait(300);
  } finally {
    await chrome.debugger.detach(target).catch(() => {});
  }
}

async function clickSubmit(tabId) {
  const target = { tabId };
  try {
    await chrome.debugger.attach(target, "1.3");
  } catch (e) {
    // Tell the content script it may fall back to a plain click.
    const err = new Error(e.message);
    err.attachFailed = true;
    throw err;
  }
  try {
    // Chrome's "started debugging this browser" bar can push the page down
    // after attaching, so let the layout settle before measuring the button.
    await new Promise((r) => setTimeout(r, 900));
    const { result } = await chrome.debugger.sendCommand(target, "Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const button = document.querySelector('button[data-fvr-submit][aria-label="Start generation"]');
        if (!button || button.disabled) return null;
        button.scrollIntoView({ block: "nearest" });
        const bounds = button.getBoundingClientRect();
        const x = bounds.left + bounds.width / 2;
        const y = bounds.top + bounds.height / 2;
        return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
      })()`,
    });
    if (!result?.value) throw new Error("The Agent's send button is no longer visible.");
    const mouse = { ...result.value, button: "left", clickCount: 1 };
    await chrome.debugger.sendCommand(target, "Input.dispatchMouseEvent", { ...mouse, type: "mousePressed", buttons: 1 });
    await chrome.debugger.sendCommand(target, "Input.dispatchMouseEvent", { ...mouse, type: "mouseReleased", buttons: 0 });
  } finally {
    await chrome.debugger.detach(target).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === "fvr-state" && sender.tab) { chrome.storage.session.set({ lastState: msg.state, tabId: sender.tab.id }).catch(() => {}); return false; }
  if (msg?.type === "fvr-drag" && sender.tab) {
    realDrag(sender.tab.id).then(() => reply({ ok: true }), (e) => reply({ error: e.message }));
    return true;
  }
  if (msg?.type === "fvr-submit" && sender.tab) {
    clickSubmit(sender.tab.id).then(() => reply({ ok: true }), (e) => reply({ error: e.message, attachFailed: !!e.attachFailed }));
    return true;
  }
  return false;
});
