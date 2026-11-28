// Shared helpers for lip-sync-edit: ffmpeg/ffprobe, audio envelopes, whisper.cpp word times, word alignment.
// No npm packages: Node 18+, ffmpeg/ffprobe and whisper-cli on PATH.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

export const r2 = x => Math.round(x * 100) / 100;
export const r3 = x => Math.round(x * 1000) / 1000;

export function run(cmd, args, { input, allowFail = false, maxBuffer = 1 << 30, encoding = "utf8", env } = {}) {
  const r = spawnSync(cmd, args, { input, maxBuffer, encoding, ...(env ? { env } : {}) });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0 && !allowFail) throw new Error(`${cmd} ${args.slice(0, 6).join(" ")} ... failed:\n${(r.stderr || "").toString().slice(-1500)}`);
  return r;
}

export function which(cmd) {
  const r = spawnSync(process.platform === "win32" ? "where" : "sh", process.platform === "win32" ? [cmd] : ["-c", `command -v "${cmd}"`], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim().split(/\r?\n/)[0] : "";
}

/** Streams, frame count, frame rate, size, duration, audio. */
export function probe(file) {
  const r = run("ffprobe", ["-v", "error", "-count_packets", "-show_entries",
    "stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_packets,sample_rate,channels:format=duration",
    "-of", "json", file]);
  const j = JSON.parse(r.stdout);
  const v = (j.streams || []).find(s => s.codec_type === "video");
  const a = (j.streams || []).find(s => s.codec_type === "audio");
  const fr = s => { const [n, d] = String(s || "0/1").split("/").map(Number); return d ? n / d : 0; };
  return {
    duration: Number(j.format?.duration || 0),
    video: v ? { codec: v.codec_name, width: v.width, height: v.height, fps: fr(v.r_frame_rate), avgFps: fr(v.avg_frame_rate), frames: Number(v.nb_read_packets || 0) } : null,
    audio: a ? { codec: a.codec_name, rate: Number(a.sample_rate), channels: a.channels } : null,
  };
}

export function audioInfo(file) {
  const r = run("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels:stream=duration_ts,duration", "-of", "json", file]);
  const s = JSON.parse(r.stdout).streams[0];
  return { rate: Number(s.sample_rate), channels: s.channels, duration: Number(s.duration), samples: Number(s.duration_ts) };
}

/** Mono float samples at `rate` (whole file, or a window). */
export function decodeMono(file, rate = 16000, { start, dur } = {}) {
  const args = ["-v", "error"];
  if (start !== undefined) args.push("-ss", String(Math.max(0, start)));
  args.push("-i", file);
  if (dur !== undefined) args.push("-t", String(dur));
  args.push("-vn", "-ac", "1", "-ar", String(rate), "-f", "f32le", "-");
  const r = run("ffmpeg", args, { encoding: "buffer" });
  const b = r.stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

/** RMS envelope in dBFS, one value per `hop` seconds. */
export function envelope(samples, rate, hop = 0.005) {
  const n = Math.max(1, Math.round(rate * hop)), out = new Float32Array(Math.floor(samples.length / n));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let k = i * n; k < (i + 1) * n; k++) s += samples[k] * samples[k];
    out[i] = 10 * Math.log10(s / n + 1e-12);
  }
  return out;
}

/** Envelope value at time t (seconds). */
export const envAt = (env, hop, t) => env[Math.max(0, Math.min(env.length - 1, Math.floor(t / hop)))];

/**
 * Snap a rough onset to the frame where the sound really starts: the first point in [t-back, t+fwd] where the
 * level rises above max(floor, localPeak - 30 dB) and stays there for 30 ms, after a quieter stretch.
 */
export function snapOnset(env, hop, t, { back = 0.25, fwd = 0.2, rise = 30, floor = -55 } = {}) {
  const i0 = Math.max(0, Math.floor((t - back) / hop)), i1 = Math.min(env.length - 1, Math.ceil((t + fwd + 0.3) / hop));
  let peak = -120;
  for (let i = i0; i <= i1; i++) peak = Math.max(peak, env[i]);
  const thr = Math.max(floor, peak - rise), hold = Math.max(1, Math.round(0.03 / hop));
  const iEnd = Math.min(env.length - 1, Math.ceil((t + fwd) / hop));
  for (let i = i0; i <= iEnd; i++) {
    if (env[i] < thr) continue;
    let ok = true;
    for (let k = 1; k < hold && i + k < env.length; k++) if (env[i + k] < thr) { ok = false; break; }
    if (ok) return { t: i * hop, moved: i * hop - t, thr };
  }
  return { t, moved: 0, thr };
}

/** Snap a rough line end to where the level falls below the threshold for 60 ms. */
export function snapEnd(env, hop, t, { back = 0.3, fwd = 0.3, rise = 30, floor = -55 } = {}) {
  const i0 = Math.max(0, Math.floor((t - back - 0.5) / hop)), i1 = Math.min(env.length - 1, Math.ceil((t + fwd) / hop));
  let peak = -120;
  for (let i = i0; i <= i1; i++) peak = Math.max(peak, env[i]);
  const thr = Math.max(floor, peak - rise), hold = Math.max(1, Math.round(0.06 / hop));
  for (let i = Math.max(0, Math.floor((t - back) / hop)); i <= i1; i++) {
    let quiet = true;
    for (let k = 0; k < hold && i + k < env.length; k++) if (env[i + k] >= thr) { quiet = false; break; }
    if (quiet) return { t: i * hop, moved: i * hop - t };
  }
  return { t, moved: 0 };
}

// ---- whisper.cpp ----
export function whisperSetup() {
  const cli = process.env.WHISPER_CLI || which("whisper-cli") || "/opt/homebrew/bin/whisper-cli";
  const model = process.env.WHISPER_MODEL || path.join(os.homedir(), ".cache/whisper-cpp/ggml-medium.en.bin");
  if (!fs.existsSync(cli) && !which(cli)) throw new Error("whisper-cli not found (macOS: brew install whisper-cpp).");
  if (!fs.existsSync(model)) throw new Error(`No whisper model at ${model} (sh .agents/skills/record-story/scripts/setup-whisper.sh).`);
  return { cli, model };
}

export const normWords = s => (String(s).toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) || []).map(w => w.replace(/^'+|'+$/g, "")).filter(Boolean);

/**
 * Word times of an audio file: [{ w, start, end }] in seconds of that file. Cached as <cacheBase>.words.json.
 * Full JSON with DTW token times (as song-lines.mjs: one-word segments fold intros into the first word).
 */
export function whisperWords(audioFile, cacheBase, { prompt = "" } = {}) {
  const cache = `${cacheBase}.words.json`;
  if (fs.existsSync(cache) && fs.statSync(cache).mtimeMs > fs.statSync(audioFile).mtimeMs) return JSON.parse(fs.readFileSync(cache, "utf8"));
  const { cli, model } = whisperSetup();
  fs.mkdirSync(path.dirname(cacheBase), { recursive: true });
  const wav = `${cacheBase}.16k.wav`;
  run("ffmpeg", ["-v", "error", "-y", "-i", audioFile, "-vn", "-ar", "16000", "-ac", "1", wav]);
  const preset = (path.basename(model).match(/ggml-(.+?)\.bin$/) || [])[1];
  const dtw = preset && /^(tiny|base|small|medium|large-v[123])(\.en)?$/.test(preset) ? ["--dtw", preset, "-nfa"] : [];
  const args = ["-m", model, "-f", wav, "-ojf", "-of", cacheBase, "-np", ...dtw];
  if (prompt) args.push("--prompt", prompt);
  run(cli, args, { maxBuffer: 1 << 28 });
  const segs = JSON.parse(fs.readFileSync(`${cacheBase}.json`, "utf8")).transcription || [];
  const hyp = [];
  for (const s of segs) {
    if (/^\s*[([].*[)\]]\s*$/.test(s.text)) continue;
    let cur = null;
    for (const t of s.tokens || []) {
      if (/^\[_/.test(t.text)) continue;
      const from = t.t_dtw >= 0 ? t.t_dtw / 100 : t.offsets.from / 1000, to = t.offsets.to / 1000;
      if (/^\s/.test(t.text) || !cur) { if (cur) hyp.push(cur); cur = { raw: t.text, start: from, end: to }; }
      else { cur.raw += t.text; cur.end = to; }
    }
    if (cur) hyp.push(cur);
  }
  if (dtw.length) hyp.forEach((h, i) => { const nx = hyp[i + 1]; h.end = nx && nx.start > h.start ? Math.min(nx.start, h.start + 1.5) : h.start + 0.6; });
  const words = hyp.flatMap(h => normWords(h.raw).map(w => ({ w, start: r3(h.start), end: r3(h.end) })));
  fs.writeFileSync(cache, JSON.stringify(words));
  fs.rmSync(wav, { force: true });
  return words;
}

/** LCS alignment of reference words to heard words. Returns ref with start/end where matched. */
export function align(ref, hyp, same = (a, b) => a === b) {
  const n = ref.length, m = hyp.length, W = m + 1, L = new Uint32Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i * W + j] = same(ref[i].w, hyp[j].w) ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
  const out = ref.map(r => ({ ...r }));
  for (let i = 0, j = 0; i < n && j < m;) {
    if (same(ref[i].w, hyp[j].w)) { out[i].start = hyp[j].start; out[i].end = hyp[j].end; out[i].hyp = j; i++; j++; }
    else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++; else j++;
  }
  return out;
}

/** Loose word match: same word, or a short edit distance for names and sound words ("mili"/"millie"). */
export function sameWord(a, b) {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  const d = lev(a, b);
  return d <= (Math.max(a.length, b.length) >= 7 ? 2 : 1);
}
function lev(a, b) {
  const p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = p[0]; p[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return p[b.length];
}

/** Least-squares line y = a + b x. */
export function fitLine(xs, ys) {
  const n = xs.length;
  if (n < 2) return { a: ys[0] ?? 0, b: 0, resid: 0 };
  const mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  const b = sxx ? sxy / sxx : 0, a = my - b * mx;
  const resid = Math.sqrt(xs.reduce((s, x, i) => s + (ys[i] - (a + b * x)) ** 2, 0) / n);
  return { a, b, resid };
}

export const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };

/** Timecode h:mm:ss:ff. */
export function tc(frame, fps) {
  const f = Math.round(frame), ff = f % fps, s = Math.floor(f / fps);
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(ff).padStart(2, "0")}`;
}

export const readJSON = f => JSON.parse(fs.readFileSync(f, "utf8"));
export const writeJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + "\n"); };
export const isNewer = (a, b) => fs.existsSync(a) && fs.existsSync(b) && fs.statSync(a).mtimeMs >= fs.statSync(b).mtimeMs;
