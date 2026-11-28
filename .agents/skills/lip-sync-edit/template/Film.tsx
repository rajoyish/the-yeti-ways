// lip-sync-edit: the film's picture from edl.json (written by `edit.mjs edl`), and its preview sound.
// Every event is one stretch of one clip at rate 1: retimed stretches arrive pre-baked in public/warp/.
import React from "react";
import { AbsoluteFill, Audio, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import edlJson from "./edl.json";

export const edl = edlJson as unknown as {
  fps: number; width: number; height: number; durationInFrames: number; clipFrames: number;
  audio: { master?: string | null; sfx?: string | null; bed?: string | null };
  boxes: Record<string, number[]>;
  zooms?: { from: number; to: number; scale: number; scale2: number; x: number; y: number; x2: number; y2: number }[];
  dissolves?: { at: number; len: number; file: string; frame: number }[];
  events: { id: string; kind: "clip" | "overlay" | "missing"; clip: string; file?: string; in?: number; at: number; len: number; rate?: number; src?: number[] }[];
};

/** A zoom from edit.json `zooms` (film frames from..to, end exclusive): scales the picture about (x, y), 0-1 of the
 * frame, to crop out an edge (a hard cut in and out, like a punch-in). */
const Zoom: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const z = (edl.zooms || []).find((q) => f >= q.from && f < q.to);
  // scale2 / x2 / y2: a slow push or drift across the range (a reframe that does not look frozen)
  const p = z ? (f - z.from) / Math.max(1, z.to - z.from - 1) : 0;
  const lerp = (a: number, b: number) => a + (b - a) * p;
  return (
    <AbsoluteFill style={z ? { transform: `scale(${lerp(z.scale, z.scale2 ?? z.scale)})`, transformOrigin: `${lerp(z.x, z.x2 ?? z.x) * 100}% ${lerp(z.y, z.y2 ?? z.y) * 100}%` } : undefined}>
      {children}
    </AbsoluteFill>
  );
};

/** A dissolve over an abrupt join: the outgoing clip's last frame, held, fades out over the incoming clip. Flow clips
 * have no frames past their end, so the held frame stands in for the outgoing side. */
const DissolveLayer: React.FC<{ file: string; frame: number; len: number }> = ({ file, frame, len }) => {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [0, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity }}>
      <Freeze frame={frame}>
        <OffthreadVideo src={staticFile(file)} muted style={{ width: "100%", height: "100%" }} />
      </Freeze>
    </AbsoluteFill>
  );
};

export const Picture: React.FC<{ slate?: boolean }> = ({ slate }) => (
  <Zoom>
    {edl.events.map((e) =>
      e.kind === "missing" ? (
        <Sequence key={e.id} from={e.at} durationInFrames={e.len}>
          <AbsoluteFill style={{ background: slate ? "#2a0d0d" : "black", color: "white", justifyContent: "center", alignItems: "center", fontFamily: "Helvetica, Arial, sans-serif", fontSize: 72 }}>
            {slate ? `${e.clip} missing` : null}
          </AbsoluteFill>
        </Sequence>
      ) : (
        <Sequence key={e.id} from={e.at} durationInFrames={e.len}>
          <OffthreadVideo src={staticFile(e.file!)} trimBefore={e.in || undefined} muted style={{ width: "100%", height: "100%" }} />
        </Sequence>
      ),
    )}
    {(edl.dissolves || []).map((d) => (
      <Sequence key={`d${d.at}`} from={d.at} durationInFrames={d.len}>
        <DissolveLayer file={d.file} frame={d.frame} len={d.len} />
      </Sequence>
    ))}
  </Zoom>
);

/** Preview sound: the master, the embedded SFX layer, and the score bed once `mix` has made it. The final film's
 * sound is the ffmpeg mix (`edit.mjs mix`), muxed onto a muted render. */
export const Sound: React.FC = () => (
  <>
    {edl.audio.master ? <Audio src={staticFile(edl.audio.master)} /> : null}
    {edl.audio.sfx ? <Audio src={staticFile(edl.audio.sfx)} /> : null}
    {edl.audio.bed ? <Audio src={staticFile(edl.audio.bed)} /> : null}
  </>
);

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: "black" }}>
    <Picture />
    <Sound />
  </AbsoluteFill>
);
