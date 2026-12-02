"use client";

import { startTransition, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import { signInAnonymously } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { TestPresentationTitle } from "@/components/TestPresentationTitle";
import { LetterSequencePresentation } from "@/components/LetterSequencePresentation";
import { WordChainPresentation } from "@/components/WordChainPresentation";
import { auth, db } from "@/lib/firebase";
import {
  defaultImageGuessPrompt,
  isImageGuessTest,
  isMovieEmojiTest,
  isOrderingTest,
  isMobilePilotOption,
  MOBILE_PILOT_OPTIONS,
  MOBILE_PILOT_QUESTION,
  MOBILE_PILOT_TEST_ID,
  orderingLetters,
  readMobilePilotResponses,
  readOrderingItems,
  readTestPoints,
  isWordChainTest,
} from "@/lib/domain";
import type { MobilePilotOption, MobilePilotResponse, OrderingVideo } from "@/lib/domain";

type SessionStatus = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "answers" | "solution";
type DesignPhase = Exclude<Phase, "answers">;
type PhaseLayout = "Bienvenida" | "Contenido destacado" | "Revelación" | "Minimalista";

type DesignSettings = {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  cardStyle: "Redondeado" | "Cápsula" | "Cartel";
  scoreboard: "Marcador compacto" | "Clasificación completa" | "Oculto";
  phaseLayouts: Record<DesignPhase, PhaseLayout>;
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
    phaseLayouts?: Partial<Record<DesignPhase, unknown>>;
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

  (["introduction", "test", "solution"] as DesignPhase[]).forEach((phase) => {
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
  const [autoConnectCode, setAutoConnectCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [contestName, setContestName] = useState("");
  const [showJoinQr, setShowJoinQr] = useState(false);
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(false);
  const [status, setStatus] = useState<SessionStatus>("waiting");
  const [phase, setPhase] = useState<Phase | null>(null);
  const [activeTestId, setActiveTestId] = useState("");
  const [answerRevealIndex, setAnswerRevealIndex] = useState(0);
  const [orderingPlaybackIndex, setOrderingPlaybackIndex] = useState(0);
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
  const autoConnectStartedRef = useRef("");
  const [teams, setTeams] = useState<{ id: string; name: string; score: number }[]>([]);
  const [answers, setAnswers] = useState<{ id: string; testId: string; value: string; teamId: string | null; submittedAt: number }[]>([]);
  const [test, setTest] = useState<{
    name: string;
    type: string;
    description: string;
    points: number;
    content: string;
    solution: string;
    mediaUrl: string;
    mediaName: string;
    mediaType: string;
    logoMysteryImageUrl: string;
    logoMysteryImageName: string;
    logoSolutionImageUrl: string;
    logoSolutionImageName: string;
    orderingItems: OrderingVideo[];
    isMobilePilot: boolean;
    pilotCorrectOption: MobilePilotOption | null;
    pilotResponses: MobilePilotResponse[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("session") || "";
    if (/^\d{6}$/.test(code)) {
      startTransition(() => {
        setSessionCode(code);
        setAutoConnectCode(code);
      });
    }
  }, []);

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
        if (data.activePhase === "introduction" || data.activePhase === "test" || data.activePhase === "answers" || data.activePhase === "solution") {
          setPhase(data.activePhase);
        } else {
          setPhase(null);
        }
        setActiveTestId(data.activeTestId || "");
        setAccessCode(data.accessCode || "");
        setContestName(data.contestName || "");
        setShowJoinQr(data.showJoinQr === true);
        setShowWelcomeScreen(data.showWelcomeScreen === true);
        setAnswerRevealIndex(Math.max(0, Number(data.answerRevealIndex) || 0));
        setOrderingPlaybackIndex(Math.min(
          orderingLetters.length,
          Math.max(0, Number(data.orderingPlaybackIndex) || 0),
        ));
        setShowScores(data.settings?.showScoresOnTv !== false);
        setDesign(readDesignSettings(data.settings?.design));
        setMediaVolume(Math.min(1, Math.max(0, Number(data.settings?.ambience?.volume ?? 70) / 100)));
        setMediaMuted(data.settings?.ambience?.muted === true);
        setAnimationsEnabled(data.settings?.ambience?.animations !== false);
        setTransitionStyle(data.settings?.ambience?.transition || "Fundido suave");
        setBackgroundMusicUrl(data.settings?.ambience?.musicUrl || "");
        setBackgroundMusicEnabled(data.settings?.ambience?.musicEnabled === true);
        setSoundEffectsEnabled(data.settings?.ambience?.soundEffects !== false);

        const activeTest = data.activeTestData;
        if (!data.activeTestId || !activeTest) {
          setTest(null);
          return;
        }
        setTest({
          name: activeTest.name || "Prueba activa",
          type: activeTest.type || "",
          description: activeTest.description || "",
          points: readTestPoints(activeTest.points),
          content: activeTest.content || "",
          solution: activeTest.solution || "",
          mediaUrl: activeTest.mediaUrl || "",
          mediaName: activeTest.mediaName || "",
          mediaType: activeTest.mediaType || "",
          logoMysteryImageUrl: activeTest.logoMysteryImageUrl || "",
          logoMysteryImageName: activeTest.logoMysteryImageName || "",
          logoSolutionImageUrl: activeTest.logoSolutionImageUrl || "",
          logoSolutionImageName: activeTest.logoSolutionImageName || "",
          orderingItems: readOrderingItems(activeTest.orderingItems),
          isMobilePilot: activeTest.isMobilePilot === true || data.activeTestId === MOBILE_PILOT_TEST_ID,
          pilotCorrectOption: isMobilePilotOption(activeTest.pilotCorrectOption)
            ? activeTest.pilotCorrectOption
            : null,
          pilotResponses: readMobilePilotResponses(activeTest.pilotResponses),
        });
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
    if (!sessionId || phase !== "answers" || !activeTestId) return;

    return onSnapshot(
      query(
        collection(db, "sessions", sessionId, "answers"),
        where("testId", "==", activeTestId),
      ),
      (snapshot) =>
        setAnswers(
          snapshot.docs
            .map((answer) => ({
              id: answer.id,
              testId: answer.data().testId || "",
              value: answer.data().value || "",
              teamId: answer.data().teamId || null,
              submittedAt: answer.data().submittedAt?.toMillis?.() || 0,
            }))
            .sort((first, second) => first.submittedAt - second.submittedAt),
        ),
      () => setError("No se pudieron mostrar las respuestas de los equipos."),
    );
  }, [sessionId, phase, activeTestId]);

  useEffect(() => {
    if (mediaRef.current) mediaRef.current.volume = mediaVolume;
    if (backgroundMusicRef.current) backgroundMusicRef.current.volume = mediaVolume;
  }, [mediaVolume, test?.mediaUrl, orderingPlaybackIndex]);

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

  const connectToSession = useCallback(async (codeOverride?: string) => {
    const code = codeOverride || sessionCode;
    if (code.length !== 6) return;

    setBusy(true);
    setError("");

    try {
      await signInAnonymously(auth);
      const sessionSnapshot = await getDocs(
        query(
          collection(db, "sessions"),
          where("accessCode", "==", code),
          where("status", "in", ["waiting", "live"]),
        ),
      );
      const session = sessionSnapshot.docs[0];

      if (!session) {
        setError("No encontramos una sesión abierta con ese código.");
        return;
      }

      setSessionId(session.id);
      setSessionCode(code);
    } catch (connectError) {
      console.error(connectError);
      setError("No se pudo conectar con la sesión.");
    } finally {
      setBusy(false);
    }
  }, [sessionCode]);

  useEffect(() => {
    if (
      !autoConnectCode ||
      sessionId ||
      autoConnectStartedRef.current === autoConnectCode
    ) {
      return;
    }

    autoConnectStartedRef.current = autoConnectCode;
    void connectToSession(autoConnectCode);
  }, [autoConnectCode, connectToSession, sessionId]);

  if (!sessionId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#173F32] px-5 text-[#F6EEDC]">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void connectToSession();
          }}
          className="w-full max-w-md rounded-3xl bg-white/10 p-8 text-center backdrop-blur"
        >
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

  const phaseLabel = phase === "introduction" ? "Introducción" : phase === "test" ? "Prueba" : phase === "answers" ? "Respuestas" : "Solución";
  const imageGuess = isImageGuessTest(test?.name || "");
  const movieEmojiTest = isMovieEmojiTest(test?.name || "");
  const wordChainTest = isWordChainTest(test?.name || "");
  const orderingTest = isOrderingTest(test?.name || "");
  const isMobilePilot = test?.isMobilePilot === true;
  const phaseContent =
    phase === "solution"
      ? test?.solution
      : phase === "test"
        ? test?.content || (imageGuess ? defaultImageGuessPrompt(test?.name || "") : "")
        : test?.description;
  const phaseMediaUrl = orderingTest
    ? ""
    : movieEmojiTest
    ? phase === "solution"
      ? test?.mediaUrl
      : ""
    : imageGuess
      ? phase === "test"
        ? test?.logoMysteryImageUrl
        : phase === "solution"
          ? test?.logoSolutionImageUrl
          : ""
      : test?.mediaUrl;
  const phaseMediaName = orderingTest
    ? ""
    : movieEmojiTest
    ? test?.mediaName
    : imageGuess
      ? phase === "test"
        ? test?.logoMysteryImageName
        : test?.logoSolutionImageName
      : test?.mediaName;
  const displayedAnswers = answers
    .filter((answer) => answer.testId === activeTestId)
    .filter((answer) => answer.teamId)
    .filter((answer, index, list) => list.findIndex((entry) => entry.teamId === answer.teamId) === index)
    .slice(0, answerRevealIndex);
  const orderingAnswers = answers
    .filter((answer) => answer.testId === activeTestId && answer.teamId)
    .sort((first, second) => first.submittedAt - second.submittedAt)
    .filter(
      (answer, index, list) =>
        list.findIndex((entry) => entry.teamId === answer.teamId) === index,
    );
  const mainTextColor = isLightColor(design.primaryColor) ? "#173F32" : "#F6EEDC";
  const mutedTextColor = mainTextColor === "#173F32" ? "rgba(23,63,50,0.7)" : "rgba(246,238,220,0.72)";
  const softPanelColor = mainTextColor === "#173F32" ? "rgba(23,63,50,0.08)" : "rgba(255,255,255,0.1)";
  const phaseLayout = phase === "answers"
    ? "Revelación"
    : phase
      ? design.phaseLayouts[phase]
      : "Contenido destacado";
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
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-8 py-12 text-center"
      style={{ backgroundColor: design.primaryColor, color: mainTextColor }}
    >
      {showJoinQr && accessCode && typeof window !== "undefined" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#102C24]/95 p-6 text-center text-[#173F32] backdrop-blur-sm md:p-12">
          <section className="w-full max-w-3xl rounded-[2rem] bg-[#F6EEDC] p-8 shadow-2xl md:p-12">
            <p className="text-sm font-black uppercase tracking-[0.3em] text-[#718176]">
              ¡Noshe de Trivia!
            </p>
            <h1 className="mt-4 text-4xl font-black md:text-6xl">
              ¡Únete al concurso!
            </h1>
            <p className="mt-3 text-lg text-[#718176]">
              Escanea el QR con tu móvil o introduce el código.
            </p>
            <div className="mx-auto mt-8 w-fit rounded-3xl bg-white p-5 shadow-lg">
              <QRCodeSVG
                value={`${window.location.origin}/join?session=${accessCode}`}
                size={280}
                bgColor="#FFFFFF"
                fgColor="#173F32"
                level="M"
              />
            </div>
            <p className="mt-8 text-sm font-black uppercase tracking-[0.25em] text-[#718176]">
              Código de acceso
            </p>
            <p className="mt-2 text-5xl font-black tracking-[0.3em] text-[#173F32] md:text-7xl">
              {accessCode}
            </p>
          </section>
        </div>
      )}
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
      {status === "waiting" && showWelcomeScreen && (
        <section
          aria-label="Bienvenida al concurso"
          className="absolute inset-0 z-0 isolate flex min-h-screen flex-col items-center overflow-hidden bg-[#FCFCE7] px-5 text-center text-[#3D704F]"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(23,63,50,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(23,63,50,0.08) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
            }}
          />
          <div aria-hidden="true" className="absolute -left-32 bottom-[-8rem] h-80 w-80 rounded-full bg-[#FFE49A]" />
          <div aria-hidden="true" className="absolute -right-36 -top-20 h-[30rem] w-[30rem] rounded-full bg-[#FFE49A]" />
          <Image
            aria-hidden="true"
            src="/images/bienvenida-tv/mascota-rosa.png"
            alt=""
            width={654}
            height={874}
            sizes="(max-width: 768px) 48vw, 36vw"
            className="absolute -bottom-[12vh] left-[-3vw] z-0 h-[68vh] max-h-[42rem] w-auto max-w-[48vw] object-contain object-bottom mix-blend-multiply md:left-[3vw] md:max-w-[36vw]"
          />
          <Image
            aria-hidden="true"
            src="/images/bienvenida-tv/mascota-azul.png"
            alt=""
            width={803}
            height={944}
            sizes="(max-width: 768px) 48vw, 40vw"
            className="absolute -bottom-[10vh] right-[-8vw] z-0 h-[82vh] max-h-[52rem] w-auto max-w-[48vw] object-contain object-bottom mix-blend-multiply md:right-[-5vw] md:max-w-[40vw]"
          />

          <div className="relative z-10 mx-auto w-full max-w-5xl pt-[12vh]">
            <h1 className="text-5xl font-black leading-[0.92] tracking-tight md:text-7xl">
              <span className="block">¡Bienvenidos a</span>
              <span className="mt-2 block">Noshe de Trivia!</span>
            </h1>
            <p className="mx-auto mt-[9vh] max-w-2xl px-2 text-base font-bold leading-relaxed text-[#111111] md:text-2xl">
              *No vale insultar al presentador. Competir no para ganar,
              <span className="block">sino para evitar perder.</span>
            </p>
            <svg
              aria-hidden="true"
              className="mx-auto mt-5 w-48 text-[#F29A9E] md:w-56"
              viewBox="0 0 220 50"
              fill="none"
            >
              <path
                d="M5 33c11 0 18-21 29-21s13 21 25 21 13-21 26-21 13 21 26 21 14-21 27-21 12 21 24 21 15-21 28-21 13 21 25 21"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="9"
              />
            </svg>
          </div>
        </section>
      )}

      {status === "waiting" && !showWelcomeScreen && (
        <section
          aria-label="Sala de espera del concurso"
          className="absolute inset-0 z-0 flex min-h-screen flex-col items-center overflow-hidden bg-[#FCFCE7] px-5 text-center text-[#173F32]"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(23,63,50,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(23,63,50,0.08) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
            }}
          />
          <div aria-hidden="true" className="absolute -left-28 top-24 h-80 w-80 rounded-full bg-[#FFE49A]" />
          <div aria-hidden="true" className="absolute -right-36 top-8 h-[26rem] w-[26rem] rounded-full bg-[#FFE49A]" />

          <div className="relative z-10 mx-auto w-full max-w-6xl pt-10 md:pt-12">
            <p className="text-xs font-black uppercase tracking-[0.35em] text-[#718176] md:text-sm">
              Sala de espera
            </p>
            <h1 className="mx-auto mt-4 max-w-6xl -rotate-2 break-words text-5xl font-black leading-[0.95] tracking-tight text-[#3D704F] drop-shadow-sm md:text-8xl">
              {contestName || "Concurso"}
            </h1>
            <p className="mt-5 text-base font-bold text-[#55745D] md:text-xl">
              Preparad vuestros equipos para jugar
            </p>
          </div>

          <div aria-hidden="true" className="relative mt-auto flex h-[45vh] min-h-64 w-full max-w-6xl items-end justify-center">
            <Image
              src="/images/espera-tv/¡Noshe de Trivia!.png"
              alt=""
              width={595}
              height={487}
              sizes="(max-width: 768px) 30vw, 30vw"
              className="w-[30%] max-h-full object-contain object-bottom mix-blend-multiply md:h-[78%] md:w-auto"
            />
            <Image
              src="/images/espera-tv/¡Noshe de Trivia! (1).png"
              alt=""
              width={874}
              height={809}
              sizes="(max-width: 768px) 42vw, 42vw"
              className="z-10 w-[42%] max-h-full object-contain object-bottom mix-blend-multiply md:h-full md:w-auto"
            />
            <Image
              src="/images/espera-tv/¡Noshe de Trivia! (2).png"
              alt=""
              width={545}
              height={784}
              sizes="(max-width: 768px) 25vw, 25vw"
              className="w-[25%] max-h-full object-contain object-bottom mix-blend-multiply md:h-[95%] md:w-auto"
            />
          </div>

          <p className="relative z-10 mb-5 rounded-full bg-white/80 px-5 py-3 text-xs font-bold text-[#55745D] shadow-sm md:text-sm">
            El presentador está preparando la primera prueba
          </p>
        </section>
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
          <TestPresentationTitle
            key={`${activeTestId}-${phase || "pending"}`}
            title={test.name}
            type={test.type}
            level="h1"
            animate={Boolean(phaseTransitionClass)}
            className="mt-5 text-5xl md:text-8xl"
          />
          {test.type && <p className="mt-4 text-lg" style={{ color: mutedTextColor }}>{test.type}</p>}
          {!isMobilePilot && (
            <p
              className="mx-auto mt-4 w-fit rounded-full px-5 py-2 text-sm font-black"
              style={{ backgroundColor: design.accentColor, color: "#173F32" }}
            >
              {test.points} {test.points === 1 ? "punto" : "puntos"}
            </p>
          )}
          {phase === "test" && orderingTest && (
            orderingPlaybackIndex < test.orderingItems.length ? (
              (() => {
                const item = test.orderingItems[orderingPlaybackIndex];
                return item ? (
                  <div
                    key={`${activeTestId}-${item.letter}`}
                    className={`${phaseTransitionClass} mx-auto mt-8 w-full max-w-6xl rounded-[2rem] p-5 md:p-8`}
                    style={{ backgroundColor: softPanelColor }}
                  >
                    <p className="mb-4 flex items-center justify-center gap-3 text-xl font-black md:text-3xl">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl text-[#173F32] md:h-16 md:w-16 md:text-4xl"
                        style={{ backgroundColor: design.accentColor }}
                      >
                        {item.letter}
                      </span>
                      Fragmento {item.letter} · {orderingPlaybackIndex + 1} de {test.orderingItems.length}
                    </p>
                    {item.mediaUrl ? (
                      <video
                        ref={(element) => { mediaRef.current = element; }}
                        src={item.mediaUrl}
                        autoPlay
                        controls
                        playsInline
                        muted={mediaMuted}
                        aria-label={`Fragmento de vídeo ${item.letter}`}
                        className="mx-auto max-h-[62vh] w-full rounded-2xl bg-black object-contain"
                      />
                    ) : (
                      <div className="flex aspect-video items-center justify-center rounded-2xl bg-black/10 px-2 text-center text-xl">
                        Falta configurar el vídeo {item.letter}
                      </div>
                    )}
                    <p className="mt-4 text-sm font-bold md:text-lg" style={{ color: mutedTextColor }}>
                      El siguiente fragmento aparecerá en unos 20 segundos.
                    </p>
                  </div>
                ) : null;
              })()
            ) : (
              <div className="mx-auto mt-8 w-full max-w-6xl">
                <p className="mb-4 text-base font-bold md:text-xl" style={{ color: mutedTextColor }}>
                  Ya están todos. Recordad los fragmentos y ordenadlos de más antiguo a más nuevo.
                </p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
                  {test.orderingItems.map((item) => (
                    <article
                      key={item.letter}
                      className="overflow-hidden rounded-2xl p-2 text-left"
                      style={{ backgroundColor: softPanelColor }}
                    >
                      <p className="mb-2 flex items-center gap-2 px-1 text-sm font-black">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#173F32]"
                          style={{ backgroundColor: design.accentColor }}
                        >
                          {item.letter}
                        </span>
                        Fragmento {item.letter}
                      </p>
                      {item.mediaUrl ? (
                        <video
                          src={item.mediaUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          aria-label={`Fragmento de vídeo ${item.letter}`}
                          className="aspect-video w-full rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex aspect-video items-center justify-center rounded-xl bg-black/10 px-2 text-center text-xs">
                          Falta configurar este vídeo
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )
          )}
          {phaseMediaUrl && (
            <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-[2rem] bg-black/20 p-3 shadow-2xl">
              {imageGuess || test.mediaType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={phaseMediaUrl} alt={phaseMediaName || (phase === "solution" ? "Imagen de la solución" : "Imagen por descubrir")} className="mx-auto max-h-[42vh] w-auto max-w-full rounded-2xl object-contain" />
              ) : test.mediaType.startsWith("audio/") ? (
                <audio ref={(element) => { mediaRef.current = element; }} controls className="mx-auto w-full max-w-2xl" src={phaseMediaUrl} muted={mediaMuted} />
              ) : (
                <video ref={(element) => { mediaRef.current = element; }} controls className="mx-auto max-h-[42vh] max-w-full rounded-2xl" src={phaseMediaUrl} muted={mediaMuted} />
              )}
            </div>
          )}
          {isMobilePilot && phase === "test" ? (
            <div className={`${phaseTransitionClass} relative isolate mx-auto mt-10 max-w-3xl overflow-hidden rounded-[2rem] px-8 py-8`} style={phasePanelStyle}>
              <Image
                aria-hidden="true"
                src="/images/pregunta-piloto/mascota-celeste.png"
                alt=""
                width={420}
                height={500}
                className="pointer-events-none absolute -bottom-4 -left-5 z-0 h-28 w-auto object-contain opacity-75 mix-blend-multiply md:h-44"
              />
              <Image
                aria-hidden="true"
                src="/images/pregunta-piloto/mascota-marron.png"
                alt=""
                width={420}
                height={500}
                className="pointer-events-none absolute -bottom-4 -right-5 z-0 h-28 w-auto object-contain opacity-75 mix-blend-multiply md:h-44"
              />
              <p className="relative z-10 text-center text-2xl font-black md:text-4xl">{MOBILE_PILOT_QUESTION}</p>
              <div className="relative z-10 mt-7 grid grid-cols-2 gap-4">
                {MOBILE_PILOT_OPTIONS.map((option) => (
                  <span
                    key={option}
                    className="flex aspect-square items-center justify-center rounded-3xl text-5xl font-black md:text-7xl"
                    style={{ backgroundColor: design.accentColor, color: "#173F32" }}
                  >
                    {option}
                  </span>
                ))}
              </div>
              <p className="relative z-10 mt-6 text-center text-lg font-bold">Elegid una opción desde el móvil de vuestro equipo.</p>
            </div>
          ) : isMobilePilot && phase === "answers" ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl rounded-[2rem] px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas de los equipos</h2>
              <ol className="mt-7 space-y-3">
                {displayedAnswers.map((answer, index) => (
                  <li key={answer.id} className={`${phaseTransitionClass} flex items-center gap-4 rounded-2xl bg-black/10 px-5 py-4 text-2xl font-black md:text-3xl`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}</span>
                    <span className="text-right">{answer.value}</span>
                  </li>
                ))}
              </ol>
              {displayedAnswers.length === 0 && <p className="mt-6 text-center text-xl">Preparando las respuestas…</p>}
            </div>
          ) : isMobilePilot && phase === "solution" ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl rounded-[2rem] px-8 py-8`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Así respondió cada equipo</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {test.pilotResponses.map((response) => (
                  <article key={response.teamId} className="flex items-center justify-between gap-4 rounded-2xl bg-black/10 p-4 text-xl font-black">
                    <span>{response.teamName}</span>
                    <span className="rounded-xl bg-white/60 px-4 py-2">{response.option}</span>
                  </article>
                ))}
              </div>
              {test.pilotResponses.length === 0 && <p className="mt-5 text-center">No se recibieron respuestas de equipos.</p>}
              <div className="mt-8 border-t border-current/15 pt-6">
                <p className="text-center text-lg font-bold">La respuesta correcta era</p>
                <p className="mt-3 text-center text-7xl font-black" style={{ color: design.accentColor }}>
                  {test.pilotCorrectOption || "B"}
                </p>
              </div>
            </div>
          ) : phase === "answers" && orderingTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">
                Orden de cada equipo
              </h2>
              <div className="mt-7 grid gap-4 md:grid-cols-2">
                {orderingAnswers.map((answer) => (
                  <article
                    key={answer.id}
                    className="rounded-2xl bg-black/10 p-4 text-center"
                  >
                    <h3 className="mb-3 text-lg font-black">
                      {teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}
                    </h3>
                    <LetterSequencePresentation
                      value={answer.value}
                      className="text-2xl md:text-3xl"
                    />
                  </article>
                ))}
              </div>
              {orderingAnswers.length === 0 && (
                <p className="mt-6 text-center text-xl">
                  Todavía no hay combinaciones enviadas.
                </p>
              )}
            </div>
          ) : phase === "answers" && imageGuess ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas de los equipos</h2>
              <ol className="mt-7 space-y-3">
                {displayedAnswers.map((answer, index) => (
                  <li key={answer.id} className={`${phaseTransitionClass} flex items-center gap-4 rounded-2xl bg-black/10 px-5 py-4 text-2xl font-black md:text-3xl`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}</span>
                    <span className="text-right">{answer.value}</span>
                  </li>
                ))}
              </ol>
              {displayedAnswers.length === 0 && <p className="mt-6 text-center text-xl">Preparando las respuestas…</p>}
            </div>
          ) : wordChainTest && (phase === "test" || phase === "solution") ? (
            <div key={phase} className={`${phaseTransitionClass} mx-auto mt-12 max-w-4xl px-8 py-12 text-3xl font-black md:text-5xl`} style={phasePanelStyle}>
              <WordChainPresentation
                content={test.content}
                solution={test.solution}
                revealSolution={phase === "solution"}
              />
            </div>
          ) : orderingTest && phase === "solution" ? (
            <div key={phase} className={`${phaseTransitionClass} mx-auto mt-12 max-w-4xl px-8 py-12 text-3xl font-black md:text-5xl`} style={phasePanelStyle}>
              <LetterSequencePresentation
                value={test.solution}
                className="text-4xl md:text-6xl"
              />
            </div>
          ) : phaseContent ? (
            <div key={phase} className={`${phaseTransitionClass} mx-auto mt-12 max-w-4xl px-8 py-12 text-3xl font-black md:text-5xl`} style={phasePanelStyle}>
              {phaseContent}
            </div>
          ) : null}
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
