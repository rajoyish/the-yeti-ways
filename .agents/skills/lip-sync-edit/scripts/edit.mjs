#!/usr/bin/env node
// lip-sync-edit: assemble a Yeti film's Flow clips against its master audio, frame-accurately.
// Run from the repository root. Every command reads edits/<slug>/edit.json.
//
//   node SKILL/scripts/edit.mjs init <storyboard.md> --clips <folder> --audio <master.wav> [--timeline <json>] [--score <dir>]
//   node SKILL/scripts/edit.mjs ingest   <slug>          QC every clip, newest/highest take per video, all-intra proxies
//   node SKILL/scripts/edit.mjs scaffold <slug>          Remotion project (npx create-video@latest) + templates
//   node SKILL/scripts/edit.mjs cues     <slug>          master word times, anchors (cues.json)
//   node SKILL/scripts/edit.mjs analyze  <slug> [V7,V8] [--apply]   offsets of every on-screen line, cuts, suggestions
//   node SKILL/scripts/edit.mjs mouth    <slug> V7 --box x,y,w,h [--line V07.2] [--save]   picture-based offset
//   node SKILL/scripts/edit.mjs sfx      <slug> [--separate]   embedded sound effects: hit scan (+ Demucs split)
//   node SKILL/scripts/edit.mjs edl      <slug>          build edl.json, bake retimed segments, SFX layer
//   node SKILL/scripts/edit.mjs joins    <slug> [--apply]  abrupt joins between videos -> 5-frame dissolves
//   node SKILL/scripts/edit.mjs sheets   <slug> [V7,V8 | --range a-b]   labelled contact sheets from SyncCheck
//   node SKILL/scripts/edit.mjs preview  <slug> V7 [--pad 24]           SyncCheck MP4 of one clip with sound
//   node SKILL/scripts/edit.mjs mix      <slug>          voice + embedded SFX + score stems, ducked, -14 LUFS
//   node SKILL/scripts/edit.mjs render   <slug>          Remotion picture + mix -> out/<slug>.mp4
//   node SKILL/scripts/edit.mjs qc       <slug>          frame count, length, loudness, words, sign-off
//   node SKILL/scripts/edit.mjs subtitles <slug> [--speakers] [--chars 42] [--lines 2]   out/<slug>.srt and .vtt
//   node SKILL/scripts/edit.mjs status   <slug>
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { run, which, probe, audioInfo, decodeMono, envelope, envAt, snapOnset, snapEnd, whisperWords, normWords, align, sameWord,
  fitLine, median, tc, readJSON, writeJSON, r2, r3 } from "./lib.mjs";

const SKILL = path.dirname(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")));
const REPO = process.cwd();
const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const flag = k => argv.includes(k);
const positional = argv.filter((a, i) => i > 0 && !a.startsWith("--") && !(argv[i - 1] || "").match(/^--(clips|audio|timeline|score|box|line|range|pad|slug|out)$/));
const die = m => { console.error(`error: ${m}`); process.exit(1); };
const warnings = [];
const warn = m => { warnings.push(m); console.log(`warn: ${m}`); };
const pad2 = n => String(n).padStart(2, "0");
const vid = n => `V${pad2(n)}`;
const parseVid = s => { const m = String(s).match(/^(?:V|Video\s*)?0*(\d+)$/i); return m ? Number(m[1]) : null; };

// ---------------------------------------------------------------- run directory + config
function runDir(slug) { return path.join(REPO, "edits", slug); }
function loadCfg(slug) {
  if (!slug) die("pass the edit's slug (the folder name under edits/).");
  const f = path.join(runDir(slug), "edit.json");
  if (!fs.existsSync(f)) die(`${f} not found: run init first.`);
  const cfg = readJSON(f);
  cfg._dir = runDir(slug); cfg._file = f;
  return cfg;
}
function saveCfg(cfg) {
  const { _dir, _file, ...plain } = cfg;
  writeJSON(_file, plain);
}
const P = (cfg, ...p) => path.join(cfg._dir, ...p);
const repoPath = p => (p && !path.isAbsolute(p) ? path.join(REPO, p) : p);

// ---------------------------------------------------------------- storyboard parsing
function parseStoryboard(file) {
  const md = fs.readFileSync(file, "utf8");
  const sections = [];
  const re = /^## (Video|Pick-up) (\d+) - (.+)$/gm;
  const heads = [...md.matchAll(re)];
  heads.forEach(h => {
    const nx = md.indexOf("\n## ", h.index + 4);
    const body = md.slice(h.index, nx > 0 ? nx : md.length);
    const shots = [...body.matchAll(/^(\d\d:\d\d(?:\.\d+)?)-(\d\d:\d\d(?:\.\d+)?),\s*([^.]+)\./gm)].map(m => ({ start: secs(m[1]), end: secs(m[2]), kind: m[3].trim() }));
    const inFrame = [...body.matchAll(/^\d\d:\d\d(?:\.\d+)?-\d\d:\d\d(?:\.\d+)?,.*?In frame: ([^.]+)\./gm)].map(m => m[1].trim());
    shots.forEach((s, k) => (s.inFrame = inFrame[k] || ""));
    const pick = (body.match(/^Pick-up: (.+)$/m) || [])[1] || "";
    const sound = (body.match(/^Sound: (.+)$/m) || [])[1] || "";
    sections.push({ type: h[1] === "Video" ? "video" : "pickup", n: Number(h[2]), title: h[3].trim(), shots, pickup: pick, sound });
  });
  return sections;
}
function secs(s) { const [m, x] = s.split(":"); return Number(m) * 60 + Number(x); }

// ---------------------------------------------------------------- init
function init() {
  const sb = positional[0];
  if (!sb || !fs.existsSync(repoPath(sb))) die("usage: init <storyboard.md> --clips <folder> --audio <master.wav> [--timeline <json>] [--score <dir>]");
  const clips = opt("--clips"), audio = opt("--audio");
  if (!clips || !fs.existsSync(clips)) die("--clips <folder of Flow clips> is required and must exist.");
  if (!audio || !fs.existsSync(audio)) die("--audio <master WAV> is required and must exist.");
  const sbRel = path.relative(REPO, repoPath(sb));
  const slug = opt("--slug") || path.basename(sbRel).replace(/-storyboard\.md$|\.md$/, "");
  let tl = opt("--timeline");
  if (!tl) {
    const cands = fs.existsSync(path.join(REPO, "speech-prompts")) ? fs.readdirSync(path.join(REPO, "speech-prompts")).filter(f => f.endsWith("-film-timeline.json")) : [];
    const base = path.basename(sbRel);
    const hit = cands.map(f => f.replace(/-film-timeline\.json$/, "")).filter(s => base.startsWith(s)).sort((a, b) => b.length - a.length)[0];
    if (hit) tl = `speech-prompts/${hit}-film-timeline.json`;
  }
  const sections = parseStoryboard(repoPath(sbRel));
  const videos = sections.filter(s => s.type === "video").length;
  const a = audioInfo(audio);
  const dir = runDir(slug), file = path.join(dir, "edit.json");
  let cfg = fs.existsSync(file) ? readJSON(file) : {};
  cfg = {
    slug, storyboard: sbRel, timeline: tl || null, master: path.resolve(audio), clips: path.resolve(clips),
    score: opt("--score") ? path.resolve(opt("--score")) : cfg.score || null,
    fps: cfg.fps || 24, width: cfg.width || 1920, height: cfg.height || 1080, clipFrames: cfg.clipFrames || 240,
    takes: cfg.takes || {}, fixes: cfg.fixes || {}, overlays: cfg.overlays || [], regenerate: cfg.regenerate || {},
    accepted: cfg.accepted || {}, boxes: cfg.boxes || {}, sfx: cfg.sfx || {}, cueOverrides: cfg.cueOverrides || {},
    mix: cfg.mix || { music: -8, ambience: -18, foley: -14, scoreSfx: -12, embedded: 0, songMusic: "out", target: -14, tp: -1 },
  };
  fs.mkdirSync(dir, { recursive: true });
  writeJSON(file, cfg);
  const tlj = tl && fs.existsSync(repoPath(tl)) ? readJSON(repoPath(tl)) : null;
  console.log(`edit: ${path.relative(REPO, dir)}/edit.json`);
  console.log(`storyboard: ${sbRel} (${videos} videos, ${sections.length - videos} pick-ups)`);
  console.log(`timeline: ${tl || "none (cues are built from whisper; mark on-screen lines in cueOverrides)"}${tlj ? ` (${tlj.clips} clips, master ${tlj.master})` : ""}`);
  console.log(`master: ${audio} (${a.duration.toFixed(3)} s, ${a.rate} Hz, ${a.channels} ch)`);
  if (tlj && Math.abs(tlj.duration - a.duration) > 0.05) warn(`the timeline's master is ${tlj.duration} s but this audio is ${a.duration.toFixed(3)} s: is it the right file (${tlj.master})?`);
  if (tlj && tlj.clips !== videos) warn(`the timeline has ${tlj.clips} clips but the storyboard ${videos} videos.`);
}

// ---------------------------------------------------------------- clips
function listClips(cfg) {
  const all = fs.readdirSync(cfg.clips).filter(f => /\.(mp4|mov|m4v|webm)$/i.test(f) && !f.startsWith("."));
  const groups = new Map();
  const now = Date.now();
  for (const name of all) {
    const f = path.join(cfg.clips, name), st = fs.statSync(f);
    const pu = name.match(/\bPick[\s-]?up[\s_-]*0*(\d+)\b/i);
    const vm = !pu && name.match(/\bV(?:ideo)?[\s_-]*0*(\d+)\b/i);
    if (!pu && !vm) continue;
    const id = pu ? `P${Number(pu[1])}` : vid(Number(vm[1]));
    const take = Number((name.match(/take[\s_-]*(\d+)/i) || [])[1] || 1);
    const fresh = now - st.mtimeMs < 15000;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push({ id, name, file: f, take, mtime: st.mtimeMs, size: st.size, fresh });
  }
  const chosen = new Map();
  for (const [id, list] of groups) {
    const pin = cfg.takes[id];
    let c = pin ? list.find(x => x.name === pin) : null;
    if (pin && !c) warn(`${id}: pinned take "${pin}" not found; using the newest.`);
    c = c || [...list].sort((a, b) => b.take - a.take || b.mtime - a.mtime)[0];
    chosen.set(id, { ...c, others: list.filter(x => x !== c).map(x => x.name) });
  }
  return chosen;
}
function expected(cfg) {
  const tl = loadTimeline(cfg);
  const sections = parseStoryboard(repoPath(cfg.storyboard));
  const n = tl ? tl.clips : sections.filter(s => s.type === "video").length;
  return { n, sections, tl };
}
function loadTimeline(cfg) { return cfg.timeline && fs.existsSync(repoPath(cfg.timeline)) ? readJSON(repoPath(cfg.timeline)) : null; }

function ingest() {
  const cfg = loadCfg(positional[0]);
  const { n, sections } = expected(cfg);
  const clips = listClips(cfg);
  const pub = P(cfg, "remotion", "public", "clips");
  fs.mkdirSync(pub, { recursive: true });
  fs.mkdirSync(P(cfg, "work", "flow"), { recursive: true });
  const logF = P(cfg, "work", "ingest.json");
  const log = fs.existsSync(logF) ? readJSON(logF) : {};
  const ids = [...Array(n)].map((_, i) => vid(i + 1)).concat(sections.filter(s => s.type === "pickup").map(s => `P${s.n}`));
  const missing = [];
  let made = 0;
  for (const id of ids) {
    const c = clips.get(id);
    if (!c) { missing.push(id); continue; }
    if (c.fresh) { warn(`${id}: ${c.name} changed in the last 15 s (still downloading?); skipped this run.`); missing.push(id); continue; }
    const key = `${c.name}|${c.size}|${Math.round(c.mtime)}`;
    const proxy = path.join(pub, `${id}.mp4`), flowWav = P(cfg, "work", "flow", `${id}.wav`);
    let info;
    try { info = probe(c.file); } catch (e) { warn(`${id}: ${c.name} cannot be read (${e.message.split("\n")[0]}); re-download it.`); missing.push(id); continue; }
    const v = info.video, problems = [];
    if (!v) problems.push("no video stream");
    else {
      if (Math.abs(v.fps - cfg.fps) > 0.01) problems.push(`${v.fps.toFixed(3)} fps, not ${cfg.fps}`);
      if (Math.abs(v.avgFps - v.fps) > 0.01) problems.push(`variable frame rate (avg ${v.avgFps.toFixed(3)})`);
      if (id.startsWith("V") && v.frames !== cfg.clipFrames) problems.push(`${v.frames} frames, not ${cfg.clipFrames}`);
      if (v.width !== cfg.width || v.height !== cfg.height) problems.push(`${v.width}x${v.height}, not ${cfg.width}x${cfg.height} (scaled to fit)`);
    }
    if (!info.audio) problems.push("no audio stream (no Flow speech to time against, no embedded SFX)");
    if (log[id]?.key !== key || !fs.existsSync(proxy)) {
      // All-intra, constant frame rate: every frame is a keyframe, so Studio and renders seek exactly.
      run("ffmpeg", ["-v", "error", "-y", "-i", c.file, "-an", "-vf", `scale=${cfg.width}:${cfg.height}:flags=lanczos,fps=${cfg.fps}`, "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "16", "-g", "1", "-keyint_min", "1", "-pix_fmt", "yuv420p", "-movflags", "+faststart", proxy]);
      if (info.audio) run("ffmpeg", ["-v", "error", "-y", "-i", c.file, "-vn", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", flowWav]);
      made++;
    }
    log[id] = { key, source: c.name, others: c.others, frames: v?.frames, problems };
    console.log(`${id}: ${c.name}${c.others.length ? ` (chosen over ${c.others.join(", ")})` : ""}${problems.length ? `  PROBLEM: ${problems.join("; ")}` : "  ok"}`);
  }
  writeJSON(logF, log);
  console.log(`\n${ids.length - missing.length} of ${ids.length} clips ready (${made} new proxies). ${missing.length ? `Missing: ${missing.join(", ")}` : "None missing."}`);
}

// ---------------------------------------------------------------- scaffold
function scaffold() {
  const cfg = loadCfg(positional[0]);
  const proj = P(cfg, "remotion");
  if (!fs.existsSync(path.join(proj, "package.json"))) {
    const tmp = P(cfg, "remotion-new");
    fs.rmSync(tmp, { recursive: true, force: true });
    const r = spawnSync("npx", ["-y", "create-video@latest", "--yes", "--blank", tmp], { stdio: ["ignore", "inherit", "inherit"], shell: process.platform === "win32" });
    if (r.status !== 0) die("npx create-video failed (network?).");
    // keep media already ingested into remotion/public
    fs.mkdirSync(proj, { recursive: true });
    for (const f of fs.readdirSync(tmp)) {
      if (f === "public" && fs.existsSync(path.join(proj, "public"))) { for (const g of fs.readdirSync(path.join(tmp, "public"))) fs.renameSync(path.join(tmp, "public", g), path.join(proj, "public", g)); continue; }
      fs.renameSync(path.join(tmp, f), path.join(proj, f));
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const npm = (a) => { const r = spawnSync("npm", a, { cwd: proj, stdio: ["ignore", "inherit", "inherit"], shell: process.platform === "win32" }); if (r.status !== 0) die(`npm ${a.join(" ")} failed`); };
  npm(["install", "--no-audit", "--no-fund"]);
  const ver = readJSON(path.join(proj, "node_modules", "remotion", "package.json")).version;
  npm(["install", "--no-audit", "--no-fund", `@remotion/renderer@${ver}`, `@remotion/bundler@${ver}`]);
  for (const f of ["Root.tsx", "Film.tsx", "SyncCheck.tsx"]) fs.copyFileSync(path.join(SKILL, "template", f), path.join(proj, "src", f));
  for (const f of ["stills.mjs", "render.mjs"]) fs.copyFileSync(path.join(SKILL, "template", f), path.join(proj, f));
  for (const f of ["Composition.tsx"]) fs.rmSync(path.join(proj, "src", f), { force: true });
  for (const f of ["edl.json", "cues.json"]) if (!fs.existsSync(path.join(proj, "src", f))) writeJSON(path.join(proj, "src", f), f === "edl.json" ? { fps: cfg.fps, width: cfg.width, height: cfg.height, durationInFrames: cfg.fps, events: [], audio: {} } : { lines: [], env: [] });
  console.log(`Remotion ${ver} ready: ${path.relative(REPO, proj)} (compositions Film and SyncCheck). Studio: cd ${path.relative(REPO, proj)} && npx remotion studio`);
}

// ---------------------------------------------------------------- cues
function cues() {
  const cfg = loadCfg(positional[0]);
  const tl = loadTimeline(cfg), fps = cfg.fps;
  const a = audioInfo(cfg.master);
  const durationInFrames = Math.ceil(a.duration * fps - 1e-6);
  console.log(`master ${a.duration.toFixed(3)} s = ${durationInFrames} frames at ${fps} fps`);
  const HOP = 0.005;
  const mono = decodeMono(cfg.master, 16000);
  const env = envelope(mono, 16000, HOP);
  const frameEnv = Array.from({ length: durationInFrames }, (_, f) => { let m = -120; for (let t = f / fps; t < (f + 1) / fps; t += HOP) m = Math.max(m, envAt(env, HOP, t)); return Math.round(m); });
  const names = tl ? [...new Set([...tl.blocks.map(b => b.speaker), ...(tl.songs || []).flatMap(s => s.lines.map(l => l.text))].join(" ").match(/\b[A-Z][a-z]+/g) || [])].join(", ") : "";
  console.log("whisper: master word times (cached after the first run) ...");
  const heard = whisperWords(cfg.master, P(cfg, "work", "master"), { prompt: names });
  let lines = [];
  if (tl) {
    for (const p of tl.plan) {
      let k = 0;
      for (const e of p.entries) lines.push({ id: `${vid(p.n)}.${++k}`, clip: p.n, kind: e.kind, speaker: e.speaker, mode: e.mode === "off-screen" ? "off" : "on", text: e.text.replace(/^"|"$/g, ""), start: p.start + e.start, end: p.start + e.end, cont: /continu/.test(e.cont || ""), runsOn: /runs on/.test(e.cont || ""), block: e.block });
      for (const s of p.song || []) lines.push({ id: `${vid(p.n)}.${++k}`, clip: p.n, kind: "song", speaker: s.singers, mode: s.screen === "off-screen" ? "off" : "on", text: s.text, start: p.start + s.start, end: p.start + s.end, cont: !!s.cont, runsOn: !!s.runsOn });
    }
  } else {
    // No timeline: lines from pauses of 0.6 s or more. Mark on-screen lines and speakers in edit.json cueOverrides.
    let cur = null, k = 0;
    for (const w of heard) {
      if (!cur || w.start - cur.end > 0.6) { if (cur) lines.push(cur); cur = { start: w.start, end: w.end, words: [] }; }
      cur.end = w.end; cur.words.push(w.w);
    }
    if (cur) lines.push(cur);
    lines = lines.map(l => { const clip = Math.floor(l.start / (cfg.clipFrames / fps)) + 1; return { id: `L${String(++k).padStart(3, "0")}`, clip, kind: "line", speaker: "?", mode: "off", text: l.words.join(" "), start: l.start, end: l.end, cont: false, runsOn: false }; });
  }
  for (const l of lines) Object.assign(l, cfg.cueOverrides[l.id] || {});
  lines.sort((x, y) => x.start - y.start || x.id.localeCompare(y.id));
  const bilabial = /^(m|b|p)/;
  for (const l of lines) {
    const ref = normWords(l.text).map(w => ({ w }));
    const win = heard.filter(h => h.start >= l.start - 0.8 && h.start <= l.end + 0.3);
    const al = align(ref, win, sameWord);
    // Trust the timeline's line start (manifest or by-ear); move the heard words onto it.
    let s0 = l.start, snapped = 0;
    if (!l.cont) { const sn = snapOnset(env, HOP, l.start); if (Math.abs(sn.moved) <= 0.15) { snapped = sn.moved; s0 = sn.t; } }
    let e0 = l.end;
    if (!l.runsOn) { const sn = snapEnd(env, HOP, l.end); if (Math.abs(sn.moved) <= 0.2) e0 = sn.t; }
    const firstHit = al.find(x => x.start !== undefined);
    const shift = firstHit && al.indexOf(firstHit) === 0 && !l.cont ? s0 - firstHit.start : 0;
    const words = al.map(x => (x.start !== undefined ? { w: x.w, start: r3(x.start + shift), end: r3(x.end + shift) } : { w: x.w }));
    // words whisper missed sit between their neighbours
    for (let i = 0; i < words.length; i++) if (words[i].start === undefined) {
      const prev = words.slice(0, i).reverse().find(x => x.start !== undefined), next = words.slice(i + 1).find(x => x.start !== undefined);
      const a0 = prev ? prev.end : s0, b0 = next ? next.start : e0;
      words[i].start = r3(Math.min(a0, b0)); words[i].end = r3(Math.max(a0, b0)); words[i].estimated = true;
    }
    words.forEach(w => { w.start = Math.max(s0, Math.min(w.start, e0)); w.end = Math.max(w.start, Math.min(w.end, e0)); });
    if (words.length && !l.cont) words[0].start = r3(s0);
    l.start = r3(s0); l.end = r3(e0); l.snap = r3(snapped);
    l.words = words; l.heard = al.filter(x => x.start !== undefined).length;
    if (l.mode === "on") {
      const anchors = [{ type: l.cont ? "continues" : "onset", frame: Math.round(l.start * fps), word: words[0]?.w }];
      // a continuing line whose first word comes after the cut still has an onset
      if (l.cont && words[0] && words[0].start - l.start > 0.15) {
        const sn = snapOnset(env, HOP, words[0].start, { back: 0.15 });
        anchors.push({ type: "onset", frame: Math.round((Math.abs(sn.moved) <= 0.12 ? sn.t : words[0].start) * fps), word: words[0].w });
      }
      // pauses inside the line: the mouth closes, then opens on the next word
      const gaps = tl ? (tl.pauses || []).filter(p => p.start > l.start + 0.1 && p.end < l.end - 0.1 && p.end - p.start >= 0.25)
        : words.slice(1).map((w, i) => ({ start: words[i].end, end: w.start })).filter(g => g.end - g.start >= 0.3);
      for (const g of gaps) {
        const nxt = words.find(w => w.start >= g.end - 0.15);
        anchors.push({ type: "pause", frame: Math.round(g.start * fps) + 1, word: "(pause)" }, { type: "onset", frame: Math.round(g.end * fps), word: nxt?.w });
      }
      for (const w of words.slice(1)) if (bilabial.test(w.w) && !w.estimated) anchors.push({ type: "lips close", frame: Math.round(w.start * fps) - 1, word: w.w }, { type: "lips open", frame: Math.round(w.start * fps), word: w.w });
      if (l.kind === "song") for (const w of words) if (!w.estimated && w.end - w.start >= 0.45) anchors.push({ type: "held vowel", frame: Math.round(((w.start + w.end) / 2) * fps), word: w.w });
      anchors.push({ type: l.runsOn ? "runs on" : "mouth closes", frame: Math.min(durationInFrames - 1, Math.round(l.end * fps)), word: words.at(-1)?.w });
      l.anchors = anchors.sort((x, y) => x.frame - y.frame);
    }
  }
  const out = { fps, durationInFrames, duration: a.duration, rate: a.rate, samples: a.samples, songs: (tl?.songs || []).map(s => ({ start: s.start, end: s.end, file: s.file })), lines };
  writeJSON(P(cfg, "work", "cues.json"), { ...out, frameEnv });
  const proj = P(cfg, "remotion", "src");
  if (fs.existsSync(proj)) writeJSON(path.join(proj, "cues.json"), { fps, lines: lines.map(({ id, clip, kind, speaker, mode, text, start, end, words, anchors }) => ({ id, clip, kind, speaker, mode, text, start, end, words, anchors })), env: frameEnv });
  const on = lines.filter(l => l.mode === "on");
  const lowHeard = on.filter(l => l.heard < l.words.length * 0.5);
  console.log(`${lines.length} lines, ${on.length} on screen (${on.filter(l => l.kind === "song").length} sung), ${on.reduce((s, l) => s + l.anchors.length, 0)} anchor frames.`);
  if (lowHeard.length) console.log(`note: whisper heard under half the words of ${lowHeard.map(l => l.id).join(", ")}: their inner word times are estimates; check by ear in Studio.`);
  console.log(`wrote ${path.relative(REPO, P(cfg, "work", "cues.json"))}`);
}
function loadCues(cfg) { const f = P(cfg, "work", "cues.json"); if (!fs.existsSync(f)) die("run cues first."); return readJSON(f); }

// ---------------------------------------------------------------- retiming: moves -> segments
// A clip's slot in the film never moves: it starts at (n-1) x clipFrames and lasts clipFrames. Inside it, the picture is
// a list of segments { src: [a, b], dst: [c, d] } (clip-local frames, end exclusive) that tile dst 0..len. A segment
// whose src and dst lengths differ plays slower or faster (92-108%); a src gap between two segments drops frames.
// Frames are dropped only at a cut (a hard cut inside the clip, or the clip's own head and tail, which are cuts too),
// never in the middle of a shot. Frames can never be added: there are no spare frames before or after a Flow clip.
const RATE_WARN = 0.04, RATE_MAX = 0.08, HOLD_MAX = 8;
const identity = len => [{ src: [0, len], dst: [0, len] }];
function clipCutFrames(cfg, id) {
  const an = fs.existsSync(P(cfg, "work", "analysis.json")) ? readJSON(P(cfg, "work", "analysis.json")) : {};
  let found = an[id]?.cuts?.found;
  if (!found) { const f = P(cfg, "remotion", "public", "clips", `${id}.mp4`); found = fs.existsSync(f) ? sceneCuts(f) : []; }
  return found.map(t => Math.round(t * cfg.fps));
}
/** moves: { lineId: k | [kOnset, kEnd] } frames to move each on-screen line's picture (negative = earlier). */
function solve(cfg, n, len, cu, moves, { noDrop = false } = {}) {
  const id = vid(n), fps = cfg.fps, slot = (n - 1) * cfg.clipFrames, srcFrames = cfg.clipFrames;
  const cuts = clipCutFrames(cfg, id).filter(c => c > 2 && c < srcFrames - 2);
  const units = cu.lines.filter(l => l.clip === n && l.mode === "on").map(l => {
    const mv = moves[l.id] ?? 0, k0 = Array.isArray(mv) ? mv[0] : mv, k1 = Array.isArray(mv) ? mv[1] : mv;
    const mOn = Math.max(0, Math.round(l.start * fps) - slot), mOff = Math.min(len, Math.round(l.end * fps) - slot);
    return { id: l.id, k0: Math.round(k0), k1: Math.round(k1), pOn: mOn - Math.round(k0), pOff: mOff - Math.round(k1), cont: l.cont, runsOn: l.runsOn };
  }).sort((a, b) => a.pOn - b.pOn);
  if (!units.some(u => u.k0 || u.k1)) return { segments: identity(len), errs: [], notes: [] };
  const segs = [], errs = [], notes = [];
  const rateNote = (a, b, c, d, what) => {
    const r = (b - a) / (d - c);
    if (Math.abs(r - 1) > RATE_MAX) errs.push(`${id}: ${what} would play at ${(r * 100).toFixed(1)}% (limit ${100 - RATE_MAX * 100}-${100 + RATE_MAX * 100}%)`);
    else if (Math.abs(r - 1) > RATE_WARN) notes.push(`${id}: ${what} plays at ${(r * 100).toFixed(1)}%: watch it at full speed`);
  };
  // fill src [a,b) onto dst [c,d): drop at a cut when src is longer, else change speed
  const fill = (a, b, c, d, what, { dropHead = false, dropTail = false } = {}) => {
    const S = b - a, D = d - c;
    if (D <= 0) { if (D < 0 || S > 0) errs.push(`${id}: ${what}: nothing left to fill (${S} source frames into ${D})`); return; }
    if (S === D) { segs.push({ src: [a, b], dst: [c, d] }); return; }
    if (S > D) {
      const drop = S - D, cut = noDrop ? undefined : cuts.find(x => x > a + 1 && x < b - 1 && x - a <= D);
      if (cut !== undefined) { segs.push({ src: [a, cut], dst: [c, c + (cut - a)] }); segs.push({ src: [cut + drop, b], dst: [c + (cut - a), d] }); notes.push(`${id}: ${drop} frame(s) dropped at the cut at source frame ${cut}`); return; }
      if (dropHead && !noDrop) { segs.push({ src: [a + drop, b], dst: [c, d] }); notes.push(`${id}: first ${drop} frame(s) dropped (the clip's head is a cut)`); return; }
      if (dropTail && !noDrop) { segs.push({ src: [a, b - drop], dst: [c, d] }); notes.push(`${id}: last ${drop} frame(s) dropped (the clip's tail is a cut)`); return; }
    }
    // Short of frames at the tail: slow the stretch no more than RATE_WARN, then hold the clip's last frame (Flow clips
    // end on a held frame; check the last shot really is still).
    if (S < D && dropTail && Math.abs(S / D - 1) > RATE_WARN) {
      const slowD = Math.min(D, Math.floor(S / (1 - RATE_WARN))), hold = D - slowD;
      if (hold <= HOLD_MAX) {
        segs.push({ src: [a, b], dst: [c, c + slowD] });
        if (hold > 0) segs.push({ src: [b - 1, b], dst: [c + slowD, d], hold: true });
        notes.push(`${id}: the stretch after the last line slowed to ${((S / slowD) * 100).toFixed(1)}%${hold ? ` and the last frame held ${hold} frame(s): the last shot must be still` : ""}`);
        return;
      }
    }
    rateNote(a, b, c, d, what);
    segs.push({ src: [a, b], dst: [c, d] });
  };
  let s = 0, d = 0;
  for (const [i, u] of units.entries()) {
    const dOn = u.pOn + u.k0, dOff = u.pOff + u.k1;
    if (u.pOn < s || dOn < d) { errs.push(`${id}: ${u.id} overlaps the line before it after the move`); continue; }
    if (u.cont && u.k0 > 0) errs.push(`${id}: ${u.id} continues from the last clip at frame 0, so it cannot move later at its start`);
    fill(s, u.pOn, d, dOn, i === 0 ? `the stretch before ${u.id}` : `the gap before ${u.id}`, { dropHead: i === 0 });
    rateNote(u.pOn, u.pOff, dOn, dOff, `${u.id} itself`);
    segs.push({ src: [u.pOn, u.pOff], dst: [dOn, dOff] });
    s = u.pOff; d = dOff;
  }
  if (d < len) fill(s, srcFrames, d, len, "the stretch after the last line", { dropTail: true });
  const clean = segs.filter(x => x.dst[1] > x.dst[0]);
  // tiling check
  let at = 0;
  for (const x of clean) { if (!x.hold && x.src[1] - x.src[0] > 0 && Math.abs((x.src[1] - x.src[0]) / (x.dst[1] - x.dst[0]) - 1) > RATE_MAX && !errs.length) errs.push(`${id}: segment ${x.src} -> ${x.dst} is outside the speed limit`); if (x.dst[0] !== at) errs.push(`${id}: segments leave a gap or overlap at clip frame ${at}`); at = x.dst[1]; if (x.src[0] < 0 || x.src[1] > srcFrames || x.src[1] <= x.src[0]) errs.push(`${id}: segment source ${x.src} is outside the clip`); }
  if (at !== len) errs.push(`${id}: segments end at ${at}, not ${len}`);
  return { segments: clean, errs, notes };
}
function segmentsOf(cfg, n, len, cu, fixes = cfg.fixes) {
  const f = fixes[vid(n)];
  if (f?.segments) return { segments: f.segments, errs: [], notes: ["hand-made segments"] };
  if (f?.move) return solve(cfg, n, len, cu, f.move, { noDrop: !!f.noDrop });
  return { segments: identity(len), errs: [], notes: [] };
}
/** Where a source frame lands in the clip slot (null when it is dropped). */
function mapSrc(segments, s) {
  for (const x of segments) if (s >= x.src[0] && s <= x.src[1]) return x.dst[0] + ((s - x.src[0]) * (x.dst[1] - x.dst[0])) / (x.src[1] - x.src[0]);
  return null;
}
/** Which source frame is on screen at a slot frame. */
function mapDst(segments, d) {
  for (const x of segments) if (d >= x.dst[0] && d < x.dst[1]) return x.src[0] + ((d - x.dst[0]) * (x.src[1] - x.src[0])) / (x.dst[1] - x.dst[0]);
  return d;
}

// ---------------------------------------------------------------- analyze
function sceneCuts(file) {
  const r = run("ffmpeg", ["-hide_banner", "-i", file, "-an", "-vf", "scale=320:-1,select='gt(scene\\,0.3)',showinfo", "-f", "null", "-"], { allowFail: true });
  return [...(r.stderr || "").matchAll(/pts_time:([0-9.]+)/g)].map(m => Number(m[1]));
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))] : 0; };
function analyze() {
  const cfg = loadCfg(positional[0]);
  const want = (positional[1] || "").split(",").map(parseVid).filter(Boolean);
  const cu = loadCues(cfg), fps = cfg.fps, L = cfg.clipFrames;
  const { n: N, sections } = expected(cfg);
  const results = fs.existsSync(P(cfg, "work", "analysis.json")) ? readJSON(P(cfg, "work", "analysis.json")) : {};
  const suggestions = {};
  for (let n = 1; n <= N; n++) {
    if (want.length && !want.includes(n)) continue;
    const id = vid(n), proxy = P(cfg, "remotion", "public", "clips", `${id}.mp4`), flowWav = P(cfg, "work", "flow", `${id}.wav`);
    const slot = (n - 1) * L, len = Math.min(L, cu.durationInFrames - slot);
    const lines = cu.lines.filter(l => l.clip === n && l.mode === "on");
    const res = { id, lines: [], cuts: null, issues: [] };
    if (!fs.existsSync(proxy)) { res.issues.push("not ingested"); results[id] = res; continue; }
    // shots against the storyboard
    const sec = sections.find(s => s.type === "video" && s.n === n);
    const cuts = sceneCuts(proxy).filter(t => t > 0.2 && t < len / fps - 0.2);
    const planned = (sec?.shots || []).slice(1).map(s => s.start);
    res.cuts = { found: cuts.map(r2), planned };
    results[id] = res; // cut cache for the solver
    for (const p of planned) { const near = cuts.reduce((b, c) => (Math.abs(c - p) < Math.abs(b - p) ? c : b), Infinity); if (!(Math.abs(near - p) <= 0.3)) res.issues.push(`planned cut ${p.toFixed(1)} s ${isFinite(near) ? `found at ${near.toFixed(2)} s` : "not found"}`); }
    if (cuts.length > planned.length + 1) res.issues.push(`${cuts.length} cuts found, ${planned.length} planned (an extra shot or a flash)`);
    for (const l of lines) for (const c of cuts) { const t = slot / fps + c; if (t > l.start + 0.15 && t < l.end - 0.15) res.issues.push(`cut at ${c.toFixed(2)} s falls inside on-screen line ${l.id}: fine only if the same speaker is on both sides`); }
    if (lines.length && !fs.existsSync(flowWav)) { res.issues.push("no Flow audio: time the mouths with the mouth command"); continue; }
    const fw = lines.length ? whisperWords(flowWav, P(cfg, "work", "flow", id)) : [];
    const fenv = lines.length ? envelope(decodeMono(flowWav, 16000), 16000, 0.005) : null;
    const curSegs = segmentsOf(cfg, n, len, cu).segments, rawSegs = identity(len);
    const moves = {};
    for (const l of lines) {
      const ls = l.start - slot / fps, le = l.end - slot / fps; // clip-local seconds (master clock)
      const hyp = fw.filter(h => h.start >= ls - 1.2 && h.start <= le + 1.2);
      // reference words carry their master time as mStart only: align() sets start/end on the matched ones
      const al = align(l.words.map(w => ({ w: w.w, mStart: w.start, est: !!w.estimated })), hyp, sameWord);
      const pairs = al.filter(x => x.start !== undefined && !x.est);
      // the first word after a silence: snap the Flow onset to the sound (the master one is snapped already)
      if (pairs[0] && al.indexOf(pairs[0]) === 0 && !l.cont) { const sn = snapOnset(fenv, 0.005, pairs[0].start); if (Math.abs(sn.moved) <= 0.12) pairs[0].start = sn.t; }
      const offs = segs => pairs.map(p => { const d = mapSrc(segs, p.start * fps); return d === null ? null : r2(slot + d - p.mStart * fps); }).filter(x => x !== null);
      const rawOff = offs(rawSegs), curOff = offs(curSegs);
      const xs = pairs.map(p => p.mStart - l.start);
      const dur = Math.max(0.1, l.end - l.start);
      // Per-word times carry 1-2 frames of jitter (Flow's own delivery, whisper's timing), so judge the line by its
      // median and its trend, never by one word.
      const judge = (o) => {
        if (pairs.length < Math.max(2, Math.ceil(l.words.length * 0.4))) return { class: "unclear" };
        const med = median(o), fit = fitLine(xs.slice(0, o.length), o), trend = fit.b * dur;
        const short = dur < 1.6 || o.length <= 3;
        const base = { median: r2(med), p10: pct(o, 0.1), p90: pct(o, 0.9), trend: r2(trend), resid: r2(fit.resid), onset: r2(fit.a), end: r2(fit.a + fit.b * dur) };
        const inRange = med >= -3 && med <= 2;
        if (short) return { ...base, class: inRange ? "ok" : "constant" }; // too few words for a spread
        if (Math.abs(trend) <= 3) return { ...base, class: inRange && base.p90 <= 4 && base.p10 >= -6 ? "ok" : "constant" };
        if (Math.abs(trend) / (dur * fps) > RATE_MAX) return { ...base, class: "pace" }; // Flow spoke the line much faster or slower
        return { ...base, class: fit.resid <= 2.5 ? "drift" : "irregular" };
      };
      const raw = judge(rawOff), now = judge(curOff);
      // Sung lines: Flow sings with its own phrasing, so whisper offsets on them are no basis for a move (2026-11-28).
      if (l.kind !== "song" && raw.class === "constant") moves[l.id] = -Math.round(raw.median);
      if (l.kind !== "song" && raw.class === "drift") moves[l.id] = [-Math.round(raw.onset), -Math.round(raw.end)];
      res.lines.push({ line: l.id, speaker: l.speaker, kind: l.kind, text: l.text, words: l.words.length, matched: pairs.length, raw, now, offsets: curOff });
    }
    if (Object.keys(moves).length) {
      const sol = solve(cfg, n, len, cu, moves);
      suggestions[id] = { move: moves, feasible: !sol.errs.length, errs: sol.errs, notes: sol.notes, segments: sol.segments };
      res.suggest = suggestions[id];
    }
    const cls = res.lines.map(x => x.now.class);
    res.verdict = !lines.length ? "no on-screen lines" : cls.every(v => v === "ok") ? "in sync (by Flow's speech)"
      : cls.includes("pace") ? "Flow's pace differs from the recording: regenerate, or cover part of the line"
      : cls.includes("irregular") ? "irregular: cover the worst part, or regenerate"
      : res.suggest && !res.suggest.feasible ? "needs a move the clip cannot absorb: regenerate, or cover"
      : cls.includes("unclear") ? "unclear: check with mouth and sheets" : "fixable by a move";
    const fmt = x => x.class === "unclear" ? "unclear" : `${x.median} f (p10 ${x.p10}, p90 ${x.p90}, trend ${x.trend}) ${x.class}`;
    console.log(`${id}: ${res.verdict}${res.lines.map(x => `\n   ${x.line} ${x.speaker} [${x.kind}] ${x.matched}/${x.words} words: ${fmt(x.now)}${x.raw.class !== x.now.class ? ` (before fixes: ${fmt(x.raw)})` : ""}`).join("")}${res.suggest && JSON.stringify(cfg.fixes[id]?.move) !== JSON.stringify(res.suggest.move) ? `\n   suggest move ${JSON.stringify(res.suggest.move)}${res.suggest.feasible ? "" : `  NOT FEASIBLE: ${res.suggest.errs.join("; ")}`}${res.suggest.notes.map(t => `\n     ${t}`).join("")}` : ""}${res.issues.map(i => `\n   note: ${i}`).join("")}`);
  }
  writeJSON(P(cfg, "work", "analysis.json"), results);
  if (flag("--apply")) {
    let k = 0;
    for (const [id, s] of Object.entries(suggestions)) {
      if (cfg.fixes[id] && !cfg.fixes[id].auto) { console.log(`${id}: has a hand-made fix; left as it is.`); continue; }
      if (!s.feasible) continue;
      cfg.fixes[id] = { move: s.move, auto: true, note: `analyze --apply ${new Date().toISOString().slice(0, 10)}: from Flow's speech` }; k++;
    }
    saveCfg(cfg);
    console.log(`applied ${k} move(s) to edit.json. Next: edl, analyze again (lines should read ok), then sheets.`);
  }
  writeReport(cfg);
}


// ---------------------------------------------------------------- mouth (picture-based offset)
function mouth() {
  const cfg = loadCfg(positional[0]);
  const n = parseVid(positional[1]); if (!n) die("usage: mouth <slug> V7 --box x,y,w,h [--line V07.2] [--save]");
  const id = vid(n), cu = loadCues(cfg), fps = cfg.fps, L = cfg.clipFrames, slot = (n - 1) * L, len = Math.min(L, cu.durationInFrames - slot);
  const lines = cu.lines.filter(l => l.clip === n && l.mode === "on" && (!opt("--line") || l.id === opt("--line")));
  if (!lines.length) die(`${id} has no on-screen line${opt("--line") ? ` ${opt("--line")}` : ""}.`);
  const box = (opt("--box") || (cfg.boxes[opt("--line")] || cfg.boxes[id] || []).join(",")).split(",").map(Number);
  if (box.length !== 4 || box.some(x => !isFinite(x))) die("--box x,y,w,h (pixels of the 1920x1080 picture around the speaking mouth; read it off a sheet) is required.");
  if (flag("--save")) { cfg.boxes[opt("--line") || id] = box; saveCfg(cfg); }
  const proxy = P(cfg, "remotion", "public", "clips", `${id}.mp4`);
  const W = 48, H = Math.max(8, Math.round((48 * box[3]) / box[2]));
  const r = run("ffmpeg", ["-v", "error", "-i", proxy, "-vf", `crop=${box[2]}:${box[3]}:${box[0]}:${box[1]},scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { encoding: "buffer" });
  const px = r.stdout, frames = Math.floor(px.length / (W * H));
  const motion = new Float32Array(frames);
  for (let f = 1; f < frames; f++) { let s = 0; for (let k = 0; k < W * H; k++) s += Math.abs(px[f * W * H + k] - px[(f - 1) * W * H + k]); motion[f] = s / (W * H); }
  const segs = segmentsOf(cfg, n, len, cu).segments;
  for (const l of lines) {
    const f0 = Math.max(0, Math.round(l.start * fps) - slot - 12), f1 = Math.min(len - 1, Math.round(l.end * fps) - slot + 12);
    // voice activity per slot frame from the master; mouth motion per slot frame from the picture as placed
    const voice = [], mot = [];
    for (let d = f0; d <= f1; d++) { voice.push(Math.max(0, (cu.frameEnv[slot + d] ?? -120) + 60)); mot.push(motion[Math.round(mapDst(segs, d))] || 0); }
    const z = a => { const m = a.reduce((s, x) => s + x, 0) / a.length, sd = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length) || 1; return a.map(x => (x - m) / sd); };
    const zv = z(voice), zm = z(mot);
    let best = { lag: 0, r: -2 };
    for (let lag = -12; lag <= 12; lag++) {
      let s = 0, c = 0;
      for (let i = 0; i < zv.length; i++) { const j = i + lag; if (j < 0 || j >= zm.length) continue; s += zv[i] * zm[j]; c++; }
      const rr = c ? s / c : -2; if (rr > best.r) best = { lag, r: rr };
    }
    const strength = best.r > 0.45 ? "strong" : best.r > 0.25 ? "weak" : "none";
    console.log(`${l.id} ${l.speaker}: mouth motion best matches the voice with the picture ${best.lag > 0 ? `${best.lag} frames late` : best.lag < 0 ? `${-best.lag} frames early` : "in sync"} (correlation ${best.r.toFixed(2)}, ${strength}).${strength === "none" ? " The box may miss the mouth, or the body moves more than the mouth: tighten the box, or judge by sheets." : ""}`);
  }
}

// ---------------------------------------------------------------- embedded sound effects
const demucsPy = () => process.env.DEMUCS_PYTHON || path.join(process.env.HOME || process.env.USERPROFILE || "", ".cache", "lip-sync-edit", "demucs-venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
// Homebrew Python on macOS 26.0.x needs Homebrew's expat ahead of the system one (see setup-demucs.sh).
function demucsEnv() {
  const ex = "/opt/homebrew/opt/expat/lib";
  return fs.existsSync(path.join(ex, "libexpat.1.dylib")) ? { ...process.env, DYLD_LIBRARY_PATH: [ex, process.env.DYLD_LIBRARY_PATH].filter(Boolean).join(":") } : process.env;
}
function sfx() {
  const cfg = loadCfg(positional[0]);
  const { n: N } = expected(cfg);
  const ids = Object.keys(readJSON(P(cfg, "work", "ingest.json"))).filter(id => fs.existsSync(P(cfg, "work", "flow", `${id}.wav`)));
  if (flag("--separate")) {
    const py = demucsPy();
    if (!fs.existsSync(py)) die(`Demucs is not installed (${py}). Ask the user first (about 2 GB), then: sh ${path.relative(REPO, SKILL)}/scripts/setup-demucs.sh`);
    // a clip replaced by a new take is separated again (its Flow audio is newer than its stem)
    const todo = ids.filter(id => { const st = P(cfg, "work", "sep", id, "no_vocals.wav"); return !fs.existsSync(st) || fs.statSync(st).mtimeMs < fs.statSync(P(cfg, "work", "flow", `${id}.wav`)).mtimeMs; });
    fs.rmSync(P(cfg, "work", "sep-raw"), { recursive: true, force: true });
    // one Demucs run for every clip left (the model loads once); progress bars go to the terminal
    const out = P(cfg, "work", "sep-raw");
    if (todo.length) {
      console.log(`demucs: ${todo.length} clip(s) ...`);
      const r = spawnSync(py, ["-m", "demucs", "--two-stems", "vocals", "-n", "htdemucs", "-o", out, ...todo.map(id => P(cfg, "work", "flow", `${id}.wav`))], { stdio: ["ignore", "inherit", "inherit"], env: demucsEnv() });
      if (r.status !== 0) die("demucs failed (see above).");
    }
    for (const id of todo) {
      const d = path.join(out, "htdemucs", id);
      fs.mkdirSync(P(cfg, "work", "sep", id), { recursive: true });
      for (const f of ["no_vocals.wav", "vocals.wav"]) { fs.rmSync(P(cfg, "work", "sep", id, f), { force: true }); fs.renameSync(path.join(d, f), P(cfg, "work", "sep", id, f)); }
    }
    console.log(`separated ${todo.length} clip(s); ${ids.length - todo.length} were done already.`);
  }
  // Scan: transient hits in each clip's voice-free audio (Demucs stem, or Flow audio outside Flow's speech).
  const sections = parseStoryboard(repoPath(cfg.storyboard));
  const rows = [];
  for (const id of ids) {
    const n = parseVid(id); if (!n) continue;
    const stem = P(cfg, "work", "sep", id, "no_vocals.wav");
    const src = fs.existsSync(stem) ? stem : P(cfg, "work", "flow", `${id}.wav`);
    const env = envelope(decodeMono(src, 16000), 16000, 0.01);
    let speech = [];
    if (src !== stem) { const fw = whisperWords(P(cfg, "work", "flow", `${id}.wav`), P(cfg, "work", "flow", id)); speech = fw.map(w => [w.start - 0.08, w.end + 0.08]); }
    const sorted = [...env].sort((a, b) => a - b), floorDb = sorted[Math.floor(sorted.length * 0.5)];
    const hits = [];
    for (let i = 5; i < env.length; i++) {
      const t = i * 0.01;
      if (speech.some(([a, b]) => t >= a && t <= b)) continue;
      const before = Math.max(...env.slice(i - 5, i));
      if (env[i] > -45 && env[i] - before >= 9 && env[i] - floorDb >= 12 && !(hits.length && t - hits.at(-1).t < 0.25)) hits.push({ t: r2(t), db: Math.round(env[i]) });
    }
    const sec = sections.find(s => s.type === "video" && s.n === n);
    rows.push({ id, source: src === stem ? "demucs no_vocals" : "Flow audio, speech gated", floor: Math.round(floorDb), hits, sound: sec?.sound || "", mode: cfg.sfx[id]?.mode || "off" });
  }
  const md = [`# Embedded sound effects: ${cfg.slug}`, "", "Candidate hits found in each clip's own audio (a jump of 9 dB or more over the clip's median level). The agent cannot hear: the user confirms each by listening, then sets `sfx` in edit.json. The `Sound:` line is what the storyboard asked Flow for.", "",
    "| Clip | Source | Median dB | Hits (s, dB) | Storyboard Sound | Mode now |", "| --- | --- | --- | --- | --- | --- |",
    ...rows.map(r => `| ${r.id} | ${r.source} | ${r.floor} | ${r.hits.slice(0, 10).map(h => `${h.t} (${h.db})`).join(", ")}${r.hits.length > 10 ? ` +${r.hits.length - 10}` : ""} | ${r.sound.replace(/\|/g, "/").slice(0, 160)} | ${r.mode} |`), "",
    "Hand the windows that are kept to /flow-music-score so its Foley and Sound Effects columns say `- (embedded in the clip)` there and nothing doubles."];
  fs.writeFileSync(P(cfg, "embedded-sfx.md"), md.join("\n") + "\n");
  console.log(`wrote ${path.relative(REPO, P(cfg, "embedded-sfx.md"))} (${rows.length} clips).`);
}

/** Stereo 48 kHz float buffer of a clip's embedded SFX, per its sfx setting (clip-local time). */
function sfxSidecar(cfg, id) {
  const s = cfg.sfx[id]; if (!s || s.mode === "off") return null;
  const stem = P(cfg, "work", "sep", id, "no_vocals.wav"), flowWav = P(cfg, "work", "flow", `${id}.wav`);
  let file = s.mode === "stem" ? stem : flowWav;
  if (!fs.existsSync(file)) { warn(`${id}: sfx mode "${s.mode}" needs ${path.relative(REPO, file)}${s.mode === "stem" ? " (run sfx --separate)" : ""}; left out.`); return null; }
  const r = run("ffmpeg", ["-v", "error", "-i", file, "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], { encoding: "buffer" });
  const buf = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength));
  const frames = buf.length / 2, gain = 10 ** ((s.gainDb || 0) / 20);
  const mask = new Float32Array(frames).fill(s.windows?.length ? 0 : 1);
  const ramp = Math.round(0.02 * 48000);
  const paint = (a, b, v) => { const i0 = Math.max(0, Math.round(a * 48000)), i1 = Math.min(frames, Math.round(b * 48000)); for (let i = i0; i < i1; i++) { const e = Math.min(1, (i - i0) / ramp, (i1 - i) / ramp); mask[i] = v === 1 ? Math.max(mask[i], e) : Math.min(mask[i], 1 - e); } };
  for (const [a, b] of s.windows || []) paint(a, b, 1);
  if (s.mode === "gate") { const fw = whisperWords(flowWav, P(cfg, "work", "flow", id)); for (const w of fw) paint(w.start - 0.06, w.end + 0.06, 0); }
  for (let i = 0; i < frames; i++) { const g = mask[i] * gain; buf[2 * i] *= g; buf[2 * i + 1] *= g; }
  return buf;
}

// ---------------------------------------------------------------- EDL
function buildEdl(cfg, { bake = true } = {}) {
  const cu = loadCues(cfg), fps = cfg.fps, L = cfg.clipFrames, N = expected(cfg).n;
  const pub = P(cfg, "remotion", "public");
  const events = [], errs = [], segsForAudio = [];
  for (let n = 1; n <= N; n++) {
    const id = vid(n), slot = (n - 1) * L, len = Math.min(L, cu.durationInFrames - slot);
    if (len <= 0) break;
    const file = `clips/${id}.mp4`;
    if (!fs.existsSync(path.join(pub, file))) { events.push({ id, kind: "missing", at: slot, len, clip: id }); continue; }
    const sol = segmentsOf(cfg, n, len, cu);
    errs.push(...sol.errs);
    for (const [k, x] of sol.segments.entries()) {
      const i = k + 1, [s0, s1] = x.src, [d0, d1] = x.dst, dl = d1 - d0, rate = (s1 - s0) / dl;
      let f = file, inF = s0;
      if (Math.abs(rate - 1) > 1e-6 && bake) {
        const h = crypto.createHash("md5").update(`${id}:${s0}:${s1}:${dl}:${fs.statSync(path.join(pub, file)).mtimeMs}`).digest("hex").slice(0, 8);
        f = `warp/${id}-${s0}-${s1}-${h}.mp4`; inF = 0;
        if (!fs.existsSync(path.join(pub, f))) {
          fs.mkdirSync(path.join(pub, "warp"), { recursive: true });
          // nearest-frame retime, no blending: source frames s0..s1 spread over dl frames
          run("ffmpeg", ["-v", "error", "-y", "-i", path.join(pub, file), "-vf", `trim=start_frame=${s0}:end_frame=${s1},setpts=(PTS-STARTPTS)*${dl / (s1 - s0)},fps=${fps}:round=near,tpad=stop_mode=clone:stop=${dl}`,
            "-frames:v", String(dl), "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-g", "1", "-pix_fmt", "yuv420p", path.join(pub, f)]);
        }
      }
      events.push({ id: `${id}.${i}`, kind: "clip", clip: id, file: f, in: inF, at: slot + d0, len: dl, rate: r3(rate), src: [s0, s1], ...(x.hold ? { hold: true } : {}) });
      segsForAudio.push({ clip: id, at: slot + d0, len: dl, src0: s0, src1: s1 });
    }
  }
  for (const [k, o] of (cfg.overlays || []).entries()) {
    const file = `clips/${o.src}.mp4`;
    if (!fs.existsSync(path.join(pub, file))) { errs.push(`overlay ${k + 1}: ${o.src} is not ingested`); continue; }
    if (o.at + o.len > cu.durationInFrames) errs.push(`overlay ${k + 1}: runs past the film's end`);
    const in0 = o.in || 0;
    if (in0 + o.len > cfg.clipFrames) errs.push(`overlay ${k + 1}: ${o.src} frames ${in0}-${in0 + o.len} run past the clip's ${cfg.clipFrames} frames`);
    let ofile = file, oin = in0;
    if (o.reverse && bake) {
      // played backwards (a climb up becomes a climb down): baked once, like a retimed stretch
      const h = crypto.createHash("md5").update(`${o.src}:${in0}:${o.len}:rev:${fs.statSync(path.join(pub, file)).mtimeMs}`).digest("hex").slice(0, 8);
      ofile = `warp/${o.src}-${in0}-${in0 + o.len}-rev-${h}.mp4`; oin = 0;
      if (!fs.existsSync(path.join(pub, ofile))) {
        fs.mkdirSync(path.join(pub, "warp"), { recursive: true });
        run("ffmpeg", ["-v", "error", "-y", "-i", path.join(pub, file), "-vf", `trim=start_frame=${in0}:end_frame=${in0 + o.len},setpts=PTS-STARTPTS,reverse`, "-frames:v", String(o.len),
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-g", "1", "-pix_fmt", "yuv420p", path.join(pub, ofile)]);
      }
    }
    events.push({ id: `O${k + 1}`, kind: "overlay", clip: o.src, file: ofile, in: oin, at: o.at, len: o.len, rate: o.reverse ? -1 : 1, src: o.reverse ? [in0 + o.len, in0] : [in0, in0 + o.len], note: o.note || "" });
    if (o.sfx === "overlay") segsForAudio.push({ clip: o.src, at: o.at, len: o.len, src0: o.in || 0, src1: (o.in || 0) + o.len, over: true });
  }
  // every film frame is covered once by the base track
  const cover = new Uint8Array(cu.durationInFrames);
  for (const e of events) if (e.kind !== "overlay") for (let f = e.at; f < e.at + e.len; f++) if (f < cover.length) cover[f]++;
  const bad = cover.findIndex(c => c !== 1);
  if (bad >= 0) errs.push(`film frame ${bad} (${tc(bad, fps)}) is covered ${cover[bad]} times by the clips`);
  return { cu, events, errs, segsForAudio };
}
function writeWav(file, buf, rate, channels) {
  const data = Buffer.alloc(buf.length * 3);
  for (let i = 0; i < buf.length; i++) { const v = Math.max(-1, Math.min(1, buf[i])) * 8388607; data.writeIntLE(Math.round(v), i * 3, 3); }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(channels, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * channels * 3, 28); h.writeUInt16LE(channels * 3, 32); h.writeUInt16LE(24, 34); h.write("data", 36); h.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
function buildSfxLayer(cfg, cu, segs) {
  const R = 48000, total = Math.round(cu.duration * R), out = new Float32Array(total * 2);
  const cache = new Map();
  let used = 0;
  for (const s of segs) {
    if (!cache.has(s.clip)) cache.set(s.clip, sfxSidecar(cfg, s.clip));
    const src = cache.get(s.clip); if (!src) continue;
    used++;
    const fps = cfg.fps, a = (s.src0 / fps) * R, b = (s.src1 / fps) * R, start = Math.round((s.at / fps) * R), nOut = Math.round((s.len / fps) * R);
    const step = (b - a) / nOut; // resample (a 1-8% speed change: pitch moves with it, as on tape)
    for (let i = 0; i < nOut && start + i < total; i++) {
      const x = a + i * step, i0 = Math.floor(x), fr = x - i0;
      if (2 * i0 + 3 >= src.length) break;
      // an overlay's own sound replaces the base clip's under it
      const o = 2 * (start + i);
      for (let c = 0; c < 2; c++) { const v = src[2 * i0 + c] * (1 - fr) + src[2 * i0 + 2 + c] * fr; out[o + c] = s.over ? v : out[o + c] + v; }
    }
  }
  // short fades at every segment edge would need per-segment state; segments join where the picture joins, so the
  // sound runs on through a retime and a cut is a cut.
  if (!used) return null;
  const f = P(cfg, "work", "sfx-layer.wav");
  writeWav(f, out, R, 2);
  return f;
}
function linkOrCopy(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (fs.existsSync(dst)) { const a = fs.statSync(src), b = fs.statSync(dst); if (a.size === b.size && b.mtimeMs >= a.mtimeMs) return; fs.rmSync(dst); }
  try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
}
function edl() {
  const cfg = loadCfg(positional[0]);
  const { cu, events, errs, segsForAudio } = buildEdl(cfg);
  errs.forEach(e => console.log(`error: ${e}`));
  const pub = P(cfg, "remotion", "public");
  linkOrCopy(cfg.master, path.join(pub, "audio", "master.wav"));
  const sfxF = buildSfxLayer(cfg, cu, segsForAudio);
  if (sfxF) linkOrCopy(sfxF, path.join(pub, "audio", "sfx-layer.wav")); else fs.rmSync(path.join(pub, "audio", "sfx-layer.wav"), { force: true });
  // the score bed, once mix has made one with something in it
  const bed = P(cfg, "work", "mix", "bed.wav"), mixRep = P(cfg, "work", "mix", "mix.json");
  const bedReal = fs.existsSync(bed) && fs.existsSync(mixRep) && (Object.values(readJSON(mixRep).stems || {}).some(Boolean) || readJSON(mixRep).embedded);
  if (bedReal) linkOrCopy(bed, path.join(pub, "audio", "bed.wav")); else fs.rmSync(path.join(pub, "audio", "bed.wav"), { force: true });
  const doc = { slug: cfg.slug, fps: cfg.fps, width: cfg.width, height: cfg.height, durationInFrames: cu.durationInFrames, clipFrames: cfg.clipFrames,
    audio: { master: "audio/master.wav", sfx: sfxF ? "audio/sfx-layer.wav" : null, bed: bedReal ? "audio/bed.wav" : null },
    boxes: cfg.boxes, zooms: (cfg.zooms || []).map(z => ({ from: z.from, to: z.to, scale: z.scale, scale2: z.scale2 ?? z.scale, x: z.x ?? 0.5, y: z.y ?? 0.5, x2: z.x2 ?? z.x ?? 0.5, y2: z.y2 ?? z.y ?? 0.5 })),
    dissolves: (cfg.dissolves || []).map(d => { const sh = shownAt(events, d.at - 1); return sh ? { at: d.at, len: d.len || 5, file: sh.file, frame: sh.frame } : null; }).filter(Boolean), events };
  writeJSON(P(cfg, "work", "edl.json"), doc);
  if (fs.existsSync(P(cfg, "remotion", "src"))) writeJSON(P(cfg, "remotion", "src", "edl.json"), doc);
  const warped = events.filter(e => e.kind === "clip" && e.rate !== 1);
  console.log(`edl: ${events.filter(e => e.kind === "clip").length} clip segments (${warped.length} retimed: ${warped.map(e => `${e.id} ${e.hold ? `hold ${e.len} f` : `${(e.rate * 100).toFixed(1)}%`}`).join(", ") || "none"}), ${events.filter(e => e.kind === "overlay").length} overlays, ${events.filter(e => e.kind === "missing").length} missing clips; ${cu.durationInFrames} frames.`);
  console.log(`audio: master${sfxF ? " + embedded SFX layer" : ""}${doc.audio.bed ? " + score bed" : ""}`);
  if (errs.length) process.exit(1);
  writeReport(cfg);
}

// ---------------------------------------------------------------- joins
/** Which file and file frame the film shows at film frame f (top layer). */
function shownAt(events, f) {
  const ev = [...events].reverse().find(e => e.kind !== "missing" && f >= e.at && f < e.at + e.len);
  if (!ev) return null;
  const k = f - ev.at;
  return { ev, file: ev.file, frame: ev.hold ? ev.in : (ev.in || 0) + k, clip: ev.clip };
}
function grabGray(file, frame, W = 64, H = 36) {
  const r = run("ffmpeg", ["-v", "error", "-i", file, "-vf", `select=eq(n\\,${frame}),scale=${W}:${H},format=gray`, "-frames:v", "1", "-f", "rawvideo", "-"], { encoding: "buffer" });
  return r.stdout;
}
const diff = (a, b) => { let s = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) s += Math.abs(a[i] - b[i]); return n ? s / n : 0; };
// A join between two videos should be seamless when the next video was made from the last one's end frame
// ("make the first frame match the image End frame V<n>"); a planned cut says "a cut away from End frame". A seamless
// join whose picture jumps is an abrupt cut: a short dissolve from the last frame hides it.
function joins() {
  const cfg = loadCfg(positional[0]);
  const { cu, events } = buildEdl(cfg, { bake: false });
  const md = fs.readFileSync(repoPath(cfg.storyboard), "utf8"), L = cfg.clipFrames, pub = P(cfg, "remotion", "public");
  const N = expected(cfg).n, rows = [], add = [];
  for (let n = 1; n < N; n++) {
    const J = n * L, head = md.match(new RegExp(`^Generate Video ${n + 1} - .*$`, "m"))?.[0] || "";
    const planned = /a cut away from End frame/.test(head) ? "cut" : /first frame match the image End frame/.test(head) ? "continue" : "?";
    const a = shownAt(events, J - 1), a2 = shownAt(events, J - 2), b = shownAt(events, J), b2 = shownAt(events, J + 1);
    if (!a || !b) continue;
    const across = diff(grabGray(path.join(pub, a.file), a.frame), grabGray(path.join(pub, b.file), b.frame));
    const within = Math.max(diff(grabGray(path.join(pub, a2.file), a2.frame), grabGray(path.join(pub, a.file), a.frame)), diff(grabGray(path.join(pub, b.file), b.frame), grabGray(path.join(pub, b2.file), b2.frame)), 1);
    const jump = across >= 12 && across >= within * 4;
    const abrupt = planned === "continue" && jump;
    rows.push({ n, J, tc: tc(J, cfg.fps), planned, across: r2(across), within: r2(within), abrupt });
    if (abrupt) add.push(J);
  }
  for (const r of rows) console.log(`V${pad2(r.n)}|V${pad2(r.n + 1)} ${r.tc}  ${r.planned.padEnd(8)} jump ${String(r.across).padStart(5)} (motion ${r.within})${r.abrupt ? "  ABRUPT: dissolve" : r.planned === "cut" ? "" : r.across >= 12 ? "  (cut, but planned or unclear)" : ""}`);
  writeJSON(P(cfg, "work", "joins.json"), rows);
  if (flag("--apply")) {
    const keep = (cfg.dissolves || []).filter(d => !d.auto);
    cfg.dissolves = [...keep, ...add.filter(J => !keep.some(d => d.at === J)).map(J => ({ at: J, len: 5, auto: true, note: `abrupt join at ${tc(J, cfg.fps)}` }))];
    saveCfg(cfg);
    console.log(`${add.length} dissolve(s) set in edit.json. Run edl.`);
  } else console.log(`${add.length} abrupt join(s). Add --apply to set 5-frame dissolves.`);
}

// ---------------------------------------------------------------- stills (sheets, preview) through Remotion
function remotionProj(cfg) {
  const p = P(cfg, "remotion");
  if (!fs.existsSync(path.join(p, "stills.mjs"))) die("run scaffold first.");
  // keep the project's helper scripts current with the skill (older runs predate render.mjs)
  for (const f of ["stills.mjs", "render.mjs"]) fs.copyFileSync(path.join(SKILL, "template", f), path.join(p, f));
  for (const f of ["Root.tsx", "Film.tsx", "SyncCheck.tsx"]) fs.copyFileSync(path.join(SKILL, "template", f), path.join(p, "src", f));
  return p;
}
function sheets() {
  const cfg = loadCfg(positional[0]);
  const cu = loadCues(cfg), proj = remotionProj(cfg), fps = cfg.fps;
  const jobs = [];
  if (opt("--range")) {
    const [a, b] = opt("--range").split("-").map(Number);
    const frames = []; for (let f = a; f <= b; f++) frames.push(f);
    jobs.push({ name: `range-${a}-${b}`, frames });
  } else {
    const want = (positional[1] || "").split(",").map(parseVid).filter(Boolean);
    for (const l of cu.lines.filter(x => x.mode === "on" && (!want.length || want.includes(x.clip)))) {
      const set = new Set();
      const on = l.anchors[0].frame, end = l.anchors.at(-1).frame;
      for (let d = -2; d <= 3; d++) set.add(on + d);
      for (const a of l.anchors.filter(x => ["lips close", "held vowel", "pause", "onset"].includes(x.type) && x.frame > on + 3 && x.frame < end - 2).slice(0, 8)) { set.add(a.frame); if (a.type === "lips close" || a.type === "pause") set.add(a.frame + 1); }
      for (let d = -2; d <= 2; d++) set.add(end + d);
      const frames = [...set].filter(f => f >= 0 && f < cu.durationInFrames).sort((x, y) => x - y);
      // six frames per sheet (3 x 2) so a mouth stays readable
      for (let k = 0; k < frames.length; k += 6) jobs.push({ name: `${l.id}-${k / 6 + 1}`, frames: frames.slice(k, k + 6) });
    }
  }
  if (!jobs.length) die("no on-screen lines in those clips (use --range a-b for narration beats).");
  const outDir = P(cfg, "out", "sheets");
  const spec = path.join(outDir, "jobs.json");
  writeJSON(spec, { scale: Number(opt("--scale", "0.5")), jobs: jobs.map(j => ({ ...j, dir: path.join(outDir, j.name) })) });
  const r = spawnSync("node", ["stills.mjs", spec], { cwd: proj, stdio: "inherit" });
  if (r.status !== 0) die("rendering stills failed.");
  for (const j of jobs) {
    const dir = path.join(outDir, j.name), cols = Math.min(3, j.frames.length), rows = Math.ceil(j.frames.length / cols);
    run("ffmpeg", ["-v", "error", "-y", "-framerate", "1", "-i", path.join(dir, "%03d.jpg"), "-vf", `tile=${cols}x${rows}:padding=6:color=white`, "-frames:v", "1", path.join(outDir, `${j.name}.jpg`)]);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`sheet: ${path.relative(REPO, path.join(outDir, `${j.name}.jpg`))} (${j.frames.length} frames: ${j.frames.join(" ")})`);
  }
}
function preview() {
  const cfg = loadCfg(positional[0]);
  const n = parseVid(positional[1]); if (!n) die("usage: preview <slug> V7 [--pad 24]");
  const cu = loadCues(cfg), proj = remotionProj(cfg), padF = Number(opt("--pad", "24"));
  const a = Math.max(0, (n - 1) * cfg.clipFrames - padF), b = Math.min(cu.durationInFrames - 1, n * cfg.clipFrames - 1 + padF);
  const out = P(cfg, "out", "previews", `${vid(n)}-sync.mp4`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = spawnSync("node", ["render.mjs", "SyncCheck", out, "--frames", `${a}-${b}`], { cwd: proj, stdio: "inherit" });
  if (r.status !== 0) die("render failed.");
  console.log(`preview: ${path.relative(REPO, out)} (film frames ${a}-${b}, ${tc(a, cfg.fps)} to ${tc(b, cfg.fps)})`);
}

// ---------------------------------------------------------------- mix
function findStems(dir) {
  if (!dir || !fs.existsSync(dir)) return {};
  const fl = fs.readdirSync(dir).filter(f => f.endsWith(".wav"));
  const pick = re => { const f = fl.find(x => re.test(x)); return f ? path.join(dir, f) : null; };
  return { music: pick(/-music-score\.wav$/), ambience: pick(/-ambience\.wav$/), foley: pick(/-foley\.wav$/), scoreSfx: pick(/-sfx\.wav$/) };
}
function measure(file) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "loudnorm=print_format=json", "-f", "null", "-"], { allowFail: true });
  const j = (r.stderr || "").match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  return j ? JSON.parse(j[0]) : null;
}
function mix() {
  const cfg = loadCfg(positional[0]);
  const cu = loadCues(cfg), m = { music: -8, ambience: -18, foley: -14, scoreSfx: -12, embedded: 0, songMusic: "out", target: -14, tp: -1, ...cfg.mix };
  const dir = P(cfg, "work", "mix"); fs.mkdirSync(dir, { recursive: true });
  const stems = findStems(cfg.score);
  const samples = Math.round(cu.duration * 48000);
  if (!fs.existsSync(P(cfg, "work", "sfx-layer.wav")) && Object.keys(cfg.sfx).some(k => cfg.sfx[k].mode !== "off")) die("run edl first (it builds the embedded SFX layer).");
  for (const [k, f] of Object.entries(stems)) if (f) { const a = audioInfo(f); if (Math.abs(a.duration - cu.duration) > 0.002) die(`${k} stem ${path.basename(f)} is ${a.duration.toFixed(3)} s, master ${cu.duration.toFixed(3)} s: it was not made to this master (pass story-with-song.wav to /flow-music-score).`); }
  if (!stems.music) warn(cfg.score ? `no *-music-score.wav in ${cfg.score}` : "no score yet (edit.json score is null): mixing voice and embedded SFX only.");
  // Music out across each song (the song carries its own accompaniment), with 1.5 s ramps.
  const outExpr = (cu.songs || []).map(s => { const a = r2(s.start - 1.5), b = r2(s.start), c = r2(s.end), d = r2(s.end + 1.5); return `if(lt(t,${a}),1,if(lt(t,${b}),(${b}-t)/1.5,if(lt(t,${c}),0,if(lt(t,${d}),(t-${c})/1.5,1))))`; });
  const songVol = m.songMusic === "out" && outExpr.length ? `,volume='${outExpr.join("*")}':eval=frame` : m.songMusic === "duck" && outExpr.length ? `,volume='0.35+0.65*${outExpr.join("*")}':eval=frame` : "";
  // Each sidechain key reads the master on its own: one asplit feeding several compressors stalls the graph
  // (2026-11-28: the bed went silent after 403 s).
  const inputs = [], parts = [];
  let idx = 0;
  const add = (f) => { inputs.push("-i", f); return idx++; };
  const key = (name) => { const k = add(cfg.master); parts.push(`[${k}:a]aformat=sample_rates=48000:channel_layouts=stereo[${name}]`); };
  const buses = ["[voice]"];
  if (stems.music) { key("k1"); const i = add(stems.music); parts.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${m.music}dB${songVol}[mu]`, `[mu][k1]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=450:knee=3:makeup=1[mud]`); buses.push("[mud]"); }
  if (stems.ambience) { key("k2"); const i = add(stems.ambience); parts.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=80:poles=2,volume=${m.ambience}dB[am]`, `[am][k2]sidechaincompress=threshold=0.03:ratio=2:attack=40:release=600:makeup=1[amd]`); buses.push("[amd]"); }
  if (stems.foley) { const i = add(stems.foley); parts.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${m.foley}dB[fo]`); buses.push("[fo]"); }
  if (stems.scoreSfx) { const i = add(stems.scoreSfx); parts.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${m.scoreSfx}dB[ss]`); buses.push("[ss]"); }
  const sfxF = P(cfg, "work", "sfx-layer.wav");
  if (fs.existsSync(sfxF) && Object.values(cfg.sfx).some(s => s.mode !== "off")) { const i = add(sfxF); parts.push(`[${i}:a]volume=${m.embedded}dB[em]`); buses.push("[em]"); }
  // stage 1: the bed (everything but the voice), for Studio preview and level checks
  const bedBuses = buses.slice(1);
  const pre = P(cfg, "work", "mix", "premix.wav"), bed = P(cfg, "work", "mix", "bed.wav");
  const graph1 = [...parts, bedBuses.length ? `${bedBuses.join("")}amix=inputs=${bedBuses.length}:normalize=0:duration=longest,apad,atrim=end_sample=${samples}[bed]` : `anullsrc=r=48000:cl=stereo,atrim=end_sample=${samples}[bed]`].join(";");
  run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph1, "-map", "[bed]", "-c:a", "pcm_s24le", bed]);
  run("ffmpeg", ["-v", "error", "-y", "-i", cfg.master, "-i", bed, "-filter_complex", `[0:a]aformat=sample_rates=48000:channel_layouts=stereo[v];[v][1:a]amix=inputs=2:normalize=0:duration=first,atrim=end_sample=${samples}[o]`, "-map", "[o]", "-c:a", "pcm_s24le", pre]);
  // stage 2: two-pass loudness to the delivery target
  const ms = measure(pre);
  const outF = P(cfg, "out", `${cfg.slug}-mix.wav`); fs.mkdirSync(path.dirname(outF), { recursive: true });
  run("ffmpeg", ["-v", "error", "-y", "-i", pre, "-af", `loudnorm=I=${m.target}:TP=${m.tp}:LRA=11:measured_I=${ms.input_i}:measured_TP=${ms.input_tp}:measured_LRA=${ms.input_lra}:measured_thresh=${ms.input_thresh}:offset=${ms.target_offset}:linear=true,aresample=48000,atrim=end_sample=${samples}`, "-c:a", "pcm_s24le", outF]);
  // levels while anyone speaks: how far the bed sits under the voice
  const v = envelope(decodeMono(cfg.master, 8000), 8000, 0.4), bd = envelope(decodeMono(bed, 8000), 8000, 0.4);
  const songAt = t => (cu.songs || []).some(s => t >= s.start && t <= s.end);
  const bedSilent = Math.max(...bd) < -70;
  const speechIdx = bedSilent ? [] : [...v.keys()].filter(i => v[i] > -35 && !songAt(i * 0.4));
  const gaps = speechIdx.map(i => v[i] - bd[i]).filter(isFinite).sort((a, b) => a - b);
  const under = gaps.length ? gaps[Math.floor(gaps.length * 0.5)] : null, worst = gaps.length ? gaps[Math.floor(gaps.length * 0.05)] : null;
  const fin = measure(outF);
  const rep = { mix: m, stems, embedded: buses.includes("[em]"), bedUnderVoiceMedianDb: under && r2(under), bedUnderVoiceWorst5pctDb: worst && r2(worst), final: fin && { I: Number(fin.input_i), TP: Number(fin.input_tp), LRA: Number(fin.input_lra) } };
  writeJSON(P(cfg, "work", "mix", "mix.json"), rep);
  linkOrCopy(bed, P(cfg, "remotion", "public", "audio", "bed.wav"));
  console.log(`mix: ${path.relative(REPO, outF)}  (${fin ? `${fin.input_i} LUFS, true peak ${fin.input_tp} dBTP` : "?"})`);
  if (under !== null) console.log(`bed under the voice while anyone speaks: median ${under.toFixed(1)} dB, worst 5% ${worst.toFixed(1)} dB (aim: median 15-20 dB, worst 5% at least 10 dB).`);
  if (under !== null && under < 14) warn("the bed is too close to the voice: lower mix.music (or mix.embedded) in edit.json and run mix again.");
  if (under !== null && under > 24) warn("the bed is very far under the voice: raise mix.music a few dB if the score disappears.");
  console.log("run edl again so Studio previews the new bed.");
}

// ---------------------------------------------------------------- subtitles
// SRT and WebVTT from cues.json: the master's words as written in the script, timed to the master (so to the film).
// Lines split at a clip cut are joined again; captions break at punctuation, at most --lines lines of --chars
// characters and 6 s each; sung lines are marked with a note sign. YouTube reads either file.
function subtitles() {
  const cfg = loadCfg(positional[0]);
  const cu = loadCues(cfg);
  const CH = Number(opt("--chars", "42")), NL = Number(opt("--lines", "2")), MAXD = 6, MIND = 1, LINGER = 0.4;
  const speakers = flag("--speakers");
  // 1. one record per spoken or sung line, joined across clip cuts
  const recs = [];
  for (const l of cu.lines) {
    const prev = recs.at(-1);
    if (prev && l.cont && prev.runsOn && prev.speaker === l.speaker && prev.kind === l.kind) { prev.text += ` ${l.text}`; prev.words.push(...l.words); prev.end = l.end; prev.runsOn = l.runsOn; continue; }
    recs.push({ speaker: l.speaker, kind: l.kind, text: l.text, words: [...l.words], start: l.start, end: l.end, runsOn: l.runsOn });
  }
  // 2. display tokens (with punctuation) timed from the words they hold
  const caps = [];
  for (const r of recs) {
    let wi = 0;
    const toks = r.text.replace(/\s+/g, " ").trim().split(" ").map(t => {
      const n = normWords(t).length, ws = r.words.slice(wi, wi + n); wi += n;
      return { t, start: ws[0]?.start, end: ws.at(-1)?.end };
    });
    toks.forEach((k, i) => { if (k.start === undefined) { const p = toks.slice(0, i).reverse().find(x => x.end !== undefined); k.start = k.end = p ? p.end : r.start; } });
    // 3. greedy chunks: break after punctuation when the chunk is long enough, always before it overflows
    let cur = [];
    const flush = () => { if (cur.length) caps.push({ toks: cur, rec: r }); cur = []; };
    for (const k of toks) {
      const text = [...cur, k].map(x => x.t).join(" ");
      if (cur.length && (text.length > CH * NL || k.end - cur[0].start > MAXD)) {
        // overflow: break after the last punctuation in the chunk when there is one, never mid-phrase
        const p = cur.map(x => /[,;:.!?—–]["”’]?$/.test(x.t)).lastIndexOf(true);
        if (p >= 1 && p < cur.length - 1) { const rest = cur.slice(p + 1); cur = cur.slice(0, p + 1); flush(); cur = rest; } else flush();
      }
      cur.push(k);
      const len = cur.map(x => x.t).join(" ").length;
      if (/[.!?]["”’]?$/.test(k.t) || (/[,;:—–]["”’]?$/.test(k.t) && len > CH * 0.8)) flush();
    }
    flush();
  }
  // 4. times, wrapping, labels
  let lastSpeaker = null;
  const out = caps.map((c, i) => {
    const start = c.toks[0].start, next = caps[i + 1]?.toks[0].start ?? Infinity;
    let end = Math.max(c.toks.at(-1).end + LINGER, start + MIND);
    end = Math.min(end, next - 0.04, cu.duration);
    let text = c.toks.map(x => x.t).join(" ");
    if (speakers && c.rec.kind !== "song" && c.rec.speaker !== "Narrator" && c.rec.speaker !== lastSpeaker) text = `${c.rec.speaker.toUpperCase()}: ${text}`;
    lastSpeaker = c.rec.speaker;
    // wrap into at most NL lines, balanced
    const words = text.split(" "), lines = [];
    if (text.length > CH) {
      let best = null;
      for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(" "), b = words.slice(k).join(" "); const sc = Math.max(a.length, b.length); if (!best || sc < best.sc) best = { sc, a, b }; }
      lines.push(best.a, best.b);
    } else lines.push(text);
    if (c.rec.kind === "song") { lines[0] = `♪ ${lines[0]}`; lines[lines.length - 1] += " ♪"; }
    return { start, end, lines };
  }).filter(c => c.end > c.start);
  const ts = (t, sep) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s2 = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s2).padStart(2, "0")}${sep}${String(ms % 1000).padStart(3, "0")}`; };
  const srt = out.map((c, i) => `${i + 1}\n${ts(c.start, ",")} --> ${ts(c.end, ",")}\n${c.lines.join("\n")}\n`).join("\n");
  const vtt = "WEBVTT\n\n" + out.map(c => `${ts(c.start, ".")} --> ${ts(c.end, ".")}\n${c.lines.join("\n")}\n`).join("\n");
  const base = P(cfg, "out", cfg.slug);
  fs.mkdirSync(path.dirname(base), { recursive: true });
  fs.writeFileSync(`${base}.srt`, srt); fs.writeFileSync(`${base}.vtt`, vtt);
  const long = out.filter(c => c.lines.some(x => x.replace(/♪ | ♪/g, "").length > CH));
  console.log(`subtitles: ${out.length} captions -> ${path.relative(REPO, base)}.srt and .vtt (${CH} chars x ${NL} lines${speakers ? ", speaker names" : ""})`);
  if (long.length) console.log(`note: ${long.length} caption(s) have a line over ${CH} characters (one long word run); check them.`);
}

// ---------------------------------------------------------------- render + qc
function render() {
  const cfg = loadCfg(positional[0]);
  const proj = remotionProj(cfg), cu = loadCues(cfg);
  const mixF = P(cfg, "out", `${cfg.slug}-mix.wav`);
  if (!fs.existsSync(mixF)) die("run mix first.");
  const pic = P(cfg, "out", `${cfg.slug}-picture.mp4`), out = P(cfg, "out", `${cfg.slug}.mp4`);
  // progress every 2% with frames and ETA (render.mjs, Remotion's renderMedia)
  const r = spawnSync("node", ["render.mjs", "Film", pic, "--muted", "--crf", "16"], { cwd: proj, stdio: "inherit" });
  if (r.status !== 0) die("Remotion render failed.");
  run("ffmpeg", ["-v", "error", "-y", "-i", pic, "-i", mixF, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String(cu.durationInFrames / cfg.fps), "-movflags", "+faststart", out]);
  console.log(`film: ${path.relative(REPO, out)}`);
}
function qc() {
  const cfg = loadCfg(positional[0]);
  const cu = loadCues(cfg), out = P(cfg, "out", `${cfg.slug}.mp4`);
  if (!fs.existsSync(out)) die("run render first.");
  const info = probe(out), fin = measure(out), problems = [];
  if (info.video.frames !== cu.durationInFrames) problems.push(`${info.video.frames} frames, expected ${cu.durationInFrames}`);
  if (Math.abs(info.duration - cu.durationInFrames / cfg.fps) > 1 / cfg.fps) problems.push(`duration ${info.duration} s`);
  if (fin && Math.abs(Number(fin.input_i) - (cfg.mix.target ?? -14)) > 1) problems.push(`loudness ${fin.input_i} LUFS`);
  if (fin && Number(fin.input_tp) > (cfg.mix.tp ?? -1) + 0.5) problems.push(`true peak ${fin.input_tp} dBTP`);
  const ref = whisperWords(cfg.master, P(cfg, "work", "master")), got = whisperWords(out, P(cfg, "work", "final"));
  // reference words carry their time as m only, so align() marks just the matched ones
  const al = align(ref.map(r => ({ w: r.w, m: r.start })), got, sameWord), hit = al.filter(x => x.start !== undefined);
  const ratio = hit.length / (ref.length || 1);
  // whisper re-segments the same audio a little differently (sung words, shouts): a few words moving 0.25 s is
  // its jitter, not the film; many is a shifted or masked voice
  const moved = hit.filter(x => Math.abs(x.start - x.m) > 0.25);
  if (ratio < 0.97) problems.push(`only ${(ratio * 100).toFixed(1)}% of the master's heard words are heard in the film: something masks the voice`);
  if (moved.length > Math.max(3, hit.length * 0.02)) problems.push(`${moved.length} words heard more than 0.25 s from the master time: ${moved.slice(0, 8).map(x => `${x.w} ${x.m}s`).join(", ")}`);
  else if (moved.length) console.log(`note: ${moved.length} words re-timed by whisper's jitter (under 2%): ${moved.map(x => `${x.w} ${x.m}s`).join(", ")}`);
  const on = [...new Set(cu.lines.filter(l => l.mode === "on").map(l => vid(l.clip)))];
  const unsigned = on.filter(id => !cfg.accepted[id] && !cfg.regenerate[id]);
  if (unsigned.length) problems.push(`not signed off frame by frame: ${unsigned.join(", ")}`);
  const regen = Object.keys(cfg.regenerate);
  if (regen.length) problems.push(`still to regenerate: ${regen.join(", ")}`);
  const missing = buildEdl(cfg, { bake: false }).events.filter(e => e.kind === "missing").map(e => e.id);
  if (missing.length) problems.push(`missing clips (black): ${missing.join(", ")}`);
  console.log(`film ${path.relative(REPO, out)}: ${info.video.frames} frames, ${info.duration.toFixed(3)} s, ${fin?.input_i} LUFS, TP ${fin?.input_tp} dBTP, ${(ratio * 100).toFixed(1)}% of words heard in place.`);
  problems.forEach(p => console.log(`FAIL: ${p}`));
  if (!problems.length) console.log("QC passed. A whisper check is not a listen: ask the user to watch it once at full speed with sound.");
  writeReport(cfg);
  process.exit(problems.length ? 1 : 0);
}

// ---------------------------------------------------------------- report + status
function writeReport(cfg) {
  const an = fs.existsSync(P(cfg, "work", "analysis.json")) ? readJSON(P(cfg, "work", "analysis.json")) : {};
  const ing = fs.existsSync(P(cfg, "work", "ingest.json")) ? readJSON(P(cfg, "work", "ingest.json")) : {};
  const N = expected(cfg).n, rows = [];
  for (let n = 1; n <= N; n++) {
    const id = vid(n), a = an[id], g = ing[id];
    const decision = cfg.regenerate[id] ? `REGENERATE: ${cfg.regenerate[id]}` : cfg.accepted[id] ? `accepted: ${cfg.accepted[id]}` : cfg.fixes[id] ? `${cfg.fixes[id].segments ? "segments (by hand)" : `move ${JSON.stringify(cfg.fixes[id].move)}`}${cfg.fixes[id].auto ? " (auto)" : ""}` : "";
    const lines = a?.lines?.map(x => `${x.line} ${x.now.median ?? "?"}f ${x.now.class}`).join("; ") || "";
    rows.push(`| ${id} | ${g ? g.source.replace(/\|/g, "/") : "missing"}${g?.problems?.length ? ` (${g.problems.join("; ")})` : ""} | ${lines} | ${(a?.issues || []).join("; ")} | ${cfg.sfx[id]?.mode || "off"} | ${decision} |`);
  }
  const md = [`# Sync report: ${cfg.slug}`, "", `Offsets are in frames at ${cfg.fps} fps, picture minus sound: positive means the mouth moves after the sound (sound early, noticed at 1 frame), negative means before it (sound late, tolerated to about 3 frames). Measured from Flow's own speech, which drives Flow's mouths; the sheets are the final word.`, "",
    "| Clip | Take | On-screen lines (offset, class) | Notes | SFX | Decision |", "| --- | --- | --- | --- | --- | --- |", ...rows, ""];
  fs.writeFileSync(P(cfg, "report.md"), md.join("\n"));
}
function status() {
  const cfg = loadCfg(positional[0]);
  const N = expected(cfg).n;
  const ing = fs.existsSync(P(cfg, "work", "ingest.json")) ? readJSON(P(cfg, "work", "ingest.json")) : {};
  const have = Object.keys(ing).filter(k => k.startsWith("V")).length;
  const steps = [["ingest", have ? `${have}/${N} clips` : ""], ["scaffold", fs.existsSync(P(cfg, "remotion", "stills.mjs")) ? "yes" : ""], ["cues", fs.existsSync(P(cfg, "work", "cues.json")) ? "yes" : ""],
    ["analyze", fs.existsSync(P(cfg, "work", "analysis.json")) ? "yes" : ""], ["edl", fs.existsSync(P(cfg, "work", "edl.json")) ? "yes" : ""], ["score", cfg.score ? path.basename(cfg.score) : ""],
    ["mix", fs.existsSync(P(cfg, "out", `${cfg.slug}-mix.wav`)) ? "yes" : ""], ["render", fs.existsSync(P(cfg, "out", `${cfg.slug}.mp4`)) ? "yes" : ""]];
  for (const [k, v] of steps) console.log(`${k.padEnd(9)} ${v || "-"}`);
  console.log(`fixes ${Object.keys(cfg.fixes).length}, overlays ${cfg.overlays.length}, accepted ${Object.keys(cfg.accepted).length}, regenerate ${Object.keys(cfg.regenerate).join(", ") || "none"}`);
  console.log(`report: ${path.relative(REPO, P(cfg, "report.md"))}`);
}

const cmds = { init, ingest, scaffold, cues, analyze, mouth, sfx, edl, sheets, preview, mix, render, qc, status, subtitles, joins };
if (!cmds[cmd]) { console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").filter(l => l.startsWith("//")).map(l => l.slice(3)).join("\n")); process.exit(cmd ? 1 : 0); }
try { cmds[cmd](); } catch (e) { die(e.message); }
