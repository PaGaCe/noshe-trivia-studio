"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";

export function AutonomousMediaClue({ user, path, video, autoStart, enabled, paused, remaining, durationMs, ended, buttonClass }: {
  user: User;
  path: string;
  video?: { width: number; height: number; label: string };
  autoStart: boolean;
  enabled: boolean;
  paused: boolean;
  remaining: number;
  durationMs: number;
  ended: boolean;
  buttonClass: string;
}) {
  const player = useRef<HTMLMediaElement>(null);
  const registerPlayer = useCallback((element: HTMLMediaElement | null) => { player.current = element; }, []);
  const mimeType = video ? "video/mp4" : "audio/mpeg";
  const started = useRef(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const mayStart = enabled && !paused && !ended && remaining >= durationMs + 500;
  const mayContinue = enabled && !paused && !ended;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let objectUrl = "";
    void user.getIdToken().then(token => fetch(path, {
      method: "GET", headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal,
    })).then(async response => {
      if (!response.ok || response.headers.get("content-type") !== mimeType) throw new Error("audio-unavailable");
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      started.current = false;
      setUrl(objectUrl);
    }).catch(() => {
      if (!controller.signal.aborted) setError("No se pudo cargar la pista.");
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, user, attempt, enabled, mimeType]);

  useEffect(() => {
    const element = player.current;
    if (!url || !element) return;
    if (!mayContinue) {
      element.pause();
      return;
    }
    const position = element.currentTime;
    if ((!started.current && autoStart && mayStart) || (position > 0 && !element.ended)) {
      started.current = true;
      void element.play().catch(error => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setError("Usa el botón de reproducción para escuchar la pista.");
      });
    }
  }, [autoStart, mayContinue, mayStart, url]);

  useEffect(() => {
    const element = player.current;
    return () => { element?.pause(); };
  }, [url]);

  function replay() {
    const element = player.current;
    if (!mayStart || !element || !url) return;
    element.currentTime = 0;
    setError("");
    started.current = true;
    void element.play().catch(() => setError("El navegador no pudo reproducir la pista."));
  }

  const events = { onPlay: () => setPlaying(true), onPause: () => setPlaying(false), onEnded: () => setPlaying(false) };
  return <section className="space-y-2" aria-label={video?.label ?? "Audio de la prueba"}>
    {url && (video ? <video ref={registerPlayer} src={url} muted playsInline preload="auto" aria-label={video.label}
      width={video.width} height={video.height} className="mx-auto max-h-[45vh] w-auto max-w-full rounded-2xl bg-[#102C24]"
      {...events} /> : <audio ref={registerPlayer} src={url} preload="auto" {...events} />)}
    {!enabled ? <p>Activa el sonido de la TV para escuchar la pista.</p>
      : <div className="flex flex-wrap items-center justify-center gap-2">
        {error && !url
          ? <button className={buttonClass} onClick={() => { setError(""); setAttempt(value => value + 1); }} disabled={!mayStart}>Reintentar carga</button>
          : <button className={buttonClass} onClick={replay} disabled={!url || !mayStart}>{video ? "Reproducir vídeo" : "Reproducir pista"}</button>}
        <p role="status">{error || (playing ? "Reproduciendo…" : !url ? "Cargando pista…" : "")}</p>
      </div>}
  </section>;
}
