// lip-sync-edit: render SyncCheck stills for contact sheets with one bundle and one browser.
// Usage (from the Remotion project): node stills.mjs <jobs.json>
//   jobs.json: { "scale": 0.4, "jobs": [{ "name": "V07.2", "dir": "/abs/dir", "frames": [101, 102] }] }
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const entry = ["src/index.ts", "src/index.tsx"].map((f) => path.resolve(f)).find((f) => fs.existsSync(f));
const serveUrl = await bundle({ entryPoint: entry });
const browser = await openBrowser("chrome");
try {
  const composition = await selectComposition({ serveUrl, id: "SyncCheck", puppeteerInstance: browser });
  let k = 0;
  const total = spec.jobs.reduce((s, j) => s + j.frames.length, 0);
  for (const job of spec.jobs) {
    fs.mkdirSync(job.dir, { recursive: true });
    for (const [i, frame] of job.frames.entries()) {
      await renderStill({ composition, serveUrl, frame, output: path.join(job.dir, `${String(i).padStart(3, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 85, scale: spec.scale || 0.4, puppeteerInstance: browser });
      if (++k % 20 === 0) console.log(`  ${k}/${total} stills`);
    }
  }
} finally {
  await browser.close({ silent: true });
}
