import { WHAT_NEXT_OPTIONS, type WhatNextOptions } from "@/lib/domain";
import clips from "./media/commons-cc0-video.json";
import type { Round, VideoSegment } from "./model";

export function licensedVideoId(id: string) {
  return "commons-video-" + id;
}

export const licensedVideos = clips;

export function buildLicensedVideo(
  clip: typeof clips[number], shuffle: (values: string[]) => string[],
): Pick<Round, "public" | "solution" | "explanation" | "factId" | "source" | "video"> {
  const answers = shuffle([clip.correct, ...clip.alternatives]);
  const options = Object.fromEntries(WHAT_NEXT_OPTIONS.map((letter, index) => [letter, answers[index]])) as WhatNextOptions;
  return {
    public: { question: clip.question, options },
    solution: WHAT_NEXT_OPTIONS[answers.indexOf(clip.correct)],
    explanation: clip.explanation,
    factId: licensedVideoId(clip.id),
    source: {
      name: "Wikimedia Commons · Ficha del vídeo",
      url: clip.sourceUrl,
      author: clip.author,
      license: { name: "CC0 1.0", url: clip.licenseUrl },
    },
    video: { preview: clip.preview, reveal: clip.reveal },
  };
}

export function projectVideo(clip: NonNullable<Round["video"]>, segment: VideoSegment) {
  const { durationMs, width, height } = clip[segment];
  return { segment, durationMs, width, height };
}
