import type { PresentationSettings } from "./domain";
import { getPresentationScene } from "./presentation-scenes";

export function presentationAudioSource(
  title: string,
  mode: PresentationSettings["soundMode"],
  soundUrl: string,
  mechanicId?: string,
) {
  if (mode === "silent") return "";
  if (mode === "file") return soundUrl;

  const scene = getPresentationScene(title, mechanicId);
  return scene ? `/audio/presentaciones/${scene}.mp3` : "";
}
