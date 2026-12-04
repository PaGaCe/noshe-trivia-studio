import type { PresentationSettings } from "./domain";
import type { PresentationScene } from "./presentation-scenes";

export function presentationAudioSource(
  scene: PresentationScene | null,
  mode: PresentationSettings["soundMode"],
  soundUrl: string,
) {
  if (mode === "silent") return "";
  if (mode === "file") return soundUrl;

  return scene ? `/audio/presentaciones/${scene}.mp3` : "";
}
