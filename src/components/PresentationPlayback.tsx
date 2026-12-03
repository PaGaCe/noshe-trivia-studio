"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, Volume2 } from "lucide-react";
import type { PresentationSettings } from "@/lib/domain";
import { presentationAudioSource } from "@/lib/presentation-audio";
import { getPresentationScene } from "@/lib/presentation-scenes";

type Props = {
  title: string;
  settings?: PresentationSettings | null;
  volume?: number;
  autoPlay?: boolean;
  onReplay: () => void;
};

export function PresentationPlayback({ title, settings, volume = .7, autoPlay = false, onReplay }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const attempt = useRef(0);
  const soundMode = settings?.soundMode ?? "theme";
  const soundUrl = settings?.soundUrl ?? "";
  const hasSound = soundMode === "file" ? Boolean(soundUrl) : soundMode === "theme" && Boolean(getPresentationScene(title));

  const playSound = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !hasSound) return;
    const id = ++attempt.current;
    try {
      const source = presentationAudioSource(title, soundMode, soundUrl);
      audio.pause();
      if (audio.getAttribute("src") !== source) audio.src = source;
      audio.currentTime = 0;
      await audio.play();
      if (id === attempt.current) setUnavailable(false);
    } catch {
      if (id === attempt.current) setUnavailable(true);
    }
  }, [hasSound, soundMode, soundUrl, title]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  const stopPlayback = useCallback((audio: HTMLAudioElement | null) => {
    attempt.current++;
    audio?.pause();
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    const timer = autoPlay ? window.setTimeout(() => void playSound(), 0) : undefined;
    return () => {
      window.clearTimeout(timer);
      stopPlayback(audio);
    };
  }, [autoPlay, playSound, stopPlayback]);

  function replay() {
    onReplay();
    void playSound();
  }

  return (
    <>
      <audio ref={audioRef} preload="none" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      {autoPlay ? (
        hasSound && unavailable && (
          <button type="button" onClick={replay} className="fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-full bg-[#F6EEDC] px-4 py-2 text-sm font-bold text-[#173F32] shadow-lg">
            <Volume2 size={16} aria-hidden="true" /> Reproducir con sonido
          </button>
        )
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={replay} className="inline-flex items-center gap-2 rounded-xl bg-[#173F32] px-3 py-2 text-sm font-bold text-white">
            {hasSound ? <Volume2 size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {hasSound ? "Reproducir con sonido" : "Repetir presentación"}
          </button>
          {hasSound && playing && (
            <button type="button" onClick={() => stopPlayback(audioRef.current)} className="inline-flex items-center gap-2 rounded-xl border border-[#173F32]/20 px-3 py-2 text-sm font-bold">
              <Square size={14} aria-hidden="true" /> Detener sonido
            </button>
          )}
          {hasSound && unavailable && <p role="status" className="text-xs text-[#9B4E3D]">No se pudo reproducir el sonido.</p>}
        </div>
      )}
    </>
  );
}
