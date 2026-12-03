import type { PresentationSettings } from "./domain";
import { getPresentationScene } from "./presentation-scenes";

export function presentationAudioSource(
  title: string,
  mode: PresentationSettings["soundMode"],
  soundUrl: string,
) {
  if (mode === "silent") return "";
  if (mode === "file") return soundUrl;

  const scene = getPresentationScene(title);
  return scene ? `/audio/presentaciones/${scene}.mp3` : "";
}
