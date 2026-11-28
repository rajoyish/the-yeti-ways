// lip-sync-edit: render a composition with a progress line every 2% (readable in a terminal and in captured logs).
// Usage (from the Remotion project): node render.mjs <Film|SyncCheck> <out.mp4> [--frames a-b] [--muted] [--crf 16]
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const [id, out, ...rest] = process.argv.slice(2);
const opt = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };
const frames = opt("--frames")?.split("-").map(Number);
const entry = ["src/index.ts", "src/index.tsx"].map((f) => path.resolve(f)).find((f) => fs.existsSync(f));
const t0 = Date.now();
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
console.log(`bundling ${id} ...`);
const serveUrl = await bundle({ entryPoint: entry });
const composition = await selectComposition({ serveUrl, id });
const total = frames ? frames[1] - frames[0] + 1 : composition.durationInFrames;
let last = -1;
await renderMedia({
  composition, serveUrl, codec: "h264", outputLocation: path.resolve(out),
  crf: Number(opt("--crf") || 16), muted: rest.includes("--muted"),
  ...(frames ? { frameRange: [frames[0], frames[1]] } : {}),
  onProgress: ({ progress, renderedFrames, encodedFrames, stitchStage }) => {
    const pct = Math.floor(progress * 100);
    if (pct < last + 2 && pct !== 100) return;
    last = pct;
    const el = (Date.now() - t0) / 1000, eta = progress > 0.02 ? el / progress - el : NaN;
    console.log(`render ${id} ${String(pct).padStart(3)}%  frames ${renderedFrames}/${total} rendered, ${encodedFrames} encoded${stitchStage === "muxing" ? ", muxing" : ""}  elapsed ${mmss(el)}${isFinite(eta) ? `  eta ${mmss(eta)}` : ""}`);
  },
});
console.log(`done: ${out} in ${mmss((Date.now() - t0) / 1000)}`);
