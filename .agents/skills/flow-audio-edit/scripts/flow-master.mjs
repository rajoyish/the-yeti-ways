#!/usr/bin/env node
// flow-audio-edit: build an exact-length master WAV from Flow clips' own audio.
// Usage: node .agents/skills/flow-audio-edit/scripts/flow-master.mjs <storyboard.md> --clips <folder> [--out <master.wav>] [--slug <slug>]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const REPO = process.cwd();
const argv = process.argv.slice(2);
const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const positional = argv.filter((a, i) => !a.startsWith("--") && !(argv[i - 1] || "").match(/^--(clips|out|slug)$/));
const die = m => { console.error(`error: ${m}`); process.exit(1); };
const pad2 = n => String(n).padStart(2, "0");
const vid = n => `V${pad2(n)}`;
const repoPath = p => (p && !path.isAbsolute(p) ? path.join(REPO, p) : p);

function run(cmd, args, { allowFail = false } = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0 && !allowFail) throw new Error(`${cmd} ${args.slice(0, 6).join(" ")} ... failed:\n${(r.stderr || "").slice(-1500)}`);
  return r;
}

function parseStoryboard(file) {
  const md = fs.readFileSync(file, "utf8");
  const videos = [...md.matchAll(/^## Video (\d+) - (.+)$/gm)].map(m => ({ n: Number(m[1]), title: m[2].trim() }));
  const head = md.slice(0, md.indexOf("\n## Video ") > 0 ? md.indexOf("\n## Video ") : md.length);
  const aspect = /\b9:16\b/.test(head) ? "9:16" : /\b16:9\b/.test(head) ? "16:9" : (/\b9:16\b/.test(md) ? "9:16" : "16:9");
  return { count: videos.length, videos, aspect };
}

// Pick one take per video using the exact selection rule as lip-sync-edit ingest:
// pinned in edit.json takes, else highest take N, else newest mtime.
function pickTakes(clipsDir, takesPin = {}) {
  const all = fs.readdirSync(clipsDir).filter(f => /\.(mp4|mov|m4v|webm)$/i.test(f) && !f.startsWith("."));
  const groups = new Map();
  const now = Date.now();
  for (const name of all) {
    const f = path.join(clipsDir, name), st = fs.statSync(f);
    const pu = name.match(/\bPick[\s-]?up[\s_-]*0*(\d+)\b/i);
    const vm = !pu && name.match(/\bV(?:ideo)?[\s_-]*0*(\d+)\b/i);
    if (!pu && !vm) continue;
    const id = pu ? `P${Number(pu[1])}` : vid(Number(vm[1]));
    const take = Number((name.match(/take[\s_-]*(\d+)/i) || [])[1] || 1);
    const fresh = now - st.mtimeMs < 15000;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push({ id, name, file: f, take, mtime: st.mtimeMs, fresh });
  }
  const chosen = new Map();
  for (const [id, list] of groups) {
    const pin = takesPin[id];
    let c = pin ? list.find(x => x.name === pin) : null;
    if (pin && !c) console.warn(`warn: ${id}: pinned take "${pin}" not found; using newest.`);
    c = c || [...list].sort((a, b) => b.take - a.take || b.mtime - a.mtime)[0];
    chosen.set(id, { ...c, others: list.filter(x => x !== c).map(x => x.name) });
  }
  return chosen;
}

function probeAudio(file) {
  const r = run("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels,duration_ts,duration", "-of", "json", file]);
  const s = JSON.parse(r.stdout).streams?.[0];
  return s ? { rate: Number(s.sample_rate), channels: Number(s.channels), samples: Number(s.duration_ts || 0), duration: Number(s.duration || 0) } : null;
}

function measureLoudness(file) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "loudnorm=print_format=json", "-f", "null", "-"], { allowFail: true });
  const m = (r.stderr || "").match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  if (!m) return null;
  const j = JSON.parse(m[0]);
  return { i: Number(j.input_i), tp: Number(j.input_tp) };
}

const median = a => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

function main() {
  const sbArg = positional[0];
  const clipsArg = opt("--clips");
  if (!sbArg || !clipsArg) die("usage: node .agents/skills/flow-audio-edit/scripts/flow-master.mjs <storyboard.md> --clips <folder> [--out <master.wav>] [--slug <slug>]");
  const sbFile = repoPath(sbArg);
  const clipsDir = repoPath(clipsArg);
  if (!fs.existsSync(sbFile)) die(`storyboard not found: ${sbArg}`);
  if (!fs.existsSync(clipsDir)) die(`clips folder not found: ${clipsArg}`);

  const sbRel = path.relative(REPO, sbFile);
  const slug = opt("--slug") || path.basename(sbRel).replace(/-storyboard\.md$|\.md$/, "");
  const outFile = repoPath(opt("--out")) || path.join(REPO, "edits", slug, "source", "flow-master.wav");
  const editFile = path.join(REPO, "edits", slug, "edit.json");
  const takesPin = fs.existsSync(editFile) ? (JSON.parse(fs.readFileSync(editFile, "utf8")).takes || {}) : {};

  const sb = parseStoryboard(sbFile);
  if (!sb.count) die(`no "## Video N - Title" sections found in ${sbRel}`);

  const chosen = pickTakes(clipsDir, takesPin);
  const clips = [];
  const missing = [];
  for (let n = 1; n <= sb.count; n++) {
    const id = vid(n);
    const c = chosen.get(id);
    if (!c) { missing.push(id); continue; }
    if (c.fresh) die(`${id}: ${c.name} changed in the last 15 s (still downloading?); wait and retry.`);
    const a = probeAudio(c.file);
    if (!a) die(`${id}: ${c.name} has no audio stream.`);
    const ln = measureLoudness(c.file);
    clips.push({ ...c, audio: a, ln });
  }
  if (missing.length) die(`missing clip(s) in ${clipsArg}: ${missing.join(", ")}`);

  // Halve per-clip loudness jumps by pulling each clip halfway toward the film's median LUFS
  // (keeping louder/quieter clips in the same order, clamped against clipping).
  const validI = clips.map(c => c.ln?.i).filter(isFinite);
  const targetRef = validI.length ? median(validI) : -26;
  const CLIP_SAMPLES = 480000; // 10.000 s at 48 kHz
  // Crossfades. Flow's audio is 9.980 s with a ~50 ms silent head, so butting clips together gives a hard stop and
  // a hard start at every join. There is no sound past a clip's end, so each clip (but the last) is extended by its
  // own last XF seconds played backwards (it continues the same music and room tone) and faded out over
  // PRE + XF; the next clip fades in over XF from its own start. Every clip still starts at exactly (N-1) x 10.000 s,
  // so sound stays in sync with the picture. The last clip fades out over END at the end of the film.
  const SR = 48000, XF = Math.round(0.30 * SR), PRE = Math.round(0.10 * SR), END = Math.round(0.40 * SR);
  const inputs = [];
  const filters = [];
  const mixLabels = [];
  clips.forEach((c, i) => {
    const rawGain = c.ln && isFinite(c.ln.i) ? 0.5 * (targetRef - c.ln.i) : 0;
    const gain = c.ln && isFinite(c.ln.tp) ? Math.min(rawGain, -0.3 - c.ln.tp) : rawGain;
    const newI = c.ln && isFinite(c.ln.i) ? c.ln.i + gain : null;
    console.log(`${c.id}: ${c.name}${c.others.length ? ` (chosen over ${c.others.join(", ")})` : ""} | ${c.ln ? `${c.ln.i.toFixed(2)} -> ${newI.toFixed(2)} LUFS (${gain >= 0 ? "+" : ""}${gain.toFixed(2)} dB)` : "0 dB"}`);
    const len = Math.min(Math.round(c.audio.duration * SR), CLIP_SAMPLES);
    const first = i === 0, last = i === clips.length - 1;
    inputs.push("-i", c.file);
    const base = `[${i}:a]aresample=${SR},aformat=sample_rates=${SR}:channel_layouts=stereo,atrim=end_sample=${len},asetpts=N/SR/TB,volume=${gain.toFixed(3)}dB`;
    const fadeIn = first ? "" : `,afade=t=in:start_sample=0:nb_samples=${XF}:curve=qsin`;
    const place = `,adelay=delays=${i * CLIP_SAMPLES}S:all=1[a${i}]`;
    if (last) {
      filters.push(`${base}${fadeIn},afade=t=out:start_sample=${len - END}:nb_samples=${END}:curve=qsin${place}`);
    } else {
      filters.push(`${base},asplit=2[m${i}][t${i}]`);
      filters.push(`[t${i}]atrim=start_sample=${len - XF},asetpts=N/SR/TB,areverse[r${i}]`);
      filters.push(`[m${i}][r${i}]concat=n=2:v=0:a=1${fadeIn},afade=t=out:start_sample=${len - PRE}:nb_samples=${PRE + XF}:curve=qsin${place}`);
    }
    mixLabels.push(`[a${i}]`);
  });
  const total = clips.length * CLIP_SAMPLES;
  filters.push(`${mixLabels.join("")}amix=inputs=${clips.length}:normalize=0:duration=longest,apad=whole_len=${total},atrim=end_sample=${total}[out]`);

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", filters.join(";"), "-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", outFile]);

  const expectedSamples = clips.length * CLIP_SAMPLES;
  const expectedDur = clips.length * 10;
  const info = probeAudio(outFile);
  if (!info || info.samples !== expectedSamples || info.rate !== 48000 || info.channels !== 2 || Math.abs(info.duration - expectedDur) > 0.0005) {
    die(`master length check failed: got ${info?.duration?.toFixed(3) ?? "?"} s (${info?.samples ?? "?"} samples), expected ${expectedDur.toFixed(3)} s (${expectedSamples} samples).`);
  }

  const dims = sb.aspect === "9:16" ? "1080x1920" : "1920x1080";
  console.log(`\nflow-master: ${path.relative(REPO, outFile)} (${info.duration.toFixed(3)} s, ${info.samples} samples, ${info.rate} Hz, ${info.channels} ch — exact ${clips.length} x 10.000 s)`);
  console.log(`aspect: ${sb.aspect} (${dims})`);
}

try { main(); } catch (e) { die(e.message); }
