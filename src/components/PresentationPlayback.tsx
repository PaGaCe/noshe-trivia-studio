"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, Volume2 } from "lucide-react";
import type { PresentationSettings } from "@/lib/domain";
import { presentationAudioSource } from "@/lib/presentation-audio";
import { getPresentationScene, PRESENTATION_WORD_SWAP } from "@/lib/presentation-scenes";

type Props = {
  title: string;
  mechanicId?: string;
  settings?: PresentationSettings | null;
  animate: boolean;
  volume?: number;
  autoPlay?: boolean;
  onReplay: () => void;
};

export function PresentationPlayback({ title, mechanicId, settings, animate, volume = .7, autoPlay = false, onReplay }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [swapSoundArmed, setSwapSoundArmed] = useState(false);
  const listenForSwaps = useRef(false);
  const attempt = useRef(0);
  const soundMode = settings?.soundMode ?? "theme";
  const soundUrl = settings?.soundUrl ?? "";
  const scene = getPresentationScene(title, mechanicId, settings?.scene);
  const swapSound = soundMode === "theme" && scene === "ordering" && /\S\s+\S/.test(title.trim());
  const canSwap = animate && settings?.animation !== "rebote";
  const source = swapSound && !canSwap ? "" : presentationAudioSource(scene, soundMode, soundUrl);
  const hasSound = Boolean(source);

  const playSound = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !source) return;
    const id = ++attempt.current;
    try {
      audio.pause();
      audio.currentTime = 0;
      await audio.play();
      if (id === attempt.current) setUnavailable(false);
    } catch {
      if (id === attempt.current) setUnavailable(true);
    }
  }, [source]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  const stopPlayback = useCallback((audio: HTMLAudioElement | null) => {
    attempt.current++;
    listenForSwaps.current = false;
    audio?.pause();
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    const root = audio?.closest("[data-presentation-root]");
    listenForSwaps.current = autoPlay && swapSound && hasSound;
    const playSwap = () => {
      if (listenForSwaps.current) void playSound();
    };
    if (swapSound && hasSound) root?.addEventListener(PRESENTATION_WORD_SWAP, playSwap);
    const timer = autoPlay && hasSound && !swapSound ? window.setTimeout(() => void playSound(), 0) : undefined;
    return () => {
      window.clearTimeout(timer);
      root?.removeEventListener(PRESENTATION_WORD_SWAP, playSwap);
      stopPlayback(audio);
    };
  }, [autoPlay, hasSound, playSound, stopPlayback, swapSound]);

  function replay() {
    onReplay();
    if (swapSound && hasSound) {
      listenForSwaps.current = true;
      setSwapSoundArmed(true);
      setUnavailable(false);
    } else {
      void playSound();
    }
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={source || undefined}
        data-tv-sound={autoPlay && !swapSound ? true : undefined}
        preload={soundMode === "file" ? "metadata" : "auto"}
        onPlaying={() => {
          setPlaying(true);
          setUnavailable(false);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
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
          {hasSound && (playing || (swapSound && swapSoundArmed)) && (
            <button type="button" onClick={() => { stopPlayback(audioRef.current); setSwapSoundArmed(false); }} className="inline-flex items-center gap-2 rounded-xl border border-[#173F32]/20 px-3 py-2 text-sm font-bold">
              <Square size={14} aria-hidden="true" /> Detener sonido
            </button>
          )}
          {hasSound && unavailable && <p role="status" className="text-xs text-[#9B4E3D]">No se pudo reproducir el sonido.</p>}
        </div>
      )}
    </>
  );
}
