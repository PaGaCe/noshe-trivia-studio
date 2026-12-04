import type { PresentationSettings } from "./domain";
import { getPresentationScene, type PresentationScene } from "./presentation-scenes";

const sharedEffects: Partial<Record<PresentationScene, PresentationScene>> = {
  news: "logo",
  intruder: "spotlight",
  riddle: "puzzle",
  school: "dictionary",
  drawing: "pencil",
  mime: "film",
  silhouette: "suspense",
  "top-ten": "ordering",
};

export function presentationAudioSource(
  title: string,
  mode: PresentationSettings["soundMode"],
  soundUrl: string,
) {
  if (mode === "silent") return "";
  if (mode === "file") return soundUrl;

  const scene = getPresentationScene(title);
  return scene ? `/audio/presentaciones/${sharedEffects[scene] ?? scene}.mp3` : "";
}
