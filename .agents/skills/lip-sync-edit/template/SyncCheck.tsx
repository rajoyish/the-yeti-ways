// lip-sync-edit: the film with a sync overlay, for stepping frame by frame in Remotion Studio (arrow keys) and for
// the labelled contact sheets. Shows the film frame and timecode, which clip and source frame is on screen, the
// master's words with the current one lit, the anchor frames of every on-screen line, a strip of the master's level
// around the playhead, and a zoomed inset of the speaking mouth when edit.json `boxes` has one for the clip or line.
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { edl, Picture, Sound } from "./Film";
import cuesJson from "./cues.json";

type Word = { w: string; start: number; end: number; estimated?: boolean };
type Anchor = { type: string; frame: number; word?: string };
type Line = { id: string; clip: number; kind: string; speaker: string; mode: "on" | "off"; text: string; start: number; end: number; words: Word[]; anchors?: Anchor[] };
const cues = cuesJson as unknown as { fps: number; lines: Line[]; env: number[] };

const font = "Helvetica, Arial, sans-serif";
const shadow = "0 2px 6px rgba(0,0,0,0.85)"; // drop shadow only, never a stroke
const tc = (f: number, fps: number) => {
  const s = Math.floor(f / fps);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}:${String(f % fps).padStart(2, "0")}`;
};
const anchorColour: Record<string, string> = { onset: "#38e07b", continues: "#38e07b", "lips close": "#4aa8ff", "lips open": "#9ad0ff", "held vowel": "#ffb020", "mouth closes": "#ff5c5c", "runs on": "#ff5c5c", pause: "#ff8f8f" };

const Inset: React.FC<{ frame: number }> = ({ frame }) => {
  const line = cues.lines.find((l) => l.mode === "on" && frame >= Math.round(l.start * cues.fps) - 12 && frame <= Math.round(l.end * cues.fps) + 12);
  const ev = [...edl.events].reverse().find((e) => e.kind !== "missing" && frame >= e.at && frame < e.at + e.len);
  if (!ev || !line) return null;
  const box = edl.boxes[line.id] || edl.boxes[ev.clip];
  if (!box) return null;
  const [bx, by, bw, bh] = box, W = 560, H = Math.round((W * bh) / bw), s = W / bw;
  return (
    <div style={{ position: "absolute", right: 24, top: 24, width: W, height: H, overflow: "hidden", border: "3px solid white", borderRadius: 8, boxShadow: shadow }}>
      {edl.events.filter((e) => e.kind !== "missing").map((e) => (
        <Sequence key={e.id} from={e.at} durationInFrames={e.len} layout="none">
          <div style={{ position: "absolute", left: -bx * s, top: -by * s, width: edl.width * s, height: edl.height * s }}>
            <OffthreadVideo src={staticFile(e.file!)} trimBefore={e.in || undefined} muted style={{ width: "100%", height: "100%" }} />
          </div>
        </Sequence>
      ))}
    </div>
  );
};

export const SyncCheck: React.FC = () => {
  const f = useCurrentFrame();
  const fps = cues.fps, t = f / fps;
  const ev = [...edl.events].reverse().find((e) => f >= e.at && f < e.at + e.len);
  const srcFrame = ev && ev.src ? Math.round(ev.src[0] + (f - ev.at) * (ev.rate || 1)) : ev ? (ev.in || 0) + (f - ev.at) : null;
  const line = cues.lines.find((l) => t >= l.start - 0.25 && t <= l.end + 0.25);
  const anchors = cues.lines.filter((l) => l.mode === "on").flatMap((l) => (l.anchors || []).map((a) => ({ ...a, line: l.id })));
  const here = anchors.filter((a) => Math.abs(a.frame - f) <= 2);
  const strip = 72, half = strip / 2;
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Picture slate />
      <Sound />
      <Inset frame={f} />
      <div style={{ position: "absolute", left: 24, top: 20, color: "white", fontFamily: font, fontSize: 34, textShadow: shadow, lineHeight: 1.25 }}>
        <div style={{ fontSize: 46, fontWeight: 700 }}>F {f} · {tc(f, fps)}</div>
        <div>{ev ? `${ev.clip}${ev.kind === "overlay" ? " (overlay)" : ""} src ${srcFrame}${ev.rate && ev.rate !== 1 ? ` · ${(ev.rate * 100).toFixed(1)}%` : ""}` : "-"}</div>
        <div>clip {Math.floor(f / edl.clipFrames) + 1} · local {f % edl.clipFrames}</div>
      </div>
      {here.length ? (
        <div style={{ position: "absolute", left: 24, top: 190, display: "flex", flexDirection: "column", gap: 8 }}>
          {here.map((a, i) => (
            <div key={i} style={{ background: a.frame === f ? anchorColour[a.type] || "white" : "rgba(0,0,0,0.55)", color: a.frame === f ? "black" : anchorColour[a.type] || "white", fontFamily: font, fontSize: 34, fontWeight: 700, padding: "6px 14px", borderRadius: 8 }}>
              {a.frame === f ? "▶ " : `${a.frame > f ? "in" : ""} ${Math.abs(a.frame - f)}f ${a.frame < f ? "ago" : ""} · `}{a.type.toUpperCase()} “{a.word}” {a.line}
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, textAlign: "center", fontFamily: font, fontSize: 44, textShadow: shadow, padding: "0 80px" }}>
        {line ? (
          <>
            <div style={{ fontSize: 30, color: line.mode === "on" ? "#38e07b" : "#9ab4ff", marginBottom: 6 }}>
              {line.id} · {line.speaker} · {line.mode === "on" ? "ON SCREEN: mouth must move" : "OFF SCREEN: mouths closed"} · {line.kind}
            </div>
            <div>
              {line.words.map((w, i) => (
                <span key={i} style={{ color: t >= w.start && t < Math.max(w.end, w.start + 0.08) ? "#ffd84a" : t >= w.end ? "white" : "rgba(255,255,255,0.45)", fontStyle: w.estimated ? "italic" : "normal" }}>
                  {w.w}{" "}
                </span>
              ))}
            </div>
          </>
        ) : null}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 20, height: 110, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 2 }}>
        {Array.from({ length: strip + 1 }, (_, i) => {
          const g = f - half + i, db = cues.env[g] ?? -90, h = Math.max(2, Math.min(100, (db + 60) * 1.7));
          const onA = anchors.some((a) => a.frame === g);
          return <div key={i} style={{ width: 20, height: h, background: g === f ? "#ffd84a" : onA ? "#38e07b" : "rgba(255,255,255,0.55)" }} />;
        })}
      </div>
    </AbsoluteFill>
  );
};
