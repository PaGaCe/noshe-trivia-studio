import type { User } from "firebase/auth";

export async function contestRequest<T>(user: User, path: string, data?: Record<string, unknown>): Promise<T> {
  const response = await fetch(path, {
    method: data ? "POST" : "GET",
    headers: { Authorization: "Bearer " + await user.getIdToken(), ...(data ? { "Content-Type": "application/json" } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "No se pudo completar la operación.");
  return result as T;
}

export function speak(text: string, voice: { rate: number; volume: number; voiceName: string }, finished: () => void = () => {}) {
  if (!("speechSynthesis" in window)) { finished(); return; }
  const speech = window.speechSynthesis;
  speech.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-ES";
  utterance.rate = voice.rate;
  utterance.volume = voice.volume;
  const voices = speech.getVoices();
  utterance.voice = voices.find(item => item.voiceURI === voice.voiceName && item.localService)
    ?? voices.find(item => item.lang === "es-ES" && item.localService) ?? null;
  if (!utterance.voice) { finished(); return; }
  utterance.onend = finished;
  utterance.onerror = finished;
  speech.speak(utterance);
}
