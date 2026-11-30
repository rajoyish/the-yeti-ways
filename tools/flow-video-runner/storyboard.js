// Flow Video Runner: read a cinematic-clips / storyboard-60s storyboard into generation jobs.
// A classic script so the side panel can load it with <script> and Node can load it with vm
// (.agents/skills/flow-videos/scripts/make-runner.mjs).
//
//   parseStoryboard(markdown) -> { title, film, aspect, videos: [{ n, title, name, images, prompt, endFrame }] }
//
// name:     the video's collection name, "Video 3 - The Crumbling Wall".
// images:   the images its Images: line attaches, in order ("End frame V2", "Plate - Glacier River").
// prompt:   the Agent prompt: block's text, word for word.
// endFrame: the name its approved clip's end frame is saved under, when a later video opens on it.
(function (root) {
  function parseStoryboard(md) {
    md = md.replace(/\r\n/g, "\n");
    const head = (md.match(/^#\s+(.+)$/m) || [])[1] || "";
    const film = head.replace(/\s+\d+\s*s\s+Storyboard\b.*$/i, "").replace(/\s+Storyboard\b.*$/i, "").trim();
    const aspect = /Vertical 9:16 video/.test(md) ? "9:16" : /Horizontal 16:9 video/.test(md) ? "16:9" : null;
    const videos = [];
    const re = /^## (Video|Pick-up) (\d+) - (.+)$/gm;
    const heads = [...md.matchAll(re)];
    heads.forEach((h, i) => {
      const body = md.slice(h.index, i + 1 < heads.length ? heads[i + 1].index : md.length);
      const imagesLine = (body.match(/^Images:(.*)$/m) || [])[1] || "";
      // The names attached in the prompt box: every `backticked` name before "in the prompt box".
      const attachPart = imagesLine.split(/in the prompt box/i)[0];
      const images = [...attachPart.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
      const pm = body.match(/Agent prompt:\s*\n+```text\n([\s\S]*?)\n```/);
      if (!pm) return;
      videos.push({
        kind: h[1] === "Video" ? "video" : "pickup",
        n: Number(h[2]),
        title: h[3].trim(),
        name: `${h[1]} ${h[2]} - ${h[3].trim()}`,
        images,
        prompt: pm[1].trim(),
        cast: ((pm[1].match(/^Cast:.*$/m) || [""])[0].match(/@[A-Z][\w'’-]*(?: [A-Z][\w'’-]*)*/g) || []).map((s) => s.slice(1)),
      });
    });
    // A video whose end frame a later video opens on.
    for (const v of videos) {
      const want = `End frame V${v.n}`;
      if (v.kind === "video" && videos.some((o) => o.images.includes(want))) v.endFrame = want;
    }
    return { title: head.trim(), film, aspect, videos };
  }
  root.parseStoryboard = parseStoryboard;
  if (typeof module !== "undefined" && module.exports) module.exports = { parseStoryboard };
})(typeof globalThis !== "undefined" ? globalThis : this);
