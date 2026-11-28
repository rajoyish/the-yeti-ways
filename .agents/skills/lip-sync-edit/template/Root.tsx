import React from "react";
import { Composition } from "remotion";
import { edl, Film } from "./Film";
import { SyncCheck } from "./SyncCheck";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={Math.max(1, edl.durationInFrames)} fps={edl.fps} width={edl.width} height={edl.height} />
    <Composition id="SyncCheck" component={SyncCheck} durationInFrames={Math.max(1, edl.durationInFrames)} fps={edl.fps} width={edl.width} height={edl.height} />
  </>
);
