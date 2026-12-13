import type { Round, VideoSegment } from "./model";

export function projectVideo(clip: NonNullable<Round["video"]>, segment: VideoSegment) {
  const { durationMs, width, height } = clip[segment];
  return { segment, durationMs, width, height };
}
