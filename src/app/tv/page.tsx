"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { signInAnonymously } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type SessionStatus = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "solution";
type PhaseLayout = "Bienvenida" | "Contenido destacado" | "Revelación" | "Minimalista";

type DesignSettings = {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  cardStyle: "Redondeado" | "Cápsula" | "Cartel";
  scoreboard: "Marcador compacto" | "Clasificación completa" | "Oculto";
  phaseLayouts: Record<Phase, PhaseLayout>;
};

const defaultDesignSettings: DesignSettings = {
  primaryColor: "#173F32",
  accentColor: "#E8BE50",
  backgroundColor: "#F6EEDC",
  cardStyle: "Redondeado",
  scoreboard: "Marcador compacto",
  phaseLayouts: {
    introduction: "Bienvenida",
    test: "Contenido destacado",
    solution: "Revelación",
  },
};

function isLightColor(color: string) {
  const normalized = color.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return false;
  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 > 155;
}

function readColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function readDesignSettings(value: unknown): DesignSettings {
  if (!value || typeof value !== "object") return defaultDesignSettings;

  const source = value as {
    primaryColor?: unknown;
    accentColor?: unknown;
    backgroundColor?: unknown;
    cardStyle?: unknown;
    scoreboard?: unknown;
    phaseLayouts?: Partial<Record<Phase, unknown>>;
  };
  const cardStyle =
    source.cardStyle === "Cápsula" || source.cardStyle === "Cartel"
      ? source.cardStyle
      : "Redondeado";
  const scoreboard =
    source.scoreboard === "Clasificación completa" || source.scoreboard === "Oculto"
      ? source.scoreboard
      : "Marcador compacto";
  const phaseLayouts = { ...defaultDesignSettings.phaseLayouts };

  (["introduction", "test", "solution"] as Phase[]).forEach((phase) => {
    const layout = source.phaseLayouts?.[phase];
    if (
      layout === "Bienvenida" ||
      layout === "Contenido destacado" ||
      layout === "Revelación" ||
      layout === "Minimalista"
    ) {
      phaseLayouts[phase] = layout;
    }
  });

  return {
    primaryColor: readColor(source.primaryColor, defaultDesignSettings.primaryColor),
    accentColor: readColor(source.accentColor, defaultDesignSettings.accentColor),
    backgroundColor: readColor(source.backgroundColor, defaultDesignSettings.backgroundColor),
    cardStyle,
    scoreboard,
    phaseLayouts,
  };
}

export default function TvPage() {
  const [sessionCode, setSessionCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [status, setStatus] = useState<SessionStatus>("waiting");
  const [phase, setPhase] = useState<Phase | null>(null);
  const [showScores, setShowScores] = useState(true);
  const [design, setDesign] = useState<DesignSettings>(defaultDesignSettings);
  const [mediaVolume, setMediaVolume] = useState(0.7);
  const [mediaMuted, setMediaMuted] = useState(false);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [transitionStyle, setTransitionStyle] = useState("Fundido suave");
  const [backgroundMusicUrl, setBackgroundMusicUrl] = useState("");
  const [backgroundMusicEnabled, setBackgroundMusicEnabled] = useState(false);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);
  const mediaRef = useRef<HTMLMediaElement>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement>(null);
  const previousPhaseRef = useRef<Phase | null>(null);
  const [teams, setTeams] = useState<{ id: string; name: string; score: number }[]>([]);
  const [test, setTest] = useState<{
    name: string;
    type: string;
    description: string;
    content: string;
    solution: string;
    mediaUrl: string;
    mediaName: string;
    mediaType: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) return;

    const unsubscribeSession = onSnapshot(
      doc(db, "sessions", sessionId),
      (snapshot) => {
        const data = snapshot.data();
        if (!data) return;

        if (data.status === "waiting" || data.status === "live" || data.status === "finished") {
          setStatus(data.status);
        }
        if (data.activePhase === "introduction" || data.activePhase === "test" || data.activePhase === "solution") {
          setPhase(data.activePhase);
        } else {
          setPhase(null);
        }
        setShowScores(data.settings?.showScoresOnTv !== false);
        setDesign(readDesignSettings(data.settings?.design));
        setMediaVolume(Math.min(1, Math.max(0, Number(data.settings?.ambience?.volume ?? 70) / 100)));
        setMediaMuted(data.settings?.ambience?.muted === true);
        setAnimationsEnabled(data.settings?.ambience?.animations !== false);
        setTransitionStyle(data.settings?.ambience?.transition || "Fundido suave");
        setBackgroundMusicUrl(data.settings?.ambience?.musicUrl || "");
        setBackgroundMusicEnabled(data.settings?.ambience?.musicEnabled === true);
        setSoundEffectsEnabled(data.settings?.ambience?.soundEffects !== false);

        if (!data.activeTestId || !data.contestId) {
          setTest(null);
          return;
        }

        void getDoc(doc(db, "contests", data.contestId, "tests", data.activeTestId)).then(
          (testSnapshot) => {
            if (!testSnapshot.exists()) return;
            const testData = testSnapshot.data();
            setTest({
              name: testData.name || "Prueba activa",
              type: testData.type || "",
              description: testData.description || "",
              content: testData.content || "",
              solution: testData.solution || "",
              mediaUrl: testData.mediaUrl || "",
              mediaName: testData.mediaName || "",
              mediaType: testData.mediaType || "",
            });
          },
        );
      },
      () => setError("Se perdió la conexión con la sesión."),
    );

    const unsubscribeTeams = onSnapshot(
      collection(db, "sessions", sessionId, "teams"),
      (snapshot) =>
        setTeams(
          snapshot.docs
            .map((team) => ({
              id: team.id,
              name: team.data().name || "Equipo",
              score: team.data().score || 0,
            }))
            .sort((first, second) => second.score - first.score),
        ),
      () => setError("No se pudo cargar el marcador."),
    );

    return () => {
      unsubscribeSession();
      unsubscribeTeams();
    };
  }, [sessionId]);

  useEffect(() => {
    if (mediaRef.current) mediaRef.current.volume = mediaVolume;
    if (backgroundMusicRef.current) backgroundMusicRef.current.volume = mediaVolume;
  }, [mediaVolume, test?.mediaUrl]);

  useEffect(() => {
    const previousPhase = previousPhaseRef.current;
    previousPhaseRef.current = phase;
    if (!phase || !previousPhase || phase === previousPhase || !soundEffectsEnabled || mediaMuted) return;

    try {
      const audioContext = new window.AudioContext();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const notes = phase === "solution" ? [523.25, 659.25, 783.99] : phase === "test" ? [440, 554.37] : [392, 493.88];
      const now = audioContext.currentTime;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(notes[0], now);
      notes.slice(1).forEach((note, index) => {
        oscillator.frequency.setValueAtTime(note, now + (index + 1) * 0.11);
      });
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.45);
      window.setTimeout(() => void audioContext.close(), 600);
    } catch (soundError) {
      console.warn("No se pudo reproducir el efecto de fase.", soundError);
    }
  }, [phase, soundEffectsEnabled, mediaMuted]);

  async function connectToSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sessionCode.length !== 6) return;

    setBusy(true);
    setError("");

    try {
      await signInAnonymously(auth);
      const sessionSnapshot = await getDocs(
        query(
          collection(db, "sessions"),
          where("accessCode", "==", sessionCode),
          where("status", "in", ["waiting", "live"]),
        ),
      );
      const session = sessionSnapshot.docs[0];

      if (!session) {
        setError("No encontramos una sesión abierta con ese código.");
        return;
      }

      setSessionId(session.id);
    } catch (connectError) {
      console.error(connectError);
      setError("No se pudo conectar con la sesión.");
    } finally {
      setBusy(false);
    }
  }

  if (!sessionId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#173F32] px-5 text-[#F6EEDC]">
        <form onSubmit={connectToSession} className="w-full max-w-md rounded-3xl bg-white/10 p-8 text-center backdrop-blur">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8BE50] text-3xl">🎬</div>
          <p className="mt-6 text-xs font-black uppercase tracking-widest text-[#9BB6A0]">¡Noshe de Trivia!</p>
          <h1 className="mt-2 text-3xl font-black">Pantalla de proyección</h1>
          <p className="mt-3 text-sm text-[#D7E1D8]">Introduce el código de la sesión que quieres mostrar.</p>
          <label className="mt-7 block text-left text-xs font-black uppercase tracking-wider text-[#9BB6A0]">
            Código de sesión
            <input
              required
              value={sessionCode}
              onChange={(event) => setSessionCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="000000"
              className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-4 text-center text-3xl font-black tracking-[0.3em] text-white outline-none placeholder:text-white/30"
            />
          </label>
          <button
            type="submit"
            disabled={busy || sessionCode.length !== 6}
            className="mt-4 w-full rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] disabled:opacity-40"
          >
            {busy ? "Conectando..." : "Conectar pantalla"}
          </button>
          {error && <p className="mt-4 rounded-xl bg-[#FBE5DF] p-3 text-xs font-bold text-[#9B4E3D]">{error}</p>}
        </form>
      </main>
    );
  }

  const phaseLabel = phase === "introduction" ? "Introducción" : phase === "test" ? "Prueba" : "Solución";
  const phaseContent = phase === "solution" ? test?.solution : phase === "test" ? test?.content : test?.description;
  const mainTextColor = isLightColor(design.primaryColor) ? "#173F32" : "#F6EEDC";
  const mutedTextColor = mainTextColor === "#173F32" ? "rgba(23,63,50,0.7)" : "rgba(246,238,220,0.72)";
  const softPanelColor = mainTextColor === "#173F32" ? "rgba(23,63,50,0.08)" : "rgba(255,255,255,0.1)";
  const phaseLayout = phase ? design.phaseLayouts[phase] : "Contenido destacado";
  const phasePanelRadius = design.cardStyle === "Cápsula" ? "72px" : design.cardStyle === "Cartel" ? "10px" : "32px";
  const phasePanelBackground = phaseLayout === "Minimalista"
    ? "transparent"
    : phaseLayout === "Contenido destacado"
      ? design.accentColor
      : design.backgroundColor;
  const phasePanelStyle: CSSProperties = {
    borderRadius: phasePanelRadius,
    backgroundColor: phasePanelBackground,
    color:
      phasePanelBackground === "transparent"
        ? mainTextColor
        : isLightColor(phasePanelBackground)
          ? "#173F32"
          : "#F6EEDC",
    border:
      phaseLayout === "Minimalista"
        ? `2px solid ${design.accentColor}`
        : "1px solid rgba(255,255,255,0.14)",
    boxShadow: phaseLayout === "Minimalista" ? "none" : "0 24px 80px rgba(0,0,0,0.28)",
  };
  const leaderboardVisible = showScores && design.scoreboard !== "Oculto" && teams.length > 0;
  const leaderboardCount = design.scoreboard === "Clasificación completa" ? teams.length : 3;
  const phaseTransitionClass = !animationsEnabled || transitionStyle === "Sin transición"
    ? ""
    : transitionStyle === "Deslizamiento lateral"
      ? "noshe-phase-transition-slide"
      : transitionStyle === "Rebote divertido"
        ? "noshe-phase-transition-bounce"
        : "noshe-phase-transition";

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center overflow-hidden px-8 py-12 text-center"
      style={{ backgroundColor: design.primaryColor, color: mainTextColor }}
    >
      {leaderboardVisible && (
        <div
          className="absolute right-6 top-6 max-h-[82vh] overflow-y-auto rounded-2xl p-4 text-left backdrop-blur"
          style={{ backgroundColor: softPanelColor }}
        >
          <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: mutedTextColor }}>
            {design.scoreboard === "Clasificación completa" ? "Clasificación completa" : "Marcador"}
          </p>
          <div className="mt-2 space-y-1">
            {teams.slice(0, leaderboardCount).map((team, index) => (
              <p key={team.id} className="flex min-w-48 justify-between gap-5 text-sm font-bold">
                <span>{index + 1}. {team.name}</span>
                <span style={{ color: design.accentColor }}>{team.score}</span>
              </p>
            ))}
          </div>
        </div>
      )}
      {status === "waiting" && (
        <>
          <span className="text-7xl">🎉</span>
          <p className="mt-8 text-sm font-black uppercase tracking-[0.3em]" style={{ color: design.accentColor }}>Sesión preparada</p>
          <h1 className="mt-4 text-5xl font-black md:text-7xl">¡Enseguida empezamos!</h1>
          <p className="mt-5 max-w-2xl text-xl" style={{ color: mutedTextColor }}>El presentador está preparando la primera prueba.</p>
        </>
      )}

      {status === "live" && test && (
        <div className="w-full max-w-5xl">
          {backgroundMusicUrl && backgroundMusicEnabled && (
            <div className="mx-auto mb-6 flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-left backdrop-blur" style={{ backgroundColor: softPanelColor }}>
              <span className="text-xl" aria-hidden="true">🎵</span>
              <audio
                ref={backgroundMusicRef}
                autoPlay
                loop
                controls
                muted={mediaMuted}
                src={backgroundMusicUrl}
                className="min-w-0 flex-1"
              />
            </div>
          )}
          <p className="text-sm font-black uppercase tracking-[0.3em]" style={{ color: design.accentColor }}>{phaseLabel}</p>
          <h1 className="mt-5 text-5xl font-black md:text-8xl">{test.name}</h1>
          {test.type && <p className="mt-4 text-lg" style={{ color: mutedTextColor }}>{test.type}</p>}
          {test.mediaUrl && (
            <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-[2rem] bg-black/20 p-3 shadow-2xl">
              {test.mediaType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={test.mediaUrl} alt={test.mediaName || "Recurso de la prueba"} className="mx-auto max-h-[42vh] w-auto max-w-full rounded-2xl object-contain" />
              ) : test.mediaType.startsWith("audio/") ? (
                <audio ref={(element) => { mediaRef.current = element; }} controls className="mx-auto w-full max-w-2xl" src={test.mediaUrl} muted={mediaMuted} />
              ) : (
                <video ref={(element) => { mediaRef.current = element; }} controls className="mx-auto max-h-[42vh] max-w-full rounded-2xl" src={test.mediaUrl} muted={mediaMuted} />
              )}
            </div>
          )}
          <div key={phase} className={`${phaseTransitionClass} mx-auto mt-12 max-w-4xl px-8 py-12 text-3xl font-black md:text-5xl`} style={phasePanelStyle}>
            {phaseContent || "El presentador está preparando esta fase."}
          </div>
        </div>
      )}

      {status === "finished" && (
        <>
          <span className="text-7xl">🏆</span>
          <h1 className="mt-8 text-5xl font-black md:text-7xl">¡Gracias por jugar!</h1>
          <p className="mt-5 text-xl" style={{ color: mutedTextColor }}>La sesión ha terminado.</p>
        </>
      )}
    </main>
  );
}
