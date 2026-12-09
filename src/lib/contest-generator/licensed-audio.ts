import clips from "./media/commons-cc0-audio.json";
import type { Round } from "./model";

export function licensedAudioId(id: string) {
  return "commons-audio-" + id;
}

export const licensedClips = clips;

export function buildLicensedAudio(clip: typeof clips[number]): Pick<Round, "public" | "solution" | "explanation" | "aliases" | "factId" | "source" | "audio"> {
  return {
    public: { question: "¿Qué produce el sonido de la pista?" },
    solution: clip.answer,
    aliases: clip.aliases,
    explanation: "La ficha de Wikimedia Commons describe el origen del sonido.",
    factId: licensedAudioId(clip.id),
    source: {
      name: "Wikimedia Commons · Ficha de la grabación",
      url: clip.sourceUrl,
      author: clip.author,
      license: { name: "CC0 1.0", url: clip.licenseUrl },
    },
    audio: { mp3: clip.mp3, durationMs: clip.durationMs },
  };
}
