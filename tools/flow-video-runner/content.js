// Flow Video Runner: generate a storyboard's videos one after another with Google Flow's Agent.
//
// For each video, in the film's project, it does what a person would:
//   1. attach the images its Images: line names (a plate or "End frame V<N-1>"), from the + picker;
//   2. paste its Agent prompt, word for word, into the Agent's prompt box;
//   3. link every @Name in the Cast line as a Character chip (Flow's own @ picker);
//   4. send it, and wait for the Agent to start the clip and for Flow to finish it;
//   5. rename the clip "V<N> - <Title> - take <k>";
//   6. open it, move the playhead to the last frame, Save frame, and rename the frame "End frame V<N>",
//      which the next video attaches.
// A video whose clip (and end frame, when a later video needs it) already exists is skipped, so a run can
// be stopped and started again at any point.
//
// The same file is the extension's content script and, unchanged, the runner the flow-videos skill loads
// into the page (.agents/skills/flow-videos/scripts/make-runner.mjs). It keeps its state on window.__fvr*
// and in localStorage, and uses chrome.* only when it runs inside the extension.
(() => {
  if (window.__fvr && window.__fvr.version) return;
  const VERSION = "1.2.1";
  const EXT = (() => { try { return !!(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id); } catch { return false; } })();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
  const low = (s) => norm(s).toLowerCase();

  // ---------------------------------------------------------------- state and log

  const state = window.__fvrState = window.__fvrState || { status: "idle", current: null, step: null, done: [], skipped: [], errors: [], results: {} };
  const logs = window.__fvrLog = window.__fvrLog || [];
  let stopRequested = false;

  function send(msg) {
    if (!EXT) return;
    try { chrome.runtime.sendMessage(msg).catch(() => {}); } catch {}
  }
  function log(text, level = "info") {
    const line = (level === "info" ? "" : `[${level}] `) + text;
    logs.push(line);
    if (logs.length > 400) logs.splice(0, logs.length - 400);
    console.info("[Flow Video Runner]", line);
    send({ type: "fvr-log", text, level });
    if (EXT) mirror();
  }
  // The state also goes into the page as <script type="application/json" id="fvr-state">, so an agent's page
  // JavaScript can follow a run that the extension is doing in its own (isolated) world.
  function mirror() {
    try {
      let el = document.getElementById("fvr-state");
      if (!el) { el = document.createElement("script"); el.type = "application/json"; el.id = "fvr-state"; document.documentElement.appendChild(el); }
      el.textContent = JSON.stringify({ status: state.status, current: state.current, step: state.step, done: state.done, skipped: state.skipped, errors: state.errors, log: logs.slice(-8), at: Date.now() });
    } catch {}
  }
  function publish() { send({ type: "fvr-state", state }); if (EXT) mirror(); }

  // ---------------------------------------------------------------- DOM helpers

  async function waitFor(fn, timeout = 8000, step = 150) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (stopRequested) throw new Error("Stopped");
      let v; try { v = fn(); } catch { v = null; }
      if (v) return v;
      await sleep(step);
    }
    return null;
  }
  // Flow fades some buttons to opacity 0 until hovered, so test size and display only.
  function present(el) {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  const btn = (label) => [...document.querySelectorAll(`button[aria-label="${label}"]`)].find(present);
  function fire(el, type, extra = {}) {
    const r = el.getBoundingClientRect();
    const init = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, ...extra };
    const Ctor = type.startsWith("pointer") ? PointerEvent : MouseEvent;
    el.dispatchEvent(new Ctor(type, { pointerId: 1, pointerType: "mouse", isPrimary: true, ...init }));
  }
  function click(el) {
    for (const t of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"]) fire(el, t);
    fire(el, "pointerdown", { button: 0, buttons: 1 }); fire(el, "mousedown", { button: 0, buttons: 1 });
    fire(el, "pointerup", { button: 0 }); fire(el, "mouseup", { button: 0 }); fire(el, "click", { button: 0 });
  }
  function pressKey(el, key) {
    const o = { key, code: key, keyCode: key === "Enter" ? 13 : key === "Escape" ? 27 : 0, bubbles: true, cancelable: true };
    el.dispatchEvent(new KeyboardEvent("keydown", o));
    el.dispatchEvent(new KeyboardEvent("keyup", o));
  }
  function escape() {
    for (const m of document.querySelectorAll('.cdk-overlay-pane [role="menu"]')) pressKey(m, "Escape");
    pressKey(document.activeElement || document.body, "Escape");
    document.querySelector(".cdk-overlay-backdrop-showing")?.click();
  }
  function menuItem(word) {
    return [...document.querySelectorAll('.cdk-overlay-container [role="menuitem"], .cdk-overlay-container .mat-mdc-menu-item')]
      .filter(present).find((m) => low(m.textContent).includes(low(word))) || null;
  }

  // ---------------------------------------------------------------- page model

  const projectName = () => norm(document.querySelector('header input[aria-label="Editable text"], input[aria-label="Editable text"]')?.value);
  const projectPath = () => (location.pathname.match(/^\/project\/[^/]+/) || [""])[0];
  const onGrid = () => /^\/project\/[^/]+\/?$/.test(location.pathname);
  const onVideoPage = () => /\/edit\//.test(location.pathname) && !!btn("Save frame") && !!btn("Skip to next clip");

  const tiles = () => [...document.querySelectorAll("flow-grid-tile-container")].filter(present);
  const tileName = (t) => norm(t.getAttribute("aria-label") || t.querySelector(".footer-title")?.textContent);
  const isVideo = (t) => !!t.querySelector("flow-video-tile");
  const isImage = (t) => !!t.querySelector("flow-image-tile");
  const isPending = (t) => !!t.querySelector("flow-pending-tile");
  const videoTiles = () => tiles().filter(isVideo);
  const imageTile = (name) => tiles().find((t) => isImage(t) && tileName(t) === name) || null;
  const ours = /^(V|P)\d+ - .+ - take \d+$/;
  const takeName = (v, k) => `${v.kind === "pickup" ? "P" : "V"}${v.n} - ${v.title} - take ${k}`;
  // Clips the runner has not named yet: a clip being generated, or one it has not renamed.
  const freshVideos = () => videoTiles().filter((t) => !ours.test(tileName(t)));

  // Flow's grid is virtualised: scroll it from the top to the bottom so every tile is rendered once.
  function scroller() {
    const t = tiles()[0];
    for (let el = t?.parentElement; el; el = el.parentElement) if (el.scrollHeight > el.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
    return null;
  }
  async function findTile(test, timeout = 6000) {
    const s = scroller();
    if (s) { s.scrollTop = 0; await sleep(300); }
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const hit = tiles().find(test);
      if (hit) return hit;
      if (s && s.scrollTop + s.clientHeight < s.scrollHeight - 5) { s.scrollTop += s.clientHeight * 0.8; await sleep(250); }
      else await sleep(300);
    }
    return null;
  }

  // Back to the project's main grid with Flow's own navigation: a page load would end an injected runner.
  async function goToGrid() {
    if (onGrid() && tiles().length) return;
    const back = btn("Back button to go to previous page");
    if (back) { back.click(); await waitFor(() => onGrid() || /\/collection\//.test(location.pathname), 8000); }
    if (!onGrid()) {
      const all = [...document.querySelectorAll("button, a")].find((b) => /all media$/i.test(norm(b.textContent)) && present(b));
      if (all) { all.click(); await waitFor(() => onGrid(), 8000); }
    }
    if (!onGrid()) { history.back(); await waitFor(() => onGrid(), 6000); }
    if (!onGrid()) { location.assign(projectPath()); await waitFor(() => onGrid(), 15000); }
    await waitFor(() => tiles().length, 15000);
    await sleep(1200);
  }

  // ---------------------------------------------------------------- the Agent's prompt box

  // The Agent panel's prompt editor (the one beside "Add ingredients to the prompt box").
  function promptBox() {
    const add = btn("Add ingredients to the prompt box");
    const ed = [...document.querySelectorAll('.ProseMirror[contenteditable="true"]')].filter(present);
    if (!add || !ed.length) return null;
    for (let el = add.parentElement; el; el = el.parentElement) {
      const e = ed.find((x) => el.contains(x));
      if (e) return { box: el, editor: e, add };
    }
    return null;
  }
  const getEditor = () => promptBox()?.editor || null;
  const boxIngredients = () => {
    const pb = promptBox();
    return pb ? [...pb.box.querySelectorAll('img[alt="Ingredient image"]')].filter(present) : [];
  };
  const agentBusy = () => !!document.querySelector('button[aria-label="Stop"], button[aria-label="Stop generation"]') ||
    !!(promptBox() && [...promptBox().box.querySelectorAll("button mat-icon, button .google-symbols")].some((i) => norm(i.textContent) === "stop" && present(i)));
  const bubbles = () => [...document.querySelectorAll("flow-chat-bubble")];
  const lastAgentText = () => {
    const md = [...document.querySelectorAll("flow-markdown-content")].filter(present);
    return norm(md[md.length - 1]?.innerText).slice(0, 1200);
  };

  async function clearPromptBox() {
    const pb = promptBox();
    if (!pb) throw new Error("The Agent's prompt box is not open. Turn the Flow Agent on in this project.");
    // Remove attached ingredients (each chip has a remove button on hover).
    for (let i = 0; i < 12; i++) {
      const chip = boxIngredients()[0];
      if (!chip) break;
      const holder = chip.closest('[aria-label="Ingredient"], flow-image-ingredient-chip, flow-character-ingredient-chip') || chip.parentElement;
      fire(holder, "mouseover"); fire(holder, "mouseenter");
      await sleep(150);
      const x = [...(holder.parentElement || holder).querySelectorAll("button")].find((b) => /close|cancel|remove/i.test(b.textContent + " " + (b.getAttribute("aria-label") || "")));
      if (!x) break;
      x.click();
      await sleep(300);
    }
    const ed = getEditor();
    ed.focus();
    document.execCommand("selectAll");
    document.execCommand("delete");
    await sleep(200);
  }

  // ---------------------------------------------------------------- the + / @ asset picker

  const popover = () => document.querySelector("flow-add-menu-popover-content");
  const assetItems = (p) => [...p.querySelectorAll("button.asset-item")].map((b) => ({ button: b, title: norm(b.querySelector(".asset-title")?.textContent) }));
  const activeTitle = (p) => norm(p.querySelector("button.asset-item-active .asset-title")?.textContent);
  function setInput(input, value) {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function closePicker() {
    const p = popover();
    if (!p) return;
    (p.querySelector("input") || p).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
    if (popover()) document.querySelector(".cdk-overlay-backdrop-showing")?.click();
  }
  // Switch the picker's project dropdown and side tab. project: a project name; tab: "All", "Characters", ...
  async function pickerView(p, project, tab) {
    const listKey = () => assetItems(p).map((it) => it.title).join("|");
    const settle = async (before) => { await waitFor(() => listKey() !== before, 3000); await waitFor(() => assetItems(p).length, 8000); await sleep(200); };
    const select = await waitFor(() => p.querySelector('mat-select[aria-label="Select project"]'), 6000);
    if (!select) throw new Error("The picker's project dropdown did not appear.");
    if (project && low(select.textContent) !== low(project)) {
      select.querySelector(".mat-mdc-select-trigger")?.click();
      const opt = await waitFor(() => [...document.querySelectorAll("mat-option")].find((o) => low(o.textContent) === low(project)));
      if (!opt) throw new Error(`"${project}" is not in the picker's project list.`);
      const before = listKey(); opt.click(); await settle(before);
    } else await waitFor(() => assetItems(p).length, 8000);
    const t = [...p.querySelectorAll('mat-list-item[role="tab"]')].find((x) => low(x.textContent).endsWith(low(tab)));
    if (t && t.getAttribute("aria-selected") !== "true") { const before = listKey(); t.click(); await settle(before); }
  }
  // Find an item by exact title, searching when the list does not show it.
  async function pickerItem(p, title, firstWords) {
    const search = p.querySelector("input.search-input, input[placeholder='Search assets']");
    if (search && search.value) { setInput(search, ""); await sleep(400); }
    let item = await waitFor(() => assetItems(p).find((it) => it.title === title), 1200);
    if (!item && search) {
      setInput(search, firstWords || title);
      item = await waitFor(() => assetItems(p).find((it) => it.title === title), 4000);
    }
    return item || null;
  }
  async function activate(p, title) {
    for (let i = 0; i < 4; i++) {
      const it = assetItems(p).find((x) => x.title === title);
      if (!it) return false;
      if (activeTitle(p) !== title) it.button.click();
      if (await waitFor(() => activeTitle(p) === title, 1000)) { await sleep(250); if (activeTitle(p) === title) return true; }
    }
    return false;
  }
  const addToPromptBtn = (p) => {
    const b = p.querySelector("button.detail-add-to-prompt-btn") || [...p.querySelectorAll("button")].find((x) => /add to prompt/i.test(x.textContent));
    return b && !b.disabled ? b : null;
  };

  // Open the prompt box's + picker; a click that lands while an overlay is still closing is ignored, so retry.
  async function openPlusPicker() {
    for (let i = 0; i < 3; i++) {
      if (popover()) { closePicker(); await waitFor(() => !popover(), 2000); }
      escape();
      await sleep(400);
      const pb = promptBox();
      if (!pb) throw new Error("The Agent's prompt box is not showing.");
      pb.add.click();
      const p = await waitFor(popover, 4000);
      if (p) return p;
    }
    throw new Error("The + picker did not open.");
  }

  // Attach one image from the film's project to the Agent's prompt box.
  async function attachImage(name, project) {
    const before = boxIngredients().length;
    const p = await openPlusPicker();
    try {
      await pickerView(p, project, "All");
      const item = await pickerItem(p, name, name);
      if (!item) throw new Error(`"${name}" is not in this project. ${/^End frame/.test(name) ? "Save that video's end frame first." : "Upload it first."}`);
      if (!(await activate(p, name))) throw new Error(`Could not select "${name}" in the picker.`);
      const add = await waitFor(() => addToPromptBtn(p), 4000);
      if (!add) throw new Error(`"Add to prompt" was not available for "${name}".`);
      add.click();
    } catch (e) { closePicker(); throw e; }
    await waitFor(() => !popover(), 4000);
    if (!(await waitFor(() => boxIngredients().length > before, 6000))) throw new Error(`"${name}" was not attached to the prompt box.`);
    log(`  Attached ${name}.`);
  }

  // ---------------------------------------------------------------- @ Character links (the Flow Character Linker's method)

  const AT_RE = /(^|[\s(\[{"'“‘])@(?=\p{L})/gu;
  function textNodes(editor) {
    const out = [];
    const w = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(".mention-chip") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n);
    return out;
  }
  function offsetOf(editor, node, index) { let t = 0; for (const n of textNodes(editor)) { if (n === node) return t + index; t += n.data.length; } return -1; }
  function positionAt(editor, offset) { let t = 0; for (const n of textNodes(editor)) { if (offset <= t + n.data.length) return { node: n, index: offset - t }; t += n.data.length; } return null; }
  function findAts(editor) {
    const out = [];
    for (const n of textNodes(editor)) { AT_RE.lastIndex = 0; let m; while ((m = AT_RE.exec(n.data))) out.push({ node: n, index: m.index + m[1].length }); }
    return out;
  }
  async function selectText(node, start, end) {
    const r = document.createRange(); r.setStart(node, start); r.setEnd(node, end);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    document.dispatchEvent(new Event("selectionchange"));
    await sleep(60);
  }
  const chipCount = (title) => [...(getEditor()?.querySelectorAll(".mention-chip") || [])].filter((c) => norm(c.textContent) === title).length;
  function matchTitle(items, after) {
    const l = after.toLowerCase();
    return items.filter((it) => it.title && l.startsWith(it.title.toLowerCase()))
      .filter((it) => !/[\p{L}\p{N}_]/u.test(after.charAt(it.title.length)))
      .sort((a, b) => b.title.length - a.title.length)[0];
  }
  async function restoreAt(offset) {
    const ed = getEditor(); const pos = ed && positionAt(ed, offset);
    if (!pos || pos.node.data.charAt(pos.index) === "@") return;
    await selectText(pos.node, pos.index, pos.index);
    const dt = new DataTransfer(); dt.setData("text/plain", "@");
    ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    await sleep(120);
  }
  async function removeLeftover(title) {
    const esc = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^([ \\u00a0]*)${esc}(?![\\p{L}\\p{N}_])`, "iu");
    const leftover = () => {
      for (const chip of getEditor()?.querySelectorAll(".mention-chip") || []) {
        const n = chip.nextSibling;
        if (norm(chip.textContent) === title && n && n.nodeType === Node.TEXT_NODE && re.test(n.data)) return n;
      }
      return null;
    };
    for (let a = 0; a < 4; a++) {
      const t = await waitFor(leftover, a ? 600 : 1500);
      if (!t) return;
      const lead = t.data.match(re)[1].length, nameEnd = lead + title.length, next = t.data.charAt(nameEnd);
      let start = lead ? 1 : 0, end = nameEnd;
      if (lead && /[  ]/.test(next)) end += 1;
      else if (lead && (next === "" || /[.,;:!?)\]}"'”’…]/.test(next))) start = 0;
      getEditor()?.focus();
      await selectText(t, start, end);
      document.execCommand("delete");
      if (await waitFor(() => !leftover(), 600)) return;
    }
    throw new Error(`Could not remove the typed name after ${title}.`);
  }
  async function linkOne(at) {
    const editor = getEditor();
    const after = at.node.data.slice(at.index + 1);
    const firstWord = after.match(/^[\p{L}\p{N}_'’-]+/u)?.[0] || "";
    const offset = offsetOf(editor, at.node, at.index);
    editor.focus();
    await selectText(at.node, at.index, at.index + 1);
    document.execCommand("insertText", false, "@");
    const p = await waitFor(popover, 5000);
    if (!p) throw new Error("Flow's @ picker did not open.");
    await pickerView(p, "Characters", "Characters");
    const search = p.querySelector("input.search-input, input[placeholder='Search assets']");
    if (search && search.value) setInput(search, "");
    let item = await waitFor(() => matchTitle(assetItems(p), after), 1200);
    if (!item && search && firstWord) { setInput(search, firstWord); item = await waitFor(() => matchTitle(assetItems(p), after), 3000); }
    if (!item || !(await activate(p, item.title))) {
      if (search && search.value) setInput(search, "");
      closePicker(); await waitFor(() => !popover(), 1500); await restoreAt(offset);
      return null;
    }
    const before = chipCount(item.title);
    const add = await waitFor(() => addToPromptBtn(p), 4000);
    if (!add) throw new Error(`"Add to prompt" not found for ${item.title}.`);
    add.click();
    if (!(await waitFor(() => !popover(), 4000))) throw new Error("The @ picker did not close.");
    if (!(await waitFor(() => chipCount(item.title) > before, 6000))) throw new Error(`Flow did not insert a chip for ${item.title}.`);
    await removeLeftover(item.title);
    return item.title;
  }
  async function linkCharacters() {
    const linked = [], missed = [];
    let skip = 0;
    for (let g = 0; g < 40; g++) {
      const ed = getEditor();
      const ats = ed ? findAts(ed) : [];
      if (skip >= ats.length) break;
      const at = ats[skip];
      const word = at.node.data.slice(at.index, at.index + 30).split(/[\s,.;:!?]/)[0];
      const t = await linkOne(at);
      if (t) linked.push(t); else { missed.push(word); skip++; }
      await sleep(150);
    }
    return { linked, missed };
  }

  // ---------------------------------------------------------------- one video

  async function pastePrompt(text) {
    const ed = getEditor();
    ed.focus();
    const dt = new DataTransfer(); dt.setData("text/plain", text);
    ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    await sleep(800);
    const got = getEditor().textContent.replace(/\s+/g, "");
    const want = text.replace(/\s+/g, "");
    if (Math.abs(got.length - want.length) > 5) throw new Error(`The prompt did not paste whole (${got.length} of ${want.length} characters).`);
  }

  async function sendAgentPrompt() {
    const go = await waitFor(() => {
      const editor = getEditor();
      for (let el = editor?.parentElement; el; el = el.parentElement) {
        const button = [...el.querySelectorAll('button[aria-label="Start generation"]')]
          .find((candidate) => present(candidate) && !candidate.disabled);
        if (button) return button;
      }
      return null;
    }, 5000);
    if (!go) throw new Error("The Agent's send button stayed disabled.");

    const before = bubbles().length;
    const accepted = () => bubbles().length > before || (getEditor() && !norm(getEditor().textContent));
    // Flow can take a while to clear the composer under load; giving up early
    // would make a resume send the same video again while it is rendering.
    const ACCEPT_MS = 30000;
    if (EXT) {
      go.setAttribute("data-fvr-submit", "");
      try {
        const result = await chrome.runtime.sendMessage({ type: "fvr-submit" });
        if (result?.attachFailed) {
          log(`Chrome's debugger is unavailable (${result.error}); used a plain click on Send.`, "warn");
          go.click();
        } else if (result?.error) {
          throw new Error(`Chrome could not click the Agent's send button: ${result.error}`);
        }
        if (await waitFor(accepted, ACCEPT_MS)) return;
      } finally {
        go.removeAttribute("data-fvr-submit");
      }
    } else {
      go.click();
      if (await waitFor(accepted, ACCEPT_MS)) return;
    }
    throw new Error("Flow left the prompt in the composer after Send. The clip may already be rendering: check the Agent panel and the media grid before you resume, or the video may be sent twice.");
  }

  async function submitPrompt(v, film) {
    await goToGrid();
    escape();
    await clearPromptBox();
    for (const name of v.images) await attachImage(name, film);
    await pastePrompt(v.prompt);
    const { linked, missed } = await linkCharacters();
    log(`  Linked ${linked.join(", ") || "no Characters"}.`);
    const wantCast = v.cast || [];
    const notLinked = wantCast.filter((c) => !linked.includes(c));
    if (notLinked.length) throw new Error(`No saved Character for ${notLinked.map((c) => "@" + c).join(", ")}. Build it with /flow-characters first.`);
    if (missed.length) log(`  Left as text: ${missed.join(", ")}.`, "warn");
    if (boxIngredients().length < v.images.length) throw new Error("An attached image dropped out of the prompt box.");
    await sendAgentPrompt();
    log(`  Sent to the Agent.`);
  }

  // Wait for the Agent to start a clip and for Flow to finish it. Returns the finished clip's tile.
  async function waitForClip(v, opts) {
    const started = Date.now();
    let nudged = false, seenPending = false, quietSince = null;
    const startMs = (opts.startMinutes || 4) * 60000, renderMs = (opts.renderMinutes || 12) * 60000;
    for (;;) {
      if (stopRequested) throw new Error("Stopped");
      await goToGrid();
      const fresh = freshVideos();
      const pending = fresh.filter(isPending);
      const done = fresh.filter((t) => !isPending(t) && t.querySelector("img.thumbnail"));
      if (pending.length) seenPending = true;
      if (!pending.length && done.length) return done[0];
      // A clip that failed shows as a tile without a thumbnail once nothing is pending.
      const failed = fresh.find((t) => !isPending(t) && !t.querySelector("img.thumbnail") && /fail|error|couldn|unable|violat|polic/i.test(t.innerText));
      if (failed) throw new Error(`Flow could not generate the clip: ${norm(failed.innerText).slice(0, 200)}`);
      if (!seenPending) {
        // The Agent answered without starting a clip: it asked something, or refused.
        if (!agentBusy()) quietSince = quietSince || Date.now(); else quietSince = null;
        if (quietSince && Date.now() - quietSince > 25000) {
          const said = lastAgentText();
          if (!nudged && /\?|confirm|would you like|shall i|should i|ready to/i.test(said)) {
            nudged = true; quietSince = null;
            log(`  The Agent asked: "${said.slice(0, 200)}". Answering yes.`, "warn");
            await clearPromptBox();
            await pastePrompt(`Yes. Generate Video ${v.n} - ${v.title} now, exactly as written, with the images and Characters already given.`);
            await sendAgentPrompt();
            continue;
          }
          throw new Error(`The Agent did not start a clip. It said: "${said.slice(0, 400)}"`);
        }
        if (Date.now() - started > startMs) throw new Error(`No clip started within ${opts.startMinutes || 4} minutes. The Agent said: "${lastAgentText().slice(0, 300)}"`);
      } else if (Date.now() - started > renderMs) throw new Error(`The clip did not finish within ${opts.renderMinutes || 12} minutes.`);
      await sleep(3000);
    }
  }

  async function renameTile(tile, name) {
    const r = tile.getBoundingClientRect();
    tile.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 2 }));
    const item = await waitFor(() => menuItem("rename"), 3000);
    if (!item) { escape(); throw new Error(`No Rename item for "${tileName(tile)}".`); }
    item.click();
    const input = await waitFor(() => { const a = document.activeElement; return a && a.tagName === "INPUT" && a.getAttribute("aria-label") === "Editable text" && !a.closest("header") ? a : null; }, 3000);
    if (!input) throw new Error(`The name field for "${tileName(tile)}" did not open.`);
    input.select();
    document.execCommand("insertText", false, name);
    if (input.value !== name) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, name); input.dispatchEvent(new Event("input", { bubbles: true })); }
    await sleep(200);
    pressKey(input, "Enter");
    await sleep(300);
    input.blur?.();
    if (!(await waitFor(() => tiles().find((t) => tileName(t) === name), 5000))) throw new Error(`Could not rename to "${name}".`);
  }

  // Names in the film's project, wherever they are (main grid or a collection), from the + picker's search.
  async function projectAssets(query, project) {
    const p = await openPlusPicker();
    try {
      await pickerView(p, project, "All");
      const search = p.querySelector("input.search-input, input[placeholder='Search assets']");
      if (!search) return assetItems(p).map((it) => it.title);
      setInput(search, query);
      await sleep(600);
      await waitFor(() => assetItems(p).every((it) => low(it.title).includes(low(query))) || !assetItems(p).length, 4000);
      await sleep(500);
      return assetItems(p).map((it) => it.title).filter((t) => low(t).includes(low(query)));
    } finally {
      const search = p.querySelector("input.search-input, input[placeholder='Search assets']");
      if (search && search.value) setInput(search, "");
      closePicker();
      await waitFor(() => !popover(), 2000);
    }
  }

  const collectionRow = (name) => [...document.querySelectorAll("button.nested-list-item-button")].find((b) => low(b.textContent) === low(name)) || null;
  // The Library list of collections shows only while the sidebar is expanded and the Library is unfolded.
  async function ensureLibrary() {
    if (document.querySelector("button.nested-list-item-button")) return;
    const expand = [...document.querySelectorAll("button")].find((b) => /left_panel_open/.test(b.textContent) && present(b));
    if (expand) { expand.click(); await sleep(800); }
    if (!document.querySelector("button.nested-list-item-button")) { btn("Toggle library")?.click(); await sleep(800); }
  }

  // Move a tile of the main grid into a collection: Flow takes only a real mouse drag onto the collection's
  // Library row. The extension drags with chrome.debugger (background.js); the injected runner asks the agent
  // driving the browser to drag (state.drag, and __fvrDragAt(width) for the coordinates in its screenshots).
  async function moveToCollection(itemName, to) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      await goToGrid();
      await ensureLibrary();
      const tile = await findTile((t) => tileName(t) === itemName, 5000);
      if (!tile) { if (attempt > 1) { log(`  Moved "${itemName}" → "${to}".`); return true; } throw new Error(`"${itemName}" is not in the main grid.`); }
      const row = collectionRow(to);
      if (!row) throw new Error(`There is no "${to}" collection in the Library list.`);
      escape();
      document.activeElement?.blur?.();
      row.scrollIntoView({ block: "nearest" });
      tile.scrollIntoView({ block: "nearest" });
      await sleep(500);
      for (const el of document.querySelectorAll("[data-fvr-drag]")) el.removeAttribute("data-fvr-drag");
      const src = tile.querySelector("img") || tile, dst = row.querySelector(".item-label") || row;
      src.setAttribute("data-fvr-drag", "src");
      dst.setAttribute("data-fvr-drag", "dst");
      if (EXT) {
        const res = await chrome.runtime.sendMessage({ type: "fvr-drag" }).catch((e) => ({ error: e.message }));
        if (res?.error) log(`  Drag try ${attempt}: ${res.error}`, "warn");
      } else {
        const c = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
        state.drag = { item: itemName, to, from: c(src), onto: c(dst), viewportWidth: innerWidth };
        log(`  Drag needed: "${itemName}" onto "${to}" (__fvrDragAt(<screenshot width>) gives the points).`, "drag");
        publish();
      }
      const moved = await waitFor(() => !tiles().some((t) => tileName(t) === itemName), EXT ? 8000 : 120000, 400);
      state.drag = null;
      if (moved) { log(`  Moved "${itemName}" → "${to}".`); return true; }
      log(`  "${itemName}" did not move yet (try ${attempt} of 3).`, "warn");
      await sleep(1000);
    }
    throw new Error(`"${itemName}" did not move to "${to}" after 3 tries. Drag it there yourself.`);
  }

  // The video's clip goes into its own collection; an end frame goes into the collection of the video that
  // opens on it (the Flow Storyboard Downloader's convention), else into its own video's.
  async function organize(v, plan, clip) {
    const own = v.name;
    if (!collectionRow(own)) { await ensureLibrary(); if (!collectionRow(own)) { log(`  No "${own}" collection; the clip stays in the main grid.`, "warn"); return; } }
    if (clip && (await findTile((t) => isVideo(t) && tileName(t) === clip, 2500))) await moveToCollection(clip, own);
    if (v.endFrame && (await findTile((t) => isImage(t) && tileName(t) === v.endFrame, 2500))) {
      const next = plan.videos.find((o) => o.images.includes(v.endFrame));
      const to = next && collectionRow(next.name) ? next.name : own;
      await moveToCollection(v.endFrame, to);
    }
  }

  const playTimes = () => {
    const m = norm(btn("Skip to next clip")?.parentElement?.textContent).match(/Current time:\s*([\d:.]+).*Total duration:\s*([\d:.]+)/i);
    return m ? { cur: m[1], total: m[2] } : null;
  };

  // Open the clip, move to its last frame, save it, go back, and name the frame.
  async function saveEndFrame(clipName, frameName) {
    await goToGrid();
    const tile = await findTile((t) => isVideo(t) && tileName(t) === clipName);
    if (!tile) throw new Error(`"${clipName}" is not in the main grid (it was moved to a collection). Open it there, Save frame on its last frame, and rename the frame "${frameName}".`);
    tile.scrollIntoView({ block: "center" });
    await sleep(300);
    click(tile.querySelector("img.thumbnail") || tile);
    if (!(await waitFor(onVideoPage, 15000))) throw new Error(`"${clipName}" did not open.`);
    // The player loads its duration a moment after the page; skip to the end until it holds.
    let atEnd = null;
    for (let i = 0; i < 6 && !atEnd; i++) {
      btn("Skip to next clip")?.click();
      atEnd = await waitFor(() => { const p = playTimes(); return p && p.cur === p.total && p.cur !== "00:00:00"; }, 2500);
    }
    if (!atEnd) throw new Error(`Could not move to the last frame (${JSON.stringify(playTimes())}).`);
    await sleep(1500);
    const save = btn("Save frame");
    fire(save, "mouseover"); fire(save, "mouseenter");
    await sleep(300);
    save.click();
    const ok = await waitFor(() => [...document.querySelectorAll("button, a")].find((b) => norm(b.textContent) === "View image" && present(b)), 30000);
    if (!ok) throw new Error('Flow did not confirm "Frame saved".');
    await goToGrid();
    const saved = await findTile((t) => isImage(t) && /^saved frame from /i.test(tileName(t)), 10000);
    if (!saved) throw new Error("The saved frame is not in the grid.");
    await renameTile(saved, frameName);
  }

  async function runVideo(v, opts) {
    const film = opts.film, plan = opts.plan, organizeOn = opts.organize !== false;
    const prefix = `${v.kind === "pickup" ? "P" : "V"}${v.n} - ${v.title} - take `;
    // Already done? A named take (and its end frame when one is needed), in the grid or a collection, means skip.
    await goToGrid();
    const takes = (await projectAssets(prefix, film)).filter((t) => t.startsWith(prefix)).sort();
    const frameDone = !v.endFrame || (await projectAssets(v.endFrame, film)).includes(v.endFrame);
    const regen = opts.regenerate?.includes(v.n);
    if (takes.length && frameDone && !regen) {
      log(`${v.name}: already has ${takes[takes.length - 1]}${v.endFrame ? ` and ${v.endFrame}` : ""}; skipped.`);
      if (organizeOn) await organize(v, plan, takes[takes.length - 1]);
      state.skipped.push(v.n);
      return { skipped: true, clip: takes[takes.length - 1] };
    }

    let clip = takes.length && !regen ? takes[takes.length - 1] : null;
    if (!clip) {
      // A clip still rendering from an earlier, interrupted run: wait for it rather than send again.
      const inFlight = freshVideos().length;
      if (!inFlight) {
        state.step = "submit"; publish();
        log(`${v.name}: preparing the prompt (${v.images.join(", ") || "no images"}).`);
        await submitPrompt(v, film);
      } else log(`${v.name}: a clip is already being generated; waiting for it.`);
      state.step = "generate"; publish();
      const tile = await waitForClip(v, opts);
      clip = takeName(v, takes.length + 1);
      state.step = "rename"; publish();
      await renameTile(tile, clip);
      log(`  Finished: "${clip}".`);
    }
    if (v.endFrame && !(await findTile((t) => isImage(t) && tileName(t) === v.endFrame, 2000))) {
      state.step = "end frame"; publish();
      await saveEndFrame(clip, v.endFrame);
      log(`  Saved "${v.endFrame}".`);
    }
    if (organizeOn) { state.step = "organize"; publish(); await organize(v, plan, clip); }
    return { clip, endFrame: v.endFrame || null };
  }

  // ---------------------------------------------------------------- the run

  async function run(plan, opts = {}) {
    if (state.status === "running") return state;
    stopRequested = false;
    Object.assign(state, { status: "running", current: null, step: null, errors: [], film: plan.film });
    publish();
    const from = opts.from || 1, to = opts.to || Infinity;
    try {
      await waitFor(() => projectName(), 15000);
      if (low(projectName()) !== low(plan.film)) throw new Error(`This tab is in "${projectName()}", not "${plan.film}". Open the film's project.`);
      if (!promptBox()) throw new Error("The Agent's prompt box is not showing. Turn the Flow Agent on in this project.");
      for (const v of plan.videos.filter((x) => x.kind === "video" && x.n >= from && x.n <= to)) {
        if (state.done.includes(v.n) && !opts.regenerate?.includes(v.n)) continue;
        state.current = v.name; state.step = null; publish();
        state.results[v.n] = await runVideo(v, { ...opts, film: plan.film, plan });
        if (!state.done.includes(v.n)) state.done.push(v.n);
        try { localStorage.setItem("fvrDone:" + plan.film, JSON.stringify(state.done)); } catch {}
        publish();
      }
      state.status = "done"; state.current = null; state.step = null;
      log("All videos are done.");
    } catch (e) {
      state.errors.push(`${state.current || "setup"}${state.step ? ` (${state.step})` : ""}: ${e.message}`);
      state.status = e.message === "Stopped" ? "stopped" : `stopped at ${state.current || "setup"}`;
      log(e.message, "error");
      try { closePicker(); escape(); } catch {}
    }
    publish();
    return state;
  }

  function stop() { stopRequested = true; log("Stopping after the current step…", "warn"); }

  window.__fvr = { version: VERSION, run, stop, runVideo, submitPrompt, waitForClip, saveEndFrame, attachImage, linkCharacters, clearPromptBox, renameTile, moveToCollection, organize, projectAssets, projectName, freshVideos, tileName, lastAgentText };
  // The pending drag's points in a screenshot of the given width (for the agent driving the browser).
  window.__fvrDragAt = (width) => {
    const d = state.drag;
    if (!d) return null;
    const k = width / d.viewportWidth, r = (p) => [Math.round(p.x * k), Math.round(p.y * k)];
    return { item: d.item, to: d.to, from: r(d.from), onto: r(d.onto) };
  };
  window.__fvrRun = (opts) => { run(window.__fvrPlan, opts || window.__fvrOpts || {}); return "started"; };
  window.__fvrStop = stop;
  window.__fvrWait = async (s = 35) => {
    const t = Date.now();
    // Return when the time is up, the run ends, or a drag is waiting for the agent.
    while (state.status === "running" && Date.now() - t < s * 1000 && !state.drag) await sleep(500);
    return { status: state.status, current: state.current, step: state.step, drag: state.drag ? window.__fvrDragAt(1568) : null, done: state.done, skipped: state.skipped, errors: state.errors, log: logs.slice(-8) };
  };

  if (EXT) {
    document.documentElement.dataset.flowVideoRunner = VERSION;
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type === "fvr-start") { window.__fvrPlan = msg.plan; run(msg.plan, msg.opts || {}); reply({ ok: true }); }
      else if (msg?.type === "fvr-stop") { stop(); reply({ ok: true }); }
      else if (msg?.type === "fvr-status") reply({ state, log: logs.slice(-60), project: projectName(), version: VERSION });
      return false;
    });
    // The agent bridge: page JavaScript (an agent's browser tool) starts and stops the extension's run with
    // window.postMessage({ fvr: "start", plan, opts }) / ({ fvr: "stop" }) and reads #fvr-state. The extension
    // then makes the collection drags itself. make-runner.mjs --extension writes the agent's side.
    window.addEventListener("message", (e) => {
      if (e.source !== window || !e.data || typeof e.data.fvr !== "string") return;
      if (e.data.fvr === "start" && e.data.plan?.videos) { window.__fvrPlan = e.data.plan; run(e.data.plan, e.data.opts || {}); }
      else if (e.data.fvr === "stop") stop();
    });
    mirror();
  }
})();
"flow-video-runner ready";
