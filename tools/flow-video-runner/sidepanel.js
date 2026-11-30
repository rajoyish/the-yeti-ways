// Flow Video Runner side panel: read a storyboard, start and stop the run in the Flow tab, show its log.
const $ = (id) => document.getElementById(id);
let plan = null;

function addLog(text, level = "info") {
  const line = document.createElement("div");
  line.textContent = text;
  if (level !== "info") line.className = level;
  $("log").appendChild(line);
  $("log").scrollTop = $("log").scrollHeight;
}

function render(state) {
  $("videos").innerHTML = "";
  if (!plan) return;
  $("film").textContent = `${plan.film} · ${plan.aspect || "?"} · ${plan.videos.filter((v) => v.kind === "video").length} videos`;
  for (const v of plan.videos.filter((x) => x.kind === "video")) {
    const li = document.createElement("li");
    li.value = v.n;
    li.textContent = v.name;
    const small = document.createElement("small");
    small.textContent = `attach ${v.images.join(" + ") || "nothing"} · link ${v.cast.map((c) => "@" + c).join(", ")}${v.endFrame ? ` · save ${v.endFrame}` : ""}`;
    li.appendChild(small);
    if (state?.done?.includes(v.n)) li.className = "done";
    if (state?.current === v.name) li.className = "current";
    $("videos").appendChild(li);
  }
  $("start").disabled = !plan || state?.status === "running";
  $("stop").hidden = state?.status !== "running";
  if (state) $("status").textContent = `${state.status}${state.current ? ` · ${state.current}` : ""}${state.step ? ` · ${state.step}` : ""}${state.errors?.length ? ` · ${state.errors[state.errors.length - 1]}` : ""}`;
}

async function flowTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/(flow\.google\.com|labs\.google)\//.test(tab.url || "")) throw new Error("Make the Flow tab with the film's project the active tab.");
  return tab;
}

async function load(file) {
  const text = await file.text();
  plan = parseStoryboard(text);
  if (!plan.videos.length) { $("film").textContent = "No '## Video N - <Title>' sections with an 'Agent prompt:' block in this file."; plan = null; }
  chrome.storage.local.set({ plan }).catch(() => {});
  render(null);
}

$("drop").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", (e) => e.target.files[0] && load(e.target.files[0]));
$("drop").addEventListener("dragover", (e) => { e.preventDefault(); $("drop").classList.add("over"); });
$("drop").addEventListener("dragleave", () => $("drop").classList.remove("over"));
$("drop").addEventListener("drop", (e) => { e.preventDefault(); $("drop").classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) load(f); });

$("start").addEventListener("click", async () => {
  try {
    const tab = await flowTab();
    const from = Number($("from").value) || 1;
    const to = Number($("to").value) || undefined;
    const regenerate = $("regen").checked ? plan.videos.filter((v) => v.n >= from && (!to || v.n <= to)).map((v) => v.n) : [];
    $("log").innerHTML = "";
    await chrome.tabs.sendMessage(tab.id, { type: "fvr-start", plan, opts: { from, to, regenerate } });
    addLog(`Started ${plan.film} from Video ${from}${to ? ` to ${to}` : ""}.`);
  } catch (e) { addLog(e.message.includes("Receiving end") ? "Reload the Flow tab (the extension was installed or updated after it opened)." : e.message, "error"); }
});

$("stop").addEventListener("click", async () => {
  try { await chrome.tabs.sendMessage((await flowTab()).id, { type: "fvr-stop" }); } catch (e) { addLog(e.message, "error"); }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "fvr-log") addLog(msg.text, msg.level);
  if (msg?.type === "fvr-state") render(msg.state);
});

(async () => {
  const { plan: saved } = await chrome.storage.local.get("plan");
  if (saved) plan = saved;
  try {
    const st = await chrome.tabs.sendMessage((await flowTab()).id, { type: "fvr-status" });
    render(st?.state || null);
    for (const l of st?.log || []) addLog(l);
  } catch { render(null); }
})();
