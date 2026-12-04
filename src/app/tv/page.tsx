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
import { PresentationScenery } from "@/components/PresentationScenery";
import { PresentationPlayback } from "@/components/PresentationPlayback";
import { IntermissionPresentation } from "@/components/IntermissionPresentation";
import { readContestTestProgress, type ContestTestProgress } from "@/lib/contest-progress";
import { getPresentationScene } from "@/lib/presentation-scenes";
import { LetterSequencePresentation } from "@/components/LetterSequencePresentation";
import { WordChainPresentation } from "@/components/WordChainPresentation";
import { auth, db } from "@/lib/firebase";
import { isPerformanceRound, readPerformanceRound, readPrompts, readTopTen, readTopTenResults, type PerformanceRound, type TopTenResult } from "@/lib/rounds";
import { AdvancedRoundScreen } from "@/components/AdvancedRoundScreen";
import { isAdvancedRound, type AdvancedState } from "@/lib/advanced-rounds";
import { DrawingBoard, TurnCountdown } from "@/components/PerformanceStage";
import { RoundChoices } from "@/components/RoundChoices";
import {
  WHAT_NEXT_OPTIONS,
  isAltoElLapizTest,
  isAlPieDeLaLetraTest,
  defaultImageGuessPrompt,
  isImageGuessTest,
  isGeoGuessrTest,
  isElPrecioJustoTest,
  isLaListaTest,
  isLaUnionTest,
  isMilOjosTest,
  isMovieEmojiTest,
  isOrderingTest,
  isWhatNextOption,
  isWhatNextTest,
  isSongGuessTest,
  isMobilePilotOption,
  MOBILE_PILOT_OPTIONS,
  readPilotSettings,
  MOBILE_PILOT_TEST_ID,
  orderingLetters,
  readMobilePilotResponses,
  readMultipleChoiceContent,
  readMilOjosQuestions,
  readMilOjosResponse,
  readMilOjosSolutions,
  readGeoGuessrAnswers,
  readPriceImages,
  closestPriceGuessTeamIds,
  readLaUnionPairs,
  readLaUnionLabels,
  readOrderingItems,
  readAltoElLapizPrompt,
  readTestPoints,
  readTestMechanicId,
  readPresentationSettings,
  isMotherEyesTitle,
  readTimestampMillis,
  readWhatNextOptions,
  isWordChainTest,
} from "@/lib/domain";
import type {
  AltoElLapizLetter,
  MobilePilotOption,
  MobilePilotResponse,
  OrderingVideo,
  PriceImage,
  LaUnionPairs,
  WhatNextOptions,
} from "@/lib/domain";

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
  const [testProgress, setTestProgress] = useState<ContestTestProgress | null>(null);
  const [intermission, setIntermission] = useState(false);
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
  const [introductionReplay, setIntroductionReplay] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const mediaRef = useRef<HTMLMediaElement>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement>(null);
  const previousPhaseRef = useRef<Phase | null>(null);
  const autoConnectStartedRef = useRef("");
  const [teams, setTeams] = useState<{ id: string; name: string; score: number }[]>([]);
  const [answers, setAnswers] = useState<{ id: string; testId: string; value: string; teamId: string | null; participantName: string; submittedAt: number }[]>([]);
  const [test, setTest] = useState<{
    name: string;
    type: string;
    mechanicId: import("@/lib/domain").TestMechanicId;
    presentation: import("@/lib/domain").PresentationSettings | null;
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
    isAltoElLapiz: boolean;
    isLaLista: boolean;
    altoLetter: AltoElLapizLetter;
    altoTheme: string;
    answerDeadline: number;
    isWhatNext: boolean;
    whatNextStage: "preview" | "question" | "fullVideo";
    whatNextPreviewUrl: string;
    whatNextPreviewName: string;
    whatNextPreviewType: string;
    whatNextOptions: WhatNextOptions;
    isMobilePilot: boolean;
    pilotCorrectOption: MobilePilotOption | null;
    pilotOptions: ReturnType<typeof readPilotSettings>["answers"];
    pilotResponses: MobilePilotResponse[];
    isMilOjos: boolean;
    isAlPieDeLaLetra: boolean;
    karaokeStage: boolean;
    isElPrecioJusto: boolean;
    priceItems: PriceImage[];
    priceTotal: number | null;
    isLaUnion: boolean;
    laUnionPairs: LaUnionPairs;
    laUnionLabels: ReturnType<typeof readLaUnionLabels>;
    performance: PerformanceRound | null;
    advanced: AdvancedState;
    topTenResults: TopTenResult[];
    clueIndex: number;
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
        setTestProgress(readContestTestProgress(data.testProgress));
        setIntermission(Boolean(data.intermissionNextTestId));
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
        const altoPrompt = readAltoElLapizPrompt(
          `${typeof activeTest.altoLetter === "string" ? activeTest.altoLetter : "A"}\n${typeof activeTest.altoTheme === "string" ? activeTest.altoTheme : ""}`,
        );
        setTest({
          name: activeTest.name || "Prueba activa",
          type: activeTest.type || "",
          mechanicId: readTestMechanicId(activeTest.mechanicId, activeTest.name || ""),
          presentation: activeTest.presentation ? readPresentationSettings(activeTest.presentation) : null,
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
          isAltoElLapiz:
            activeTest.isAltoElLapiz === true ||
            isAltoElLapizTest(activeTest.name || ""),
          isLaLista:
            activeTest.isLaLista === true || isLaListaTest(activeTest.name || ""),
          altoLetter: altoPrompt.letter,
          altoTheme: altoPrompt.theme,
          answerDeadline: readTimestampMillis(activeTest.answerDeadline),
          performance: readPerformanceRound(activeTest.performance),
          advanced: activeTest.advanced ?? {},
          topTenResults: readTopTenResults(activeTest.topTenResults),
          clueIndex: activeTest.pasitoClueIndex === 1 ? 1 : 0,
          isWhatNext:
            activeTest.isWhatNext === true || isWhatNextTest(activeTest.name || ""),
          whatNextStage:
            activeTest.whatNextStage === "question" ||
            activeTest.whatNextStage === "fullVideo"
              ? activeTest.whatNextStage
              : "preview",
          whatNextPreviewUrl: activeTest.whatNextPreviewUrl || "",
          whatNextPreviewName: activeTest.whatNextPreviewName || "",
          whatNextPreviewType: activeTest.whatNextPreviewType || "",
          whatNextOptions: readWhatNextOptions(activeTest.content || ""),
          isMobilePilot: activeTest.isMobilePilot === true || data.activeTestId === MOBILE_PILOT_TEST_ID,
          pilotCorrectOption: isMobilePilotOption(activeTest.pilotCorrectOption)
            ? activeTest.pilotCorrectOption
            : null,
          pilotResponses: readMobilePilotResponses(activeTest.pilotResponses),
          pilotOptions: readPilotSettings({ answers: activeTest.pilotOptions }).answers,
          isMilOjos: activeTest.isMilOjos === true || isMilOjosTest(activeTest.name || ""),
          isAlPieDeLaLetra:
            activeTest.isAlPieDeLaLetra === true ||
            isAlPieDeLaLetraTest(activeTest.name || ""),
          karaokeStage: activeTest.karaokeStage === true,
          isElPrecioJusto:
            activeTest.isElPrecioJusto === true ||
            isElPrecioJustoTest(activeTest.name || ""),
          priceItems: readPriceImages(activeTest.priceItems),
          priceTotal:
            typeof activeTest.priceTotal === "number" &&
            Number.isFinite(activeTest.priceTotal)
              ? activeTest.priceTotal
              : null,
          isLaUnion:
            activeTest.isLaUnion === true ||
            isLaUnionTest(activeTest.name || "", activeTest.mechanicId),
          laUnionPairs: readLaUnionPairs(activeTest.solution || ""),
          laUnionLabels: readLaUnionLabels(activeTest.content || ""),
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
              participantName: answer.data().participantName || "",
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
    if (
      phase !== "test" ||
      !test?.answerDeadline
    ) {
      return;
    }

    const initialUpdate = window.setTimeout(
      () => setCurrentTime(Date.now()),
      0,
    );
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(timer);
    };
  }, [phase, test?.answerDeadline]);

  useEffect(() => {
    const previousPhase = previousPhaseRef.current;
    previousPhaseRef.current = phase;
    if (!phase || !previousPhase || phase === "introduction" || phase === previousPhase || !soundEffectsEnabled || mediaMuted) return;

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
  const imageGuess = isImageGuessTest(test?.name || "", test?.mechanicId);
  const motherEyesIntroduction = phase === "introduction" && isMotherEyesTitle(test?.name || "");
  const titleOnlyIntroduction = phase === "introduction" && Boolean(getPresentationScene(test?.name || "", test?.mechanicId));
  const movieEmojiTest = isMovieEmojiTest(test?.name || "");
  const wordChainTest = isWordChainTest(test?.name || "");
  const orderingTest = isOrderingTest(test?.name || "", test?.mechanicId);
  const altoElLapizTest =
    test?.isAltoElLapiz === true || isAltoElLapizTest(test?.name || "");
  const laListaTest = test?.isLaLista === true || isLaListaTest(test?.name || "");
  const whatNextTest =
    test?.isWhatNext === true || isWhatNextTest(test?.name || "");
  const songGuessTest = isSongGuessTest(test?.name || "", test?.mechanicId);
  const alPieDeLaLetraTest = test?.isAlPieDeLaLetra === true;
  const milOjosTest = test?.isMilOjos === true;
  const advancedRound = isAdvancedRound(test?.mechanicId);
  const geoGuessrTest = !advancedRound && isGeoGuessrTest(test?.name || "");
  const geoGuessrAnswers = readGeoGuessrAnswers(test?.solution || "");
  const elPrecioJustoTest = test?.isElPrecioJusto === true;
  const laUnionTest = test?.isLaUnion === true;
  const laUnionPairs = test?.laUnionPairs;
  const priceWinnerTeamIds =
    test?.priceTotal === null || test?.priceTotal === undefined
      ? []
      : closestPriceGuessTeamIds(
          answers.filter((answer) => answer.testId === activeTestId),
          test.priceTotal,
        );
  const isMobilePilot = test?.isMobilePilot === true;
  const choiceRound = test?.mechanicId === "multiple_choice";
  const mathRound = test?.mechanicId === "number";
  const riddleRound = test?.mechanicId === "riddle";
  const topTenRound = test?.mechanicId === "top_ten";
  const silhouetteRound = test?.mechanicId === "silhouette";
  const performanceRound = isPerformanceRound(test?.mechanicId);
  const performanceTurn = test?.performance?.turn;
  const answerSecondsRemaining =
    phase === "test" && test?.answerDeadline
      ? Math.max(0, Math.ceil((test.answerDeadline - currentTime) / 1000))
      : 0;
  const whatNextOptions = test?.whatNextOptions || {
    A: "",
    B: "",
    C: "",
    D: "",
  };
  const milOjosQuestions = readMilOjosQuestions(test?.content || "");
  const milOjosSolutions = readMilOjosSolutions(test?.solution || "");
  const correctWhatNextOption =
    isWhatNextOption(test?.solution || "") ? test?.solution : null;
  const phaseContent =
    ((advancedRound || choiceRound || performanceRound || topTenRound || mathRound || riddleRound || milOjosTest) && (phase === "test" || phase === "solution"))
      ? ""
      : (geoGuessrTest && phase === "solution")
        ? ""
      : (laUnionTest && phase === "solution")
        ? ""
      : phase === "solution"
      ? test?.solution
      : phase === "test" && (altoElLapizTest || laListaTest || whatNextTest)
        ? ""
      : phase === "test"
        ? test?.content || (imageGuess ? defaultImageGuessPrompt(test?.name || "") : "")
        : test?.description;
  const phaseMediaUrl = orderingTest || whatNextTest || (test?.mechanicId === "geo_pin" && phase === "solution")
    ? ""
    : milOjosTest
      ? phase === "test"
        ? test?.mediaUrl
        : ""
    : movieEmojiTest
    ? phase === "solution"
      ? test?.mediaUrl
      : ""
    : songGuessTest
      ? phase === "test"
        ? test?.mediaUrl
        : ""
    : imageGuess
      ? phase === "test"
        ? test?.logoMysteryImageUrl
        : phase === "solution"
          ? test?.logoSolutionImageUrl
          : ""
      : test?.mediaUrl;
  const phaseMediaName = orderingTest || whatNextTest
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
  const teamAnswers = teams.map((team) => ({
    ...team,
    submittedValues: answers
      .filter((answer) => answer.testId === activeTestId && answer.teamId === team.id)
      .map((answer) => answer.value),
  }));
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
  const animateIntroduction = animationsEnabled && test?.presentation?.animation !== "ninguna";
  const introductionKey = `${sessionId}-${activeTestId}-${introductionReplay}`;
  const playIntroduction = status === "live" && phase === "introduction" && test && !mediaMuted
    && mediaVolume > 0 && (soundEffectsEnabled || test.presentation?.soundMode === "file");

  return (
    <main
      data-presentation-root
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-8 py-12 text-center"
      style={{ backgroundColor: phase === "introduction" && test?.presentation ? test.presentation.backgroundColor : design.primaryColor, color: mainTextColor, backgroundImage: phase === "introduction" && test?.presentation?.backgroundImageUrl ? `linear-gradient(#0006,#0006), url(${JSON.stringify(test.presentation.backgroundImageUrl)})` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      {status === "live" && intermission && <IntermissionPresentation animate={animationsEnabled} />}
      {status === "live" && test && !isMobilePilot && testProgress && (
        <p className="absolute left-4 top-4 z-20 rounded-full border border-[#F6EEDC]/60 bg-[#173F32]/95 px-3 py-1.5 text-sm font-black text-[#F6EEDC] md:left-7 md:top-7 md:px-4 md:py-2 md:text-base">
          Prueba {testProgress.number} de {testProgress.total}
        </p>
      )}
      {status === "live" && phase === "introduction" && test && (
        <PresentationScenery
          key={introductionKey}
          title={test.name}
          mechanicId={test.mechanicId}
          animate={animateIntroduction}
          accentColor={design.accentColor}
          backgroundGradientColor={test.presentation?.backgroundGradientColor}
        />
      )}
      {playIntroduction && (
        <PresentationPlayback
          key={`${sessionId}-${activeTestId}-audio`}
          title={test.name}
          mechanicId={test.mechanicId}
          settings={test.presentation}
          animate={animateIntroduction}
          volume={mediaVolume}
          autoPlay
          onReplay={() => setIntroductionReplay((value) => value + 1)}
        />
      )}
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
      {leaderboardVisible && !titleOnlyIntroduction && (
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
        <div className="relative w-full max-w-5xl">
          {backgroundMusicUrl && backgroundMusicEnabled && !motherEyesIntroduction && (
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
          {!titleOnlyIntroduction && <p className="text-sm font-black uppercase tracking-[0.3em]" style={{ color: design.accentColor }}>{phaseLabel}</p>}
          <TestPresentationTitle
            key={phase === "introduction" ? introductionKey : `${activeTestId}-${phase || "pending"}`}
            title={test.name}
            mechanicId={test.mechanicId}
            type={test.type}
            level="h1"
            animate={phase === "introduction" ? animateIntroduction : Boolean(phaseTransitionClass)}
            animation={phase === "introduction" ? test.presentation?.animation : "tematica"}
            font={phase === "introduction" ? test.presentation?.font : undefined}
            fontSize={phase === "introduction" ? test.presentation?.fontSize : undefined}
            titleColor={phase === "introduction" ? test.presentation?.titleColor : undefined}
            hero={phase === "introduction"}
            accentColor={design.accentColor}
            className={`text-5xl md:text-8xl ${
              phase === "introduction" ? "mt-1" : "mt-5"
            }`}
          />
          {test.type && !titleOnlyIntroduction && <p className="mt-4 text-lg" style={{ color: mutedTextColor }}>{test.type}</p>}
          {phase === "test" && test.answerDeadline > 0 && currentTime > 0 && (
            <div
              role="timer"
              aria-label={`Tiempo restante: ${Math.floor(answerSecondsRemaining / 60)} minutos y ${answerSecondsRemaining % 60} segundos`}
              className={`mx-auto mt-5 w-fit rounded-full px-6 py-3 text-3xl font-black tabular-nums md:text-5xl ${
                answerSecondsRemaining <= 10 ? "bg-[#E77D62] text-white" : "text-[#173F32]"
              }`}
              style={
                answerSecondsRemaining <= 10
                  ? undefined
                  : { backgroundColor: design.accentColor }
              }
            >
              {Math.floor(answerSecondsRemaining / 60)}:
              {String(answerSecondsRemaining % 60).padStart(2, "0")}
            </div>
          )}
          {!isMobilePilot && !titleOnlyIntroduction && (
            <p
              className="mx-auto mt-4 w-fit rounded-full px-5 py-2 text-sm font-black"
              style={{ backgroundColor: design.accentColor, color: "#173F32" }}
            >
              {topTenRound ? "Hasta 3 puntos" : `${test.points} ${test.points === 1 ? "punto" : "puntos"}`}
            </p>
          )}
          {advancedRound && (phase === "test" || phase === "solution") && (
            <AdvancedRoundScreen key={phase} kind={test.mechanicId} content={test.content} solution={test.solution}
              state={test.advanced} reveal={phase === "solution"} teams={teams} />
          )}
          {choiceRound && (phase === "test" || phase === "solution") && (
            <div className="mx-auto mt-8 max-w-5xl"><RoundChoices content={readMultipleChoiceContent(test.content)} correct={phase === "solution" ? test.solution : undefined} /></div>
          )}
          {(mathRound || riddleRound) && (phase === "solution" || (phase === "test" && Boolean(test.content))) && (
            <div className="mx-auto mt-8 max-w-4xl rounded-[2rem] p-6 md:p-10" style={{ backgroundColor: softPanelColor }}>
              {mathRound && phase === "test" && <p className="mb-4 text-sm font-black uppercase tracking-wider">Sin calculadora</p>}
              {(phase === "solution" ? test.solution : test.content) && (
                <p className="whitespace-pre-wrap text-2xl font-black md:text-5xl">{phase === "solution" ? test.solution : test.content}</p>
              )}
            </div>
          )}
          {silhouetteRound && phase === "test" && (
            <p className="mt-5 text-lg font-black">{test.clueIndex === 0 ? "Pista 1 · Silueta" : "Pista 2 · Imagen borrosa"}</p>
          )}
          {performanceRound && phase === "test" && (
            <section className="mx-auto mt-6 max-w-4xl space-y-3 rounded-[2rem] p-5" style={{ backgroundColor: softPanelColor }}>
              {performanceTurn ? (
                <>
                  <p className="text-xl font-black md:text-3xl">{performanceTurn.teamName} · {performanceTurn.performerName}</p>
                  <TurnCountdown endsAt={performanceTurn.endsAt} />
                  {test.mechanicId === "drawing"
                    ? <div className="mx-auto max-w-[min(100%,72vh)]"><DrawingBoard key={performanceTurn.id} sessionId={sessionId} turn={performanceTurn} /></div>
                    : <p className="font-bold">El equipo adivina la película en voz alta.</p>}
                </>
              ) : <p className="text-xl font-black">{test.performance && test.performance.completed === test.performance.teamIds.length ? "Todos los equipos han actuado" : "Preparando el siguiente turno"}</p>}
            </section>
          )}
          {performanceRound && phase === "solution" && (
            <ol className="mx-auto mt-7 max-w-3xl list-inside list-decimal space-y-2 rounded-[2rem] p-6 text-2xl font-black" style={{ backgroundColor: softPanelColor }}>
              {readPrompts(test.solution).map((prompt) => <li key={prompt}>{prompt}</li>)}
            </ol>
          )}
          {topTenRound && (phase === "test" || phase === "solution") && (
            <section className="mx-auto mt-8 max-w-5xl space-y-5 rounded-[2rem] p-6" style={{ backgroundColor: softPanelColor }}>
              <p className="text-3xl font-black md:text-5xl">{test.content}</p>
              {phase === "solution" ? (
                <>
                  <ol className="grid list-inside list-decimal gap-2 text-start font-bold md:grid-flow-col md:grid-rows-5 md:grid-cols-2 md:text-2xl">
                    {readTopTen(test.solution).map(([name]) => <li key={name} className="rounded-xl bg-black/10 p-2">{name}</li>)}
                  </ol>
                  {test.topTenResults.length > 0 && <ul className="grid gap-2 text-lg font-black sm:grid-cols-2">{test.topTenResults.map((team) => (
                    <li key={team.teamId} className="rounded-xl bg-[#E8BE50] p-2 text-[#173F32]">{team.name} · {team.hits}/10 · +{team.points} {team.points === 1 ? "punto" : "puntos"}</li>
                  ))}</ul>}
                </>
              ) : <p className="font-bold">Añadid los nombres uno a uno desde el móvil del equipo.</p>}
            </section>
          )}
          {phase === "test" && altoElLapizTest && (
            <div
              className="mx-auto mt-8 grid w-full max-w-4xl grid-cols-[1fr_auto] items-center gap-5 rounded-[2rem] p-6 md:p-10"
              style={{ backgroundColor: softPanelColor }}
            >
              <div className="text-left">
                <p className="text-sm font-black uppercase tracking-widest" style={{ color: mutedTextColor }}>
                  Temática
                </p>
                <p className="mt-2 text-3xl font-black md:text-5xl">
                  {test.altoTheme}
                </p>
              </div>
              <span
                className="flex h-24 w-24 items-center justify-center rounded-3xl text-6xl font-black text-[#173F32] md:h-36 md:w-36 md:text-8xl"
                style={{ backgroundColor: design.accentColor }}
              >
                {test.altoLetter}
              </span>
            </div>
          )}
          {phase === "test" && laListaTest && (
            <div
              className="mx-auto mt-8 flex w-full max-w-4xl items-center justify-center rounded-[2rem] p-6 text-center md:p-10"
              style={{ backgroundColor: softPanelColor }}
            >
              <div>
                <p className="text-sm font-black uppercase tracking-widest" style={{ color: mutedTextColor }}>
                  Temática
                </p>
                <p className="mt-2 text-3xl font-black md:text-5xl">{test.content}</p>
              </div>
            </div>
          )}
          {phase === "test" && whatNextTest && (
            <div className="mx-auto mt-8 w-full max-w-6xl">
              {test.whatNextStage === "question" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {WHAT_NEXT_OPTIONS.map((option) => (
                    <article
                      key={option}
                      className="rounded-2xl p-5 text-left text-xl font-black md:p-7 md:text-3xl"
                      style={{ backgroundColor: softPanelColor }}
                    >
                      <span className="mr-3 inline-flex h-12 w-12 items-center justify-center rounded-xl text-2xl text-[#173F32]" style={{ backgroundColor: design.accentColor }}>
                        {option}
                      </span>
                      {whatNextOptions[option]}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-[2rem] p-5 md:p-8" style={{ backgroundColor: softPanelColor }}>
                  <p className="mb-4 text-lg font-black md:text-2xl">
                    {test.whatNextStage === "preview" ? "Fragmento" : "Vídeo completo"}
                  </p>
                  <video
                    key={`${activeTestId}-${test.whatNextStage}`}
                    ref={(element) => { mediaRef.current = element; }}
                    src={test.whatNextStage === "preview" ? test.whatNextPreviewUrl : test.mediaUrl}
                    autoPlay
                    controls
                    playsInline
                    muted={mediaMuted}
                    className="mx-auto max-h-[62vh] w-full rounded-2xl bg-black object-contain"
                  />
                </div>
              )}
            </div>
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
            <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-[2rem] p-3 shadow-2xl" style={{ backgroundColor: silhouetteRound && phase === "test" && test.clueIndex === 0 ? design.accentColor : "#0003" }}>
              {imageGuess || test.mediaType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={phaseMediaUrl} alt={phaseMediaName || (phase === "solution" ? "Imagen de la solución" : "Imagen por descubrir")} className="mx-auto max-h-[42vh] w-auto max-w-full rounded-2xl object-contain" />
              ) : test.mediaType.startsWith("audio/") ? (
                    <audio
                      ref={(element) => { mediaRef.current = element; }}
                      controls
                      autoPlay={
                        songGuessTest ||
                        (alPieDeLaLetraTest &&
                          (phase === "test" || test.karaokeStage))
                      }
                      className="mx-auto w-full max-w-2xl"
                      src={phaseMediaUrl}
                      muted={mediaMuted}
                    />
              ) : (
                <video ref={(element) => { mediaRef.current = element; }} controls playsInline autoPlay={test.mechanicId === "hidden_ad"} className="mx-auto max-h-[42vh] max-w-full rounded-2xl" src={phaseMediaUrl} muted={mediaMuted} />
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
              <p className="relative z-10 text-center text-2xl font-black md:text-4xl">{test.name}</p>
              <div className="relative z-10 mt-7 grid grid-cols-2 gap-4">
                {MOBILE_PILOT_OPTIONS.map((option) => (
                  <span
                    key={option}
                    className="flex min-h-32 flex-col items-center justify-center gap-2 break-words rounded-3xl p-4 text-2xl font-black md:text-4xl"
                    style={{ backgroundColor: design.accentColor, color: "#173F32" }}
                  >
                    <span>{option}</span><span className="text-xl md:text-2xl">{test.pilotOptions[option] !== option ? test.pilotOptions[option] : ""}</span>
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
                  <span className="mt-3 block text-2xl">{test.pilotOptions[test.pilotCorrectOption || "B"]}</span>
                </p>
              </div>
            </div>
          ) : phase === "answers" && alPieDeLaLetraTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl rounded-3xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Frases propuestas</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {answers
                  .filter((answer) => answer.testId === activeTestId)
                  .map((answer) => (
                    <article key={answer.id} className="rounded-2xl bg-black/10 p-4">
                      <p className="text-sm font-bold">
                        {teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}
                      </p>
                      <p className="mt-2 text-lg font-black">{answer.value}</p>
                    </article>
                  ))}
              </div>
              {answers.filter((answer) => answer.testId === activeTestId).length === 0 && (
                <p className="mt-5 text-center text-lg">Aún no hay respuestas.</p>
              )}
            </div>
          ) : phase === "test" && laUnionTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-6`}>
              <article className="rounded-3xl px-6 py-7" style={phasePanelStyle}>
                <h2 className="text-center text-2xl font-black">Letras</h2>
                <div className="mt-5 grid grid-cols-5 gap-2">
                  {Object.values(test.laUnionLabels.letters).map((letter, index) => (
                    <span key={index} className="rounded-xl bg-black/10 py-4 text-2xl font-black">{letter}</span>
                  ))}
                </div>
              </article>
              <article className="rounded-3xl px-6 py-7" style={phasePanelStyle}>
                <h2 className="text-center text-2xl font-black">Números</h2>
                <div className="mt-5 grid grid-cols-5 gap-2">
                  {Object.values(test.laUnionLabels.numbers).map((number, index) => (
                    <span key={index} className="rounded-xl bg-black/10 py-4 text-2xl font-black">{number}</span>
                  ))}
                </div>
              </article>
            </div>
          ) : phase === "answers" && laUnionTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-5xl rounded-3xl px-8 py-8`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Relaciones de cada equipo</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {answers.filter((answer) => answer.testId === activeTestId).map((answer) => (
                  <article key={answer.id} className="rounded-2xl bg-black/10 p-4">
                    <h3 className="text-lg font-black">
                      {teams.find((team) => team.id === answer.teamId)?.name || "Participante"}
                    </h3>
                    <div className="mt-3 grid grid-cols-5 gap-1 text-center text-sm font-black">
                      {Object.entries(readLaUnionPairs(answer.value)).map(([letter, number]) => (
                        <span key={letter} className="rounded-lg bg-white/20 p-2">{test.laUnionLabels.letters[letter as keyof typeof test.laUnionLabels.letters]}→{number ? test.laUnionLabels.numbers[number as keyof typeof test.laUnionLabels.numbers] : "—"}</span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
              {answers.filter((answer) => answer.testId === activeTestId).length === 0 && (
                <p className="mt-5 text-center text-lg">Aún no hay respuestas.</p>
              )}
            </div>
          ) : phase === "solution" && laUnionTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl rounded-3xl px-8 py-8`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black">Uniones correctas</h2>
              <div className="mt-6 grid grid-cols-5 gap-3">
                {Object.entries(laUnionPairs || {}).map(([letter, number]) => (
                  <article key={letter} className="rounded-2xl bg-black/10 p-4 text-center">
                    <p className="text-sm font-black">{test.laUnionLabels.letters[letter as keyof typeof test.laUnionLabels.letters]}</p>
                    <p className="mt-2 text-3xl font-black" style={{ color: design.accentColor }}>{number ? test.laUnionLabels.numbers[number as keyof typeof test.laUnionLabels.numbers] : "—"}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : phase === "test" && elPrecioJustoTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-3`}>
              {test.priceItems.map((item, index) => (
                <article key={`${item.mediaUrl}-${index}`} className="overflow-hidden rounded-2xl bg-black/10 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.mediaUrl}
                    alt={item.mediaName || `Producto ${index + 1}`}
                    className="h-36 w-full rounded-xl object-contain md:h-48"
                  />
                </article>
              ))}
            </div>
          ) : phase === "answers" && elPrecioJustoTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl rounded-3xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Estimaciones recibidas</h2>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {answers
                  .filter((answer) => answer.testId === activeTestId && answer.teamId)
                  .map((answer) => (
                    <article key={answer.id} className="flex items-center justify-between gap-4 rounded-2xl bg-black/10 p-4">
                      <span className="text-lg font-black">
                        {teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}
                      </span>
                      <span className="text-2xl font-black">{answer.value} €</span>
                    </article>
                  ))}
              </div>
              {answers.filter((answer) => answer.testId === activeTestId && answer.teamId).length === 0 && (
                <p className="mt-6 text-center text-xl">Aún no hay estimaciones.</p>
              )}
            </div>
          ) : phase === "solution" && elPrecioJustoTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-4xl rounded-3xl px-8 py-8`} style={phasePanelStyle}>
              <p className="text-center text-lg font-bold">El precio total era</p>
              <p className="mt-3 text-center text-6xl font-black md:text-8xl" style={{ color: design.accentColor }}>
                {test.priceTotal === null
                  ? "—"
                  : new Intl.NumberFormat("es-ES", {
                      style: "currency",
                      currency: "EUR",
                    }).format(test.priceTotal)}
              </p>
              <div className="mt-8 border-t border-current/15 pt-6">
                <p className="text-center text-sm font-black uppercase tracking-wider">Ganador{priceWinnerTeamIds.length === 1 ? "" : "es"}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {priceWinnerTeamIds.map((teamId) => (
                    <span key={teamId} className="rounded-full bg-black/10 px-5 py-3 text-lg font-black">
                      {teams.find((team) => team.id === teamId)?.name || "Equipo"}
                    </span>
                  ))}
                </div>
                {priceWinnerTeamIds.length === 0 && (
                  <p className="mt-3 text-center text-lg">Ningún equipo se quedó por debajo del total.</p>
                )}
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
          ) : phase === "test" && milOjosTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-8 grid max-w-4xl gap-4 text-left md:grid-cols-2`}>
              {([milOjosQuestions.first, milOjosQuestions.second] as const).map((question, index) => (
                <article key={index} className="rounded-2xl bg-black/10 p-5">
                  <p className="text-sm font-black uppercase tracking-wider" style={{ color: design.accentColor }}>
                    Pregunta {index + 1}
                  </p>
                  <p className="mt-2 text-xl font-black md:text-2xl">{question}</p>
                </article>
              ))}
            </div>
          ) : phase === "answers" && milOjosTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas recibidas</h2>
              <div className="mt-7 grid gap-4 md:grid-cols-2">
                {answers.filter((answer) => answer.testId === activeTestId).map((answer) => {
                  const response = readMilOjosResponse(answer.value);
                  return (
                    <article key={answer.id} className="rounded-2xl bg-black/10 p-5">
                      <h3 className="text-xl font-black">
                        {teams.find((team) => team.id === answer.teamId)?.name ||
                          (answer.teamId ? "Equipo" : "Participante")}
                      </h3>
                      <p className="mt-3 text-lg"><strong>1.</strong> {response.first || "—"}</p>
                      <p className="mt-2 text-lg"><strong>2.</strong> {response.second || "—"}</p>
                    </article>
                  );
                })}
                {answers.filter((answer) => answer.testId === activeTestId).length === 0 && (
                  <p className="mt-6 text-center text-xl md:col-span-2">Aún no hay respuestas.</p>
                )}
              </div>
            </div>
          ) : phase === "solution" && milOjosTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 grid max-w-4xl gap-4 text-left md:grid-cols-2`}>
              {[milOjosSolutions.first, milOjosSolutions.second].map((solution, index) => (
                <article key={index} className="rounded-2xl px-6 py-5" style={phasePanelStyle}>
                  <p className="text-sm font-black uppercase tracking-wider" style={{ color: design.accentColor }}>
                    Respuesta {index + 1}
                  </p>
                  <p className="mt-2 text-2xl font-black md:text-3xl">{solution}</p>
                </article>
              ))}
            </div>
          ) : phase === "answers" && altoElLapizTest ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas de los participantes</h2>
              <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {answers.filter((answer) => answer.testId === activeTestId).map((answer) => (
                  <article key={answer.id} className="flex min-h-32 flex-col items-center justify-center rounded-2xl bg-black/10 p-5 text-center">
                    <p className="break-words text-2xl font-black md:text-3xl">{answer.value}</p>
                    <p className="mt-3 text-sm font-bold">{answer.participantName || "Participante"}</p>
                    {answer.teamId && (
                      <p className="mt-1 text-xs opacity-75">
                        {teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}
                      </p>
                    )}
                  </article>
                ))}
                {answers.filter((answer) => answer.testId === activeTestId).length === 0 && (
                  <p className="mt-6 text-center text-xl md:col-span-2">Aún no hay respuestas.</p>
                )}
              </div>
            </div>
          ) : phase === "answers" && (whatNextTest || laListaTest) ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={phasePanelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">
                Respuestas de los equipos
              </h2>
              <div className="mt-7 grid gap-4 md:grid-cols-2">
                {teamAnswers.map((team) => (
                  <article key={team.id} className="rounded-2xl bg-black/10 p-5">
                    <h3 className="text-xl font-black">{team.name}</h3>
                    {team.submittedValues.length > 0 ? (
                      <ul className="mt-3 space-y-2 text-lg font-bold">
                        {team.submittedValues.map((value, index) => (
                          <li key={`${team.id}-${index}`}>
                            {whatNextTest && isWhatNextOption(value)
                              ? `${value} — ${whatNextOptions[value]}`
                              : value}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-sm">Sin respuesta.</p>
                    )}
                  </article>
                ))}
              </div>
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
                orderingItems={test.orderingItems}
                className="text-4xl md:text-6xl"
              />
            </div>
          ) : whatNextTest && phase === "solution" ? (
            <div className={`${phaseTransitionClass} mx-auto mt-12 max-w-4xl px-8 py-12`} style={phasePanelStyle}>
              <p className="text-2xl font-bold md:text-4xl">La respuesta correcta era</p>
              <p className="mt-4 text-6xl font-black md:text-8xl" style={{ color: design.accentColor }}>
                {correctWhatNextOption || "—"}
              </p>
              {isWhatNextOption(correctWhatNextOption) && (
                <p className="mt-4 text-2xl font-black md:text-4xl">
                  {whatNextOptions[correctWhatNextOption]}
                </p>
              )}
            </div>
          ) : geoGuessrTest && phase === "solution" ? (
            <div className={`${phaseTransitionClass} mx-auto mt-10 grid max-w-4xl gap-4 md:grid-cols-2`}>
              <article className="rounded-3xl px-6 py-7 text-center" style={phasePanelStyle}>
                <p className="text-sm font-black uppercase tracking-wider" style={{ color: design.accentColor }}>Calle · 3 puntos</p>
                <p className="mt-3 text-3xl font-black md:text-5xl">{geoGuessrAnswers.street || "—"}</p>
              </article>
              <article className="rounded-3xl px-6 py-7 text-center" style={phasePanelStyle}>
                <p className="text-sm font-black uppercase tracking-wider" style={{ color: design.accentColor }}>Barrio · 2 puntos</p>
                <p className="mt-3 text-3xl font-black md:text-5xl">{geoGuessrAnswers.neighborhood || "—"}</p>
              </article>
            </div>
          ) : phaseContent && !titleOnlyIntroduction ? (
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
