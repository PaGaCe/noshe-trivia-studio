"use client";

import { LastStandingScore } from "@/components/LastStanding";
import type { StandingView } from "@/lib/last-standing";
import { TelephoneHistory, TelephoneStatus } from "@/components/TelephoneRound";
import type { TelephoneProgress } from "@/lib/telephone";
import { liveDocument, resolveSurpriseRoom, surpriseQaClient, useSurpriseProgress } from "@/lib/surprise-client";

import { useImportMedia } from "@/lib/use-import-media";
import { startTransition, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import { Check, Volume2 } from "lucide-react";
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
import { readTestName } from "@/components/studio/data";
import { PresentationScenery } from "@/components/PresentationScenery";
import { PresentationPlayback } from "@/components/PresentationPlayback";
import { IntermissionPresentation } from "@/components/IntermissionPresentation";
import { ContestLobby } from "@/components/ContestLobby";
import { LaUnionAnswers, LaUnionBoard } from "@/components/LaUnionBoard";
import { ContestOpening, ContestWelcomePlayback } from "@/components/ContestOpening";
import { readContestTestProgress, type ContestTestProgress } from "@/lib/contest-progress";
import { readResponseProgress, responseProgressScope } from "@/lib/response-progress";
import { readContestSubtitle, readOpeningScreen, type OpeningScreen } from "@/lib/contest-opening";
import { getPresentationScene } from "@/lib/presentation-scenes";
import { LetterSequencePresentation } from "@/components/LetterSequencePresentation";
import { WordChainPresentation } from "@/components/WordChainPresentation";
import { auth, db, getSessionUser, getTvFirebase } from "@/lib/firebase";
import { TopTenReviewScreen } from "@/components/TopTenReviewScreen";
import { isPerformanceRound, readPasitoReplies, readPasitoWinners, readPerformanceRound, readPrompts, readTopTen, readTopTenResults, TOP_TEN_FULL_POINTS, type PasitoReply, type PasitoWinner, type PerformanceRound, type TopTenResult } from "@/lib/rounds";
import { contrastInk, readableAccent, DEFAULT_AMBIENCE, DEFAULT_DESIGN, lookColors, motionTiming, phaseLayout, phasePanelStyle, presentationBackdrop, presentationBackgroundImage, readAmbienceSettings, readDesignSettings, transitionClass } from "@/lib/contest-look";
import { AdvancedRoundScreen } from "@/components/AdvancedRoundScreen";
import { formatConnectionAnswer, isAdvancedRound, readConnectionBoard, readMapPoint, type AdvancedState } from "@/lib/advanced-rounds";
import { DrawingBoard, TurnCountdown } from "@/components/PerformanceStage";
import { RoundChoices } from "@/components/RoundChoices";
import {
  WHAT_NEXT_OPTIONS,
  CINEMA_LETTERS,
  isCinemaTest,
  isCommonSenseTest,
  isAltoElLapizTest,
  isAlPieDeLaLetraTest,
  defaultImageGuessPrompt,
  isImageGuessTest,
  isGeoGuessrTest,
  isElPrecioJustoTest,
  isLaListaTest,
  isLaUnionTest,
  isMilOjosTest,
  usesMoviePoster,
  isOrderingTest,
  isPasitoAPasitoTest,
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
  readCinemaItems,
  readCinemaResponse,
  readGeoGuessrAnswers,
  readPriceImages,
  closestPriceGuessTeamIds,
  readLaUnionPairs,
  readLaUnionLabels,
  readOrderingItems,
  readAltoElLapizPrompt,
  readTestPoints,
  readTestMechanicId,
  readTestPresentation,
  readTimestampMillis,
  readWhatNextOptions,
  isWordChainTest,
} from "@/lib/domain";
import type {
  AltoElLapizLetter,
  CinemaClip,
  MobilePilotOption,
  MobilePilotResponse,
  OrderingVideo,
  PriceImage,
  LaUnionPairs,
  WhatNextOptions,
} from "@/lib/domain";

type SessionStatus = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "answers" | "solution";

const euroFormat = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const videoLabelClass = "pointer-events-none absolute top-3 left-3 rounded-lg bg-black/80 px-3 py-1.5 text-sm font-bold text-white md:text-lg";

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function isProjectionVisible() {
  return !document.hidden;
}

function playChime(context: AudioContext, notes: number[], volume: number) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = "sine";
  notes.forEach((note, index) => {
    oscillator.frequency.setValueAtTime(note, now + index * 0.11);
  });
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.12 * volume), now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.45);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}

function PriceProductGallery({ items, reveal = false }: { items: PriceImage[]; reveal?: boolean }) {
  return (
    <div className={`mx-auto grid max-w-6xl grid-cols-2 ${reveal ? "mt-4 gap-3 md:grid-cols-3 lg:grid-cols-5" : "mt-8 gap-5 md:grid-cols-3"}`}>
      {items.map(({ mediaUrl, mediaName, price }, index) => (
        <figure key={`${mediaUrl}-${index}`} className="min-w-0 overflow-hidden rounded-2xl bg-black/10 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl} alt={mediaName || `Producto ${index + 1}`}
            className={`w-full rounded-xl object-contain ${reveal ? "h-[clamp(5rem,18dvh,12rem)]" : "h-48 md:h-64"}`} />
          {reveal && <figcaption className="mt-2 rounded-xl bg-[#173F32] px-2 py-1 text-center text-lg font-black text-white tabular-nums md:text-2xl">{price === undefined ? "Precio no disponible" : euroFormat.format(price)}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

export default function TvPage() {
  const [sessionCode, setSessionCode] = useState("");
  const [autoConnectCode, setAutoConnectCode] = useState("");
  const [surprise,setSurprise] = useState(false);
  const [screenUid,setScreenUid] = useState("");
  const [screenClient,setScreenClient] = useState<ReturnType<typeof getTvFirebase>>();
  const pictureDb = screenClient?.db ?? db;
  const pictureAuth = screenClient?.auth ?? auth;
  const [mediaPaused,setMediaPaused] = useState(false);
  const [clueId,setClueId] = useState("");
  const [pausedSeconds,setPausedSeconds] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [contestName, setContestName] = useState("");
  const [contestSubtitle, setContestSubtitle] = useState("");
  const [contestTestCount, setContestTestCount] = useState(0);
  const [showJoinQr, setShowJoinQr] = useState(false);
  const [openingScreen, setOpeningScreen] = useState<OpeningScreen>("lobby");
  const [status, setStatus] = useState<SessionStatus>("waiting");
  const [phase, setPhase] = useState<Phase | null>(null);
  const [activeTestId, setActiveTestId] = useState("");
  const [roundStartedAt, setRoundStartedAt] = useState(0);
  const [remoteIntroductionReplay, setRemoteIntroductionReplay] = useState(0);
  const [responseProgress, setResponseProgress] = useState(() => readResponseProgress(null));
  const [testProgress, setTestProgress] = useState<ContestTestProgress | null>(null);
  const [intermission, setIntermission] = useState(false);
  const [answerRevealIndex, setAnswerRevealIndex] = useState(0);
  const [orderingPlaybackIndex, setOrderingPlaybackIndex] = useState(0);
  const [cinemaPlaybackIndex, setCinemaPlaybackIndex] = useState(0);
  const [showScores, setShowScores] = useState(true);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [ambience, setAmbience] = useState(DEFAULT_AMBIENCE);
  const { animations: animationsEnabled, musicUrl: backgroundMusicUrl, musicEnabled: backgroundMusicEnabled, soundEffects: soundEffectsEnabled, muted: mediaMuted } = ambience;
  const mediaVolume = ambience.volume / 100;
  const [introductionReplay, setIntroductionReplay] = useState(0);
  const [welcomeReplay, setWelcomeReplay] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const projectionVisible = useSyncExternalStore(subscribeToVisibility, isProjectionVisible, () => true);
  const [soundReady, setSoundReady] = useState(false);
  const projectionRef = useRef<HTMLElement>(null);
  const audioContextRef = useRef<AudioContext>(null);
  const mediaRef = useRef<HTMLMediaElement>(null);
  const backgroundMusicRef = useRef<HTMLAudioElement>(null);
  const previousPhaseRef = useRef<Phase | null>(null);
  const autoConnectStartedRef = useRef("");
  const [teams, setTeams] = useState<{ id: string; name: string; score: number }[]>([]);
  const [lobbyMembers, setLobbyMembers] = useState<Record<string, string[]>>({});
  const [answers, setAnswers] = useState<{ id: string; testId: string; value: string; teamId: string | null; authUid: string; participantName: string; submittedAt: number }[]>([]);
  const [storedProjection, setTest] = useState<{
    name: string;
    mechanicTitle: string;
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
    cinemaItems: CinemaClip[];
    isAltoElLapiz: boolean;
    isLaLista: boolean;
    altoLetter: AltoElLapizLetter;
    altoTheme: string;
    answerDeadline: number;
    participationMode: string;
    isWhatNext: boolean;
    whatNextStage: "preview" | "question" | "fullVideo";
    whatNextPreviewUrl: string;
    whatNextPreviewName: string;
    whatNextPreviewType: string;
    whatNextOptions: WhatNextOptions;
    telephone: TelephoneProgress | null;
    lastStanding: StandingView | null;
    isMobilePilot: boolean;
    pilotCorrectOption: MobilePilotOption | null;
    pilotOptions: ReturnType<typeof readPilotSettings>["answers"];
    pilotResponses: MobilePilotResponse[];
    isMilOjos: boolean;
    observationRun: string;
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
    topTenResults: TopTenResult[] | null;
    topTenReview: TopTenResult[] | null;
    clueIndex: number;
    pasitoWinners: PasitoWinner[];
    pasitoReplies: PasitoReply[] | null;
  } | null>(null);
  const tvProjection = useMemo(() => storedProjection && {
    ...storedProjection,
    cinemaItems: storedProjection.cinemaItems.map((item, index) =>
      phase === "test" && index === cinemaPlaybackIndex ? item : { ...item, mediaUrl: "" }),
    orderingItems: storedProjection.orderingItems.map((item, index, clips) =>
      phase === "test" && (index === orderingPlaybackIndex || orderingPlaybackIndex >= clips.length)
        ? item : { ...item, mediaUrl: "" }),
  }, [storedProjection, phase, cinemaPlaybackIndex, orderingPlaybackIndex]);
  const {data:test,loading:importMediaLoading,failed:importMediaFailed,retry:retryImportMedia} =
    useImportMedia(tvProjection, sessionId, phase, pictureAuth);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failedRun, setFailedRun] = useState("");

  async function confirmVideoEnd(run: string) {
    try {
      const token = await pictureAuth.currentUser?.getIdToken();
      const response = await fetch("/api/observation", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, run, code: sessionCode }),
      });
      if (!response.ok) throw new Error();
      setFailedRun("");
    } catch { setFailedRun(run); }
  }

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
      liveDocument(sessionId,surprise,pictureDb),
      (snapshot) => {
        const data = snapshot.data();
        if (!data) return;

        if (data.status === "waiting" || data.status === "live" || data.status === "finished") {
          setStatus(data.status);
          setMediaPaused(data.mediaPaused === true);
          setPausedSeconds(data.paused ? Math.ceil(data.remainingMs/1000) : 0);
        }
        if (data.activePhase === "introduction" || data.activePhase === "test" || data.activePhase === "answers" || data.activePhase === "solution") {
          setPhase(data.activePhase);
        } else {
          setPhase(null);
        }
        setActiveTestId(data.activeTestId || "");
        setRoundStartedAt(readTimestampMillis(data.roundStartedAt));
        setRemoteIntroductionReplay(Number(data.introductionReplay) || 0);
        setResponseProgress(readResponseProgress(data.responseProgress));
        setTestProgress(readContestTestProgress(data.testProgress));
        setIntermission(Boolean(data.intermissionNextTestId));
        setAccessCode(data.accessCode || "");
        setContestName(data.contestName || "");
        setContestSubtitle(readContestSubtitle(data.contestSubtitle));
        setContestTestCount(Number.isInteger(data.contestTestCount) && data.contestTestCount >= 0 ? data.contestTestCount : 0);
        setShowJoinQr(data.showJoinQr === true);
        setOpeningScreen(readOpeningScreen(data.openingScreen, data.showWelcomeScreen));
        setAnswerRevealIndex(Math.max(0, Number(data.answerRevealIndex) || 0));
        setOrderingPlaybackIndex(Math.min(
          orderingLetters.length,
          Math.max(0, Number(data.orderingPlaybackIndex) || 0),
        ));
        setCinemaPlaybackIndex(Math.min(CINEMA_LETTERS.length, Math.max(0, Number(data.cinemaPlaybackIndex) || 0)));
        setShowScores(data.settings?.showScoresOnTv !== false);
        setDesign(readDesignSettings(data.settings?.design));
        setAmbience(readAmbienceSettings(data.settings?.ambience));

        const activeTest = data.activeTestData;
        setClueId(activeTest?.pasitoClueId ?? "");
        if (!data.activeTestId || !activeTest) {
          setTest(null);
          return;
        }
        const altoPrompt = readAltoElLapizPrompt(
          `${typeof activeTest.altoLetter === "string" ? activeTest.altoLetter : "A"}\n${typeof activeTest.altoTheme === "string" ? activeTest.altoTheme : ""}`,
        );
        const mechanicTitle = typeof activeTest.mechanicTitle === "string" ? activeTest.mechanicTitle : activeTest.name || "";
        const mechanicId = readTestMechanicId(activeTest.mechanicId, mechanicTitle);
        setTest({
          mechanicTitle,
          telephone: activeTest.telephone ?? null,
          lastStanding: activeTest.lastStanding ?? null,
          name: readTestName(activeTest.name || "Prueba activa"),
          type: activeTest.type || "",
          mechanicId,
          presentation: readTestPresentation(activeTest.presentation, mechanicTitle, mechanicId),
          description: activeTest.description || "",
          points: readTestPoints(activeTest.points, mechanicId === "drawing_telephone" ? 0 : 1),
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
          cinemaItems: readCinemaItems(activeTest.cinemaItems),
          isAltoElLapiz:
            activeTest.isAltoElLapiz === true ||
            isAltoElLapizTest(mechanicTitle || ""),
          isLaLista:
            activeTest.isLaLista === true || isLaListaTest(mechanicTitle || ""),
          altoLetter: altoPrompt.letter,
          altoTheme: altoPrompt.theme,
          answerDeadline: readTimestampMillis(activeTest.answerDeadline),
          participationMode: activeTest.participationMode || data.settings?.participationMode || "team",
          performance: readPerformanceRound(activeTest.performance),
          advanced: activeTest.advanced ?? {},
          topTenResults: Array.isArray(activeTest.topTenResults) ? readTopTenResults(activeTest.topTenResults) : null,
          topTenReview: Array.isArray(activeTest.topTenReview) ? readTopTenResults(activeTest.topTenReview) : null,
          clueIndex: Number(activeTest.pasitoClueIndex) || 0,
          pasitoWinners: readPasitoWinners(activeTest.pasitoWinners, activeTest.pasitoWinner),
          pasitoReplies: readPasitoReplies(activeTest.pasitoReplies),
          isWhatNext:
            activeTest.isWhatNext === true || isWhatNextTest(mechanicTitle || ""),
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
          isMilOjos: activeTest.isMilOjos === true || isMilOjosTest(mechanicTitle || ""),
          observationRun: activeTest.observationEnded ? "" : activeTest.observationRun || "",
          isAlPieDeLaLetra:
            activeTest.isAlPieDeLaLetra === true ||
            isAlPieDeLaLetraTest(mechanicTitle || ""),
          karaokeStage: activeTest.karaokeStage === true,
          isElPrecioJusto:
            activeTest.isElPrecioJusto === true ||
            isElPrecioJustoTest(mechanicTitle || ""),
          priceItems: readPriceImages(activeTest.priceItems),
          priceTotal:
            typeof activeTest.priceTotal === "number" &&
            Number.isFinite(activeTest.priceTotal)
              ? activeTest.priceTotal
              : null,
          isLaUnion:
            activeTest.isLaUnion === true ||
            isLaUnionTest(mechanicTitle || "", activeTest.mechanicId),
          laUnionPairs: readLaUnionPairs(activeTest.solution || ""),
          laUnionLabels: readLaUnionLabels(activeTest.laUnionLabels ?? activeTest.content),
        });
      },
      () => {
        if (surprise) { setSessionId(""); setTest(null); setPhase(null); }
        setError(surprise ? "Televisión desvinculada." : "Se perdió la conexión con la sesión.");
      },
    );

    const unsubscribeTeams = onSnapshot(
      collection(pictureDb, "sessions", sessionId, "teams"),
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
  }, [sessionId,surprise,pictureDb]);

  useEffect(() => {
    if (!sessionId || status !== "waiting" || openingScreen !== "lobby") return;
    return onSnapshot(doc(pictureDb, "sessions", sessionId, "lobby", "roster"),
      (snapshot) => setLobbyMembers(snapshot.data()?.membersByTeam ?? {}),
      () => setLobbyMembers({}));
  }, [sessionId, status, openingScreen, pictureDb]);

  useEffect(() => {
    if (!sessionId || !screenUid || !surprise) return;
    function disconnect() {
      setSessionId(""); setTest(null); setPhase(null); setError("Televisión desvinculada.");
    }
    return onSnapshot(doc(pictureDb,"sessions",sessionId,"screens",screenUid), snapshot => {
      if (!snapshot.metadata.fromCache && !snapshot.data()?.enabled) disconnect();
    },disconnect);
  },[sessionId,screenUid,surprise,pictureDb]);

  useEffect(() => {
    const media = mediaRef.current;
    if (!surprise || !media || phase !== "test") return;
    if (mediaPaused) media.pause();
    else if (!media.ended && media.paused) void media.play().catch(() => undefined);
  },[mediaPaused,surprise,phase,test?.mediaUrl,test?.whatNextPreviewUrl,cinemaPlaybackIndex,orderingPlaybackIndex]);

  const hasPasitoReplies = Boolean(test?.pasitoReplies);
  const topTenRound = test?.mechanicId === "top_ten";
  useEffect(() => {
    if (!sessionId || phase !== "answers" || !activeTestId || hasPasitoReplies || topTenRound) return;

    return onSnapshot(
      query(
        collection(pictureDb, "sessions", sessionId, "answers"),
        where("testId", "==", activeTestId),
      ),
      (snapshot) => {
        setAnswers(
          snapshot.docs
            .map((answer) => ({
              id: answer.id,
              testId: answer.data().testId || "",
              value: answer.data().value || "",
              teamId: answer.data().teamId || null,
              authUid: answer.data().authUid || "",
              participantName: answer.data().participantName || "",
              submittedAt: answer.data().submittedAt?.toMillis?.() || 0,
            }))
            .sort((first, second) => first.submittedAt - second.submittedAt),
        );
      },
      () => setError("No se pudieron mostrar las respuestas de los equipos."),
    );
  }, [sessionId, phase, activeTestId, hasPasitoReplies, topTenRound,pictureDb]);

  useEffect(() => {
    if (mediaRef.current) mediaRef.current.volume = mediaVolume;
    if (backgroundMusicRef.current) backgroundMusicRef.current.volume = mediaVolume;
  }, [mediaVolume, backgroundMusicUrl, backgroundMusicEnabled, test?.mediaUrl, test?.whatNextStage,
    orderingPlaybackIndex, cinemaPlaybackIndex, activeTestId, phase]);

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

  useEffect(() => () => {
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context) {
      context.onstatechange = null;
      if (context.state !== "closed") void context.close().catch(() => undefined);
    }
  }, []);

  function activateSound(testSound = false) {
    const autoplayMedia = projectionRef.current?.querySelectorAll<HTMLMediaElement>(
      "audio[autoplay], video[autoplay], audio[data-tv-sound]",
    );
    for (const media of autoplayMedia ?? []) {
      if (!mediaPaused && !media.muted && media.paused && !media.ended) void media.play().catch(() => undefined);
    }

    try {
      const context = audioContextRef.current ??= new window.AudioContext();
      const updateSoundState = () => setSoundReady(context.state === "running");
      context.onstatechange = updateSoundState;
      void context.resume().then(() => {
        updateSoundState();
        if (testSound && context.state === "running") playChime(context, [523.25, 659.25], mediaVolume);
      }).catch(() => setSoundReady(false));
    } catch {
      setSoundReady(false);
    }
  }

  useEffect(() => {
    const previousPhase = previousPhaseRef.current;
    previousPhaseRef.current = phase;
    const audioContext = audioContextRef.current;
    if (!phase || !previousPhase || phase === "introduction" || phase === previousPhase ||
        !soundEffectsEnabled || mediaMuted || !mediaVolume || audioContext?.state !== "running") return;

    try {
      const notes = phase === "solution" ? [523.25, 659.25, 783.99] : phase === "test" ? [440, 554.37] : [392, 493.88];
      playChime(audioContext, notes, mediaVolume);
    } catch (soundError) {
      console.warn("No se pudo reproducir el efecto de fase.", soundError);
    }
  }, [phase, soundEffectsEnabled, mediaMuted, mediaVolume]);

  const standingTurn = test?.lastStanding?.turn;
  const standingVerdict = test?.lastStanding?.verdict;
  useEffect(() => {
    const context = audioContextRef.current;
    if (!standingTurn || !standingVerdict || phase !== "test" || !soundEffectsEnabled || mediaMuted ||
      !mediaVolume || context?.state !== "running") return;
    playChime(context, standingVerdict === "correct" ? [587.33, 783.99] : [293.66, 196], mediaVolume);
  }, [standingTurn, standingVerdict, phase, soundEffectsEnabled, mediaMuted, mediaVolume]);

  const connectToSession = useCallback(async (codeOverride?: string) => {
    const code = codeOverride || sessionCode;
    if (code.length !== 6) return;

    setBusy(true);
    setError("");

    try {
      const ticket = new URLSearchParams(location.hash.slice(1)).get("pair");
      const pairing = new URLSearchParams(location.search).get("session") === code ? ticket : null;
      let session;
      if (!pairing) {
        await getSessionUser();
        const snapshot = await getDocs(query(
          collection(db, "sessions"),
          where("accessCode", "==", code),
          where("status", "in", ["waiting", "live"]),
        ));
        session = snapshot.docs[0];
      }
      let client;
      let uid = "";
      if (!session && surpriseQaClient) {
        client = getTvFirebase();
        await client.auth.authStateReady();
        const user = client.auth.currentUser ?? (pairing ? (await signInAnonymously(client.auth)).user : null);
        if (!user?.isAnonymous) {
          setError("Abre el enlace de TV generado en Presentador para vincular esta pestaña.");
          return;
        }
        uid = user.uid;
        session = await resolveSurpriseRoom(code,"tv",pairing,client);
      }

      if (!session) {
        setError("No encontramos una sesión abierta con ese código.");
        return;
      }

      const protectedRoom = session.data().surprise === true;
      if (ticket) history.replaceState(history.state,"",location.pathname+location.search);
      setScreenClient(client);
      setScreenUid(uid);
      setSurprise(protectedRoom);
      setTeams([]);
      setLobbyMembers({});
      setAnswers([]);
      setSessionId(session.id);
      setSessionCode(code);
    } catch (connectError) {
      setError(connectError instanceof Error && connectError.message.startsWith("El enlace de TV")
        ? connectError.message : "No se pudo conectar. Comprueba el código o solicita un nuevo enlace de TV.");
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

  const receipts = useSurpriseProgress(sessionId,activeTestId,clueId,surprise && phase === "test",pictureDb);

  if (!sessionId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#173F32] px-5 text-[#F6EEDC]">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            activateSound();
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

  const lastStandingRound = test?.mechanicId === "last_standing";
  const phaseLabel = phase === "introduction" ? "Introducción" : phase === "test" ? "Prueba" : phase === "answers" ? "Respuestas"
    : test?.mechanicId === "drawing_telephone" ? "Cadena revelada" : lastStandingRound ? "Resultado" : "Solución";
  const imageGuess = isImageGuessTest(test?.mechanicTitle || "", test?.mechanicId);
  const scene = getPresentationScene(test?.name || "", test?.mechanicId, test?.presentation?.scene);
  const titleOnlyIntroduction = phase === "introduction" && Boolean(scene);
  const moviePoster = usesMoviePoster(test?.mechanicTitle || "");
  const wordChainTest = isWordChainTest(test?.mechanicTitle || "");
  const orderingTest = isOrderingTest(test?.mechanicTitle || "", test?.mechanicId);
  const orderingClip = phase === "test" && orderingTest ? test?.orderingItems[orderingPlaybackIndex] : undefined;
  const cinemaTest = isCinemaTest(test?.mechanicTitle || "");
  const cinemaClip = phase === "test" && cinemaTest ? test?.cinemaItems[cinemaPlaybackIndex] : undefined;
  const playingClip = orderingClip || cinemaClip;
  const orderingMosaic = phase === "test" && orderingTest && !playingClip;
  const altoElLapizTest =
    test?.isAltoElLapiz === true || isAltoElLapizTest(test?.mechanicTitle || "");
  const laListaTest = test?.isLaLista === true || isLaListaTest(test?.mechanicTitle || "");
  const whatNextTest =
    test?.isWhatNext === true || isWhatNextTest(test?.mechanicTitle || "");
  const whatNextVideo = whatNextTest && test &&
    ((phase === "test" && test.whatNextStage !== "question") ||
      (surprise && phase === "solution" && test.whatNextStage === "fullVideo"))
    ? test.whatNextStage === "preview"
      ? { url: test.whatNextPreviewUrl, label: "Fragmento" }
      : { url: test.mediaUrl, label: "Vídeo completo" }
    : null;
  const songGuessTest = isSongGuessTest(test?.mechanicTitle || "", test?.mechanicId);
  const alPieDeLaLetraTest = test?.isAlPieDeLaLetra === true;
  const milOjosTest = test?.isMilOjos === true;
  const advancedRound = isAdvancedRound(test?.mechanicId);
  const geoGuessrTest = !advancedRound && isGeoGuessrTest(test?.mechanicTitle || "");
  const geoGuessrAnswers = readGeoGuessrAnswers(test?.solution || "");
  const elPrecioJustoTest = test?.isElPrecioJusto === true;
  const laUnionTest = test?.isLaUnion === true;
  const laUnionBoard = laUnionTest && (phase === "test" || phase === "solution");
  const laUnionAnswers = laUnionTest && phase === "answers";
  const individualAnswers = test?.participationMode === "individual";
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
  const silhouetteRound = test?.mechanicId === "silhouette";
  const pasitoRound = isPasitoAPasitoTest(test?.mechanicTitle || "");
  const telephoneRound = test?.mechanicId === "drawing_telephone";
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
    ((topTenRound && phase !== "introduction") ||
      ((advancedRound || choiceRound || performanceRound || mathRound || riddleRound || milOjosTest) && (phase === "test" || phase === "solution")))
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
        ? test?.content || (imageGuess ? defaultImageGuessPrompt(test?.mechanicTitle || "") : "")
        : test?.description;
  const phaseMediaUrl = lastStandingRound || phase === "answers" || orderingTest || cinemaTest || whatNextTest || (test?.mechanicId === "geo_pin" && phase === "solution")
    ? ""
    : milOjosTest
      ? phase === "test"
        ? test?.mediaUrl
        : ""
    : moviePoster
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
  const phaseMediaIsImage = imageGuess || test?.mediaType.startsWith("image/");
  const phaseMediaIsAudio = test?.mediaType.startsWith("audio/");
  const phaseVideoUrl = !phaseMediaIsImage && !phaseMediaIsAudio ? phaseMediaUrl : "";
  const videoPhase = status === "live" && Boolean(playingClip || whatNextVideo || phaseVideoUrl);
  const largeQuestionImage = phase === "test" && Boolean(phaseMediaUrl) && test?.mediaType.startsWith("image/") && isCommonSenseTest(test.mechanicTitle);
  const phaseMediaName = orderingTest || whatNextTest
    ? ""
    : moviePoster
    ? test?.mediaName
    : imageGuess
      ? phase === "test"
        ? test?.logoMysteryImageName
        : test?.logoSolutionImageName
      : test?.mediaName;
  const displayedAnswers = answers
    .filter((answer) => answer.testId === activeTestId)
    .filter((answer) => individualAnswers || answer.teamId)
    .filter((answer, index, list) => individualAnswers || list.findIndex((entry) => entry.teamId === answer.teamId) === index)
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
  const livePhase = phase ?? "test";
  const activePresentation = phase === "introduction" ? test?.presentation : null;
  const stageBackground = presentationBackdrop(design.primaryColor, activePresentation);
  const mainTextColor = activePresentation?.backgroundImageUrl ? "#FFFFFF" : contrastInk(stageBackground);
  const mutedTextColor = `color-mix(in srgb, ${mainTextColor} 76%, transparent)`;
  const softPanelColor = `color-mix(in srgb, ${mainTextColor} 12%, transparent)`;
  const activeLayout = phaseLayout(design, livePhase);
  const panelStyle = phasePanelStyle(design, livePhase, stageBackground);
  const useTitleCard = phase === "introduction" && activeLayout !== "Bienvenida";
  const panelHighlight = readableAccent(design.accentColor, panelStyle.backgroundColor === "transparent" ? stageBackground : String(panelStyle.backgroundColor));
  const introInk = useTitleCard ? String(panelStyle.color) : mainTextColor;
  const winners = teams.filter(team => team.score === teams[0]?.score);
  const leaderboardVisible = showScores && design.scoreboard !== "Oculto" && teams.length > 0;
  const roundScreen = status === "live" && Boolean(test) && phase !== "introduction";
  const fullLeaderboard = design.scoreboard === "Clasificación completa";
  const isLobby = status === "waiting" && openingScreen === "lobby";
  const soundControlVisible = (!soundReady || isLobby) && !mediaMuted && mediaVolume > 0 && status !== "finished";
  const joinAccess = status !== "finished" && showJoinQr && accessCode && typeof window !== "undefined"
    ? { code: accessCode, url: `${window.location.origin}/join?session=${accessCode}` }
    : undefined;
  const leaderboardCount = fullLeaderboard ? teams.length : 3;
  const phaseTransitionClass = transitionClass(ambience);
  const animateIntroduction = projectionVisible && animationsEnabled && test?.presentation?.animation !== "ninguna";
  const introductionRun = `${sessionId}/${activeTestId}/${roundStartedAt}/${remoteIntroductionReplay}`;
  const introductionKey = `${introductionRun}/${introductionReplay}`;
  const playIntroduction = projectionVisible && status === "live" && phase === "introduction" && test && !mediaMuted
    && mediaVolume > 0 && (soundEffectsEnabled || test.presentation?.soundMode === "file");
  const currentResponseProgress = responseProgress.scope === responseProgressScope(activeTestId, roundStartedAt, test?.clueIndex ?? 0)
    ? responseProgress : null;
  const respondedTeamIds = new Set(surprise ? receipts.teamIds : currentResponseProgress?.teamIds);
  const teamResponses = teams.filter(({ id }) => respondedTeamIds.has(id)).length;
  const individualResponses = surprise ? receipts.count : currentResponseProgress?.participantCount ?? 0;
  const responseStatus = status === "live" && phase === "test" && !test?.advanced.auction && (
    (test?.participationMode === "team" && teams.length > 0) || test?.participationMode === "individual"
  ) && (
    <aside aria-label="Estado de las respuestas" className="min-w-0 max-w-full px-3 py-1.5 text-left"
      style={{ backgroundColor: softPanelColor, borderRadius: "var(--look-radius)" }}>
      <p role="status" className="text-sm font-black">
        {individualAnswers
          ? `${individualResponses} ${individualResponses === 1 ? "participante ha respondido" : "participantes han respondido"}`
          : `${teamResponses} de ${teams.length} equipos han respondido`}
      </p>
      {!individualAnswers && (
        <ul className="mt-1 flex max-h-[16dvh] flex-wrap gap-1 overflow-y-auto">
          {teams.map(({ id, name }) => {
            const responded = respondedTeamIds.has(id);
            return (
              <li key={id} className="inline-flex max-w-full items-center gap-1 rounded-full border border-current/20 px-2 py-0.5 text-sm font-bold wrap-anywhere"
                style={responded ? { backgroundColor: design.accentColor, color: contrastInk(design.accentColor) } : undefined}>
                {responded && <Check size={14} className="shrink-0" aria-hidden="true" />}
                {name}<span className="sr-only">{responded ? " ha respondido" : " pendiente de responder"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
  const answerTimer = phase === "test" && test && test.answerDeadline > 0 && currentTime > 0 && (
    <div
      role="timer"
      aria-label={`Tiempo restante: ${Math.floor(answerSecondsRemaining / 60)} minutos y ${answerSecondsRemaining % 60} segundos`}
      className={`w-fit rounded-full font-black tabular-nums ${
        playingClip ? "absolute top-3 right-3 px-3 py-1 text-base md:text-xl"
          : topTenRound ? "inline-flex items-center gap-3 px-4 py-1 text-3xl md:text-5xl"
          : "px-4 py-1 text-xl md:text-3xl"
      } ${answerSecondsRemaining <= 10 ? "bg-[#9B4E3D] text-white" : ""}`}
      style={answerSecondsRemaining <= 10
        ? undefined
        : { backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}
    >
      {topTenRound && <span className="text-sm font-bold md:text-lg">Tiempo</span>}
      <span>{Math.floor(answerSecondsRemaining / 60)}:{String(answerSecondsRemaining % 60).padStart(2, "0")}</span>
    </div>
  );
  const progressBadge = status === "live" && test && !isMobilePilot && testProgress && (
    <p role="status" data-test-progress
      className={`${roundScreen ? "" : "fixed top-3 left-3 z-[70] md:top-5 md:left-5"} flex w-fit shrink-0 items-baseline gap-2 rounded-xl border border-[#F6EEDC]/70 px-3 py-1.5 text-sm font-black shadow-lg shadow-black/25`}
      style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}>
      <span className="text-xs uppercase tracking-wider">Prueba</span>
      <span className="text-xl leading-none tabular-nums">{testProgress.number} <span className="text-xs">de {testProgress.total}</span></span>
    </p>
  );
  const scoreboard = leaderboardVisible && !titleOnlyIntroduction && status !== "waiting" && (
    <aside aria-label={fullLeaderboard ? "Clasificación completa" : "Marcador"}
      tabIndex={roundScreen && fullLeaderboard ? 0 : undefined}
      className={`min-w-0 text-left backdrop-blur ${roundScreen
        ? `ml-auto px-3 py-1.5 ${fullLeaderboard ? "max-h-[22dvh] overflow-y-auto" : ""}`
        : "absolute right-6 top-6 z-10 max-h-[82vh] max-w-[36vw] overflow-y-auto p-4"}`}
      style={{ backgroundColor: softPanelColor, borderRadius: "var(--look-radius)" }}>
      <p className="text-xs font-black uppercase tracking-widest" style={{ color: mutedTextColor }}>
        {fullLeaderboard ? "Clasificación completa" : "Marcador"}
      </p>
      <ol className={roundScreen ? "flex flex-wrap gap-x-5 gap-y-1.5" : "mt-2 space-y-1.5"}>
        {teams.slice(0, leaderboardCount).map((team, index) => (
          <li key={team.id} className={`flex min-w-0 justify-between gap-3 text-base font-bold ${roundScreen ? "max-w-60" : ""}`}>
            <span className={roundScreen && !fullLeaderboard ? "truncate" : "min-w-0 wrap-anywhere"}>{index + 1}. {team.name}</span>
            <span className="shrink-0 text-lg" style={{ color: readableAccent(design.accentColor, stageBackground) }}>{team.score}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
  const pointsBadge = test && test.points > 0 && !isMobilePilot && !titleOnlyIntroduction && !laUnionAnswers && (
    <p className={`w-fit rounded-full px-4 py-1.5 text-sm font-black ${roundScreen ? "" : "mx-auto mt-4"}`}
      style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}>
      {topTenRound ? `Hasta ${test?.points ?? TOP_TEN_FULL_POINTS} puntos`
        : cinemaTest ? "Hasta 3 puntos" : `${test.points} ${test.points === 1 ? "punto" : "puntos"}`}
    </p>
  );

  return (
    <main
      ref={projectionRef}
      data-presentation-root
      data-contest-motion={animationsEnabled ? "on" : "off"}
      data-layout={activeLayout}
      data-lobby-sound={isLobby && soundControlVisible ? "visible" : undefined}
      data-tv-round={roundScreen ? phase : undefined}
      className={`relative flex min-h-dvh w-full flex-col items-center text-center ${videoPhase
        ? "h-dvh gap-2 overflow-auto px-3 py-2 md:px-4 md:py-3"
        : `justify-center overflow-hidden ${roundScreen ? "gap-3 px-4 py-3 md:px-8" : "px-8 py-12"}`}`}
      style={{ ...lookColors(design), ...motionTiming(ambience), backgroundColor: stageBackground, color: mainTextColor,
        backgroundImage: presentationBackgroundImage(activePresentation), backgroundSize: "cover", backgroundPosition: "center" }}
    >
      {pausedSeconds > 0 && <p role="status" className="fixed top-3 left-4 z-50 rounded-xl bg-[#173F32] p-3 text-white">En pausa · quedan {pausedSeconds} s</p>}
      {importMediaFailed && <p role="alert">No se pudo cargar el recurso privado. Comprueba el acceso de la TV. <button onClick={retryImportMedia}>Reintentar</button></p>}
      {soundControlVisible && (
        <button type="button" onClick={() => activateSound(isLobby)}
          className="fixed right-3 bottom-3 z-[110] inline-flex items-center gap-2 rounded-full bg-[#F6EEDC] px-4 py-2 text-sm font-black text-[#173F32] shadow-lg">
          <Volume2 size={16} aria-hidden="true" /> {soundReady ? "Probar sonido en la TV" : "Activar sonido en la TV"}
        </button>
      )}
      {status === "live" && intermission && <IntermissionPresentation animate={animationsEnabled} />}
      {roundScreen && (progressBadge || responseStatus || scoreboard) ? (
        <div className="flex w-full max-w-screen-2xl shrink-0 flex-wrap items-start gap-2">
          {progressBadge}{responseStatus}{scoreboard}
        </div>
      ) : <>{progressBadge}{scoreboard}</>}
      {status === "live" && phase === "introduction" && test && (
        <PresentationScenery
          key={introductionKey}
          title={test.name}
          mechanicId={test.mechanicId}
          selectedScene={scene}
          animate={animateIntroduction}
          accentColor={design.accentColor}
          backgroundGradientColor={test.presentation?.backgroundGradientColor}
        />
      )}
      {playIntroduction && (
        <PresentationPlayback
          key={introductionRun}
          title={test.name}
          mechanicId={test.mechanicId}
          settings={test.presentation}
          animate={animateIntroduction}
          volume={mediaVolume}
          autoPlay
          onReplay={() => {
            if (!soundReady) activateSound();
            setIntroductionReplay((value) => value + 1);
          }}
        />
      )}
      {joinAccess && !isLobby && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#102C24]/95 p-6 text-center text-[#173F32] backdrop-blur-sm md:p-12">
          <section className="w-full max-w-3xl rounded-[2rem] p-8 shadow-2xl md:p-12" style={{ backgroundColor: design.backgroundColor, color: contrastInk(design.backgroundColor) }}>
            <p className="text-sm font-black uppercase tracking-[0.3em] opacity-75">
              ¡Noshe de Trivia!
            </p>
            <h1 className="mt-4 text-4xl font-black md:text-6xl">
              ¡Únete al concurso!
            </h1>
            <p className="mt-3 text-lg opacity-80">
              Escanea el QR con tu móvil o introduce el código.
            </p>
            <div className="mx-auto mt-8 w-fit rounded-3xl bg-white p-5 shadow-lg">
              <QRCodeSVG
                value={joinAccess.url}
                size={280}
                bgColor="#FFFFFF"
                fgColor="#173F32"
                level="M"
              />
            </div>
            <p className="mt-8 text-sm font-black uppercase tracking-[0.25em] opacity-75">
              Código de acceso
            </p>
            <p className="mt-2 text-5xl font-black tracking-[0.3em] md:text-7xl">
              {joinAccess.code}
            </p>
          </section>
        </div>
      )}
      {status === "waiting" && openingScreen !== "lobby" && (
        <ContestOpening key={openingScreen + welcomeReplay} screen={openingScreen} title={contestName}
          subtitle={contestSubtitle} testCount={contestTestCount} design={design} ambience={ambience} />
      )}
      {status === "waiting" && openingScreen === "welcome" && (
        <ContestWelcomePlayback key={sessionId} ambience={ambience} autoPlay
          onReplay={() => {
            if (!soundReady) activateSound();
            setWelcomeReplay((value) => value + 1);
          }} />
      )}

      {isLobby && (
        <ContestLobby title={contestName} subtitle={contestSubtitle} design={design} ambience={ambience}
          access={joinAccess} teams={teams.map(({ id, name }) => ({
            id, name, members: Object.hasOwn(lobbyMembers, id) ? lobbyMembers[id] : [],
          }))} />
      )}

      {status === "live" && test && (
        <div className={`relative w-full ${videoPhase
          ? "flex min-h-0 flex-1 flex-col"
          : `${roundScreen ? "my-auto " : ""}${orderingMosaic ? "max-w-screen-2xl" : laUnionBoard || laUnionAnswers ? "max-w-6xl" : "max-w-5xl"}`}`}>
          {phase === "test" && !mediaPaused && !pausedSeconds && !videoPhase && !orderingTest && !cinemaTest && !whatNextTest &&
            !phaseMediaIsAudio && !test.mediaType.startsWith("video/") &&
            (backgroundMusicUrl ? backgroundMusicEnabled : ambience.defaultMelody) && (
              <audio
                ref={backgroundMusicRef}
                onLoadedMetadata={event => { event.currentTarget.volume = mediaVolume; }}
                autoPlay loop muted={mediaMuted}
                src={backgroundMusicUrl || (telephoneRound ? "/audio/telefono-roto-bucle.mp3" : "/audio/tertulia.mp3")}
              />
          )}
          {playingClip ? (
            <div className="tv-featured-video">
              <h1 className="sr-only">{test.name}</h1>
              {playingClip.mediaUrl ? (
                <video
                  key={`${activeTestId}-${playingClip.letter}`}
                  ref={(element) => { mediaRef.current = element; }}
                  src={playingClip.mediaUrl}
                  autoPlay={!mediaPaused}
                  controls={!surprise}
                  playsInline
                  muted={mediaMuted}
                  aria-label={`Fragmento de vídeo ${playingClip.letter}`}
                />
              ) : (
                <p className="absolute inset-0 grid place-items-center px-4 text-xl font-bold text-white">
                {importMediaLoading ? "Cargando fragmento…" : !importMediaFailed && `Falta configurar el vídeo ${playingClip.letter}`}
                </p>
              )}
              <p className={videoLabelClass}>
                Fragmento {playingClip.letter} · {cinemaClip ? cinemaPlaybackIndex + 1 : orderingPlaybackIndex + 1} de {cinemaClip ? CINEMA_LETTERS.length : test.orderingItems.length}
              </p>
              {answerTimer}
            </div>
          ) : (
          <div key={activeTestId + "/" + phase} className={`${phaseTransitionClass} ${videoPhase ? "tv-video-content" : roundScreen ? "tv-round-content" : ""}`}>
          {roundScreen ? (
            <header className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              {!(isMobilePilot && phase === "test") && (
                <div className="min-w-0">
                  {phase !== "test" && <p className="text-xs font-black uppercase tracking-widest">{phaseLabel}</p>}
                  <h1 className={`leading-tight font-black wrap-anywhere ${videoPhase ? "text-[clamp(1.25rem,2.4vw,2.5rem)]" : "text-[clamp(1.75rem,4vw,3.75rem)]"}`}>{test.name}</h1>
                </div>
              )}
              {answerTimer}
              {pointsBadge}
            </header>
          ) : (
          <>
          {!titleOnlyIntroduction && <p className="text-sm font-black uppercase tracking-[0.3em]">{phaseLabel}</p>}
          <div className={useTitleCard ? "mx-auto mt-5 w-fit max-w-full px-6 py-5 md:px-12" : undefined} style={useTitleCard ? panelStyle : undefined}>
          <TestPresentationTitle
            key={phase === "introduction" ? introductionKey : `${activeTestId}-${phase || "pending"}`}
            title={test.name}
            mechanicId={test.mechanicId}
            mechanicTitle={test.mechanicTitle}
            selectedScene={scene}
            type={test.type}
            level="h1"
            animate={phase === "introduction" && animateIntroduction}
            animation={phase === "introduction" ? test.presentation?.animation : "tematica"}
            font={phase === "introduction" ? test.presentation?.font : undefined}
            fontSize={phase === "introduction" ? test.presentation?.fontSize : undefined}
            titleColor={phase === "introduction" ? test.presentation?.titleColor || introInk : undefined}
            hero={phase === "introduction"}
            accentColor={design.accentColor}
            className={`${activeLayout === "Minimalista" ? "text-4xl md:text-6xl" : "text-5xl md:text-8xl"} ${
              phase === "introduction" ? "mt-1" : "mt-5"
            }`}
          />
          </div>
          {test.type && !titleOnlyIntroduction && !laUnionTest && <p className="mt-4 text-lg" style={{ color: mutedTextColor }}>{test.type}</p>}
          {pointsBadge}
          </>
          )}
          {cinemaTest && phase === "test" && (
            <div className="mx-auto max-w-3xl rounded-3xl p-5" style={panelStyle}>
              <p className="text-xl font-black md:text-3xl">
                {test.participationMode === "oral" ? "Decid el título de las siete películas en voz alta." : "Enviad los títulos de las siete películas desde el móvil."}
              </p>
              <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Fragmentos de la A a la G">
                {CINEMA_LETTERS.map((letter) => <li key={letter} className="rounded-lg bg-black/10 px-4 py-2 text-xl font-black">{letter}</li>)}
              </ul>
            </div>
          )}
          {advancedRound && (phase === "test" || phase === "solution") && (
            <AdvancedRoundScreen key={phase} kind={test.mechanicId} content={test.content} solution={test.solution}
              state={test.advanced} reveal={phase === "solution"} teams={teams} style={panelStyle} />
          )}
          {choiceRound && (phase === "test" || phase === "solution") && (
            <div className="tv-round-choices mx-auto mt-8 max-w-5xl p-4 md:p-6" style={panelStyle}><RoundChoices content={readMultipleChoiceContent(test.content)} correct={phase === "solution" ? test.solution : undefined} /></div>
          )}
          {(mathRound || riddleRound) && (phase === "solution" || (phase === "test" && Boolean(test.content))) && (
            <div className="mx-auto mt-8 max-w-4xl p-6 md:p-10" style={panelStyle}>
              {mathRound && phase === "test" && <p className="mb-4 text-sm font-black uppercase tracking-wider">Sin calculadora</p>}
              {(phase === "solution" ? test.solution : test.content) && (
                <p className={mathRound && phase === "test" ? "whitespace-pre-wrap break-words text-lg leading-snug font-black md:text-2xl lg:text-3xl" : "whitespace-pre-wrap text-2xl font-black md:text-5xl"}>{phase === "solution" ? test.solution : test.content}</p>
              )}
            </div>
          )}
          {silhouetteRound && phase === "test" && (
            <p className="mt-5 text-lg font-black">{test.clueIndex === 0 ? "Pista 1 · Silueta" : "Pista 2 · Imagen borrosa"}</p>
          )}
          {pasitoRound && phase === "test" && (
            <p className="text-sm font-black uppercase tracking-widest">Pista {test.clueIndex + 1}</p>
          )}
          {pasitoRound && phase === "solution" && test.pasitoWinners.length > 0 && (
            <section className="mx-auto max-w-5xl">
              <h2 className="text-xl font-black md:text-3xl">Aciertos en la pista {test.clueIndex + 1}</h2>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {test.pasitoWinners.map(({ answerId, name }) => (
                  <li key={answerId} className="rounded-full px-4 py-2 text-lg font-black wrap-anywhere md:text-2xl"
                    style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}>{name}</li>
                ))}
              </ul>
            </section>
          )}
          {performanceRound && phase === "test" && (
            <section className="mx-auto mt-6 max-w-4xl space-y-3 rounded-[2rem] p-5" style={panelStyle}>
              {performanceTurn ? (
                <>
                  <p className="text-xl font-black md:text-3xl">
                    {performanceTurn.teamName} · {performanceTurn.performerName}
                    {test.mechanicId === "drawing" && ` · Dibujo ${performanceTurn.card + 1} de ${performanceTurn.cards}`}
                  </p>
                  <TurnCountdown endsAt={performanceTurn.endsAt} />
                  {test.mechanicId === "drawing"
                    ? <div className="mx-auto max-w-[min(100%,72vh)]"><DrawingBoard key={performanceTurn.id} sessionId={sessionId} turn={performanceTurn} firestore={pictureDb} /></div>
                    : <p className="font-bold">{test.mechanicId === "taboo" ? "El equipo adivina la palabra en voz alta." : "El equipo adivina la película en voz alta."}</p>}
                </>
              ) : <p className="text-xl font-black">{test.performance && test.performance.completed === test.performance.teamIds.length ? "Todos los equipos han actuado" : "Preparando el siguiente turno"}</p>}
            </section>
          )}
          {performanceRound && phase === "solution" && (
            <ol className="mx-auto mt-7 max-w-3xl list-inside list-decimal space-y-2 p-6 text-2xl font-black" style={panelStyle}>
              {readPrompts(test.solution).map((prompt) => <li key={prompt}>{prompt}</li>)}
            </ol>
          )}
          {topTenRound && (phase === "test" || phase === "answers" || phase === "solution") && (
            <section className="mx-auto mt-8 max-w-5xl space-y-5 p-6" style={panelStyle}>
              <p className="text-3xl font-black md:text-5xl">{test.content}</p>
              {phase === "solution" ? (
                <>
                  <ol className="grid list-inside list-decimal gap-2 text-start font-bold md:grid-flow-col md:grid-rows-5 md:grid-cols-2 md:text-2xl">
                    {readTopTen(test.solution).map(([name]) => <li key={name} className="rounded-xl bg-black/10 p-2">{name}</li>)}
                  </ol>
                  {!test.topTenReview && Boolean(test.topTenResults?.length) && <ul className="grid gap-2 text-lg font-black sm:grid-cols-2">{test.topTenResults?.map((team) => (
                    <li key={team.teamId} className="rounded-xl p-2" style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}>{team.name} · {team.hits}/10 · +{team.points} {team.points === 1 ? "punto" : "puntos"}</li>
                  ))}</ul>}
                </>
              ) : phase === "answers" ? (
                test.participationMode === "oral" ? <p className="font-bold">El presentador revisa las respuestas.</p> : (
                  <TopTenReviewScreen
                    results={test.topTenReview}
                    scored={test.topTenResults !== null}
                  />
                )
              ) : <p className="font-bold">Añadid los nombres uno a uno desde el móvil {individualAnswers ? "del concursante" : "del equipo"}.</p>}
            </section>
          )}
          {phase === "test" && altoElLapizTest && (
            <div
              className="mx-auto mt-8 grid w-full max-w-4xl grid-cols-[1fr_auto] items-center gap-5 rounded-[2rem] p-6 md:p-10"
              style={panelStyle}
            >
              <div className="text-left">
                <p className="text-sm font-black uppercase tracking-widest" style={{ opacity: .8 }}>
                  Temática
                </p>
                <p className="mt-2 text-3xl font-black md:text-5xl">
                  {test.altoTheme}
                </p>
              </div>
              <span
                className="flex h-24 w-24 items-center justify-center rounded-3xl text-6xl font-black text-[#173F32] md:h-36 md:w-36 md:text-8xl"
                style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}
              >
                {test.altoLetter}
              </span>
            </div>
          )}
          {phase === "test" && laListaTest && (
            <div
              className="mx-auto mt-8 flex w-full max-w-4xl items-center justify-center rounded-[2rem] p-6 text-center md:p-10"
              style={panelStyle}
            >
              <div>
                <p className="text-sm font-black uppercase tracking-widest" style={{ opacity: .8 }}>
                  Temática
                </p>
                <p className="mt-2 text-3xl font-black md:text-5xl">{test.content}</p>
              </div>
            </div>
          )}
          {whatNextVideo ? (
            <div className="tv-featured-video">
              <video
                key={`${activeTestId}-${test.whatNextStage}`}
                ref={(element) => { mediaRef.current = element; }}
                src={whatNextVideo.url || undefined}
                autoPlay={!mediaPaused}
                controls={!surprise}
                playsInline
                muted={mediaMuted}
                aria-label={whatNextVideo.label}
              />
              <p className={videoLabelClass}>{whatNextVideo.label}</p>
            </div>
          ) : phase === "test" && whatNextTest && (
            <div className="mx-auto mt-8 grid w-full max-w-6xl gap-4 sm:grid-cols-2">
              {WHAT_NEXT_OPTIONS.map((option) => (
                <article key={option} className="rounded-2xl p-5 text-left text-xl font-black md:p-7 md:text-3xl" style={panelStyle}>
                  <span className="mr-3 inline-flex h-12 w-12 items-center justify-center rounded-xl text-2xl text-[#173F32]" style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}>
                    {option}
                  </span>
                  {whatNextOptions[option]}
                </article>
              ))}
            </div>
          )}
          {orderingMosaic && (
              <div className="mx-auto mt-8 w-full">
                <p className="mb-4 text-base font-bold md:text-xl" style={{ opacity: .8 }}>
                  Ya están todos. Recordad los fragmentos y ordenadlos de más antiguo a más nuevo.
                </p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
                  {test.orderingItems.map((item) => (
                    <article
                      key={item.letter}
                      className="overflow-hidden rounded-2xl p-2 text-left"
                      style={panelStyle}
                    >
                      <p className="mb-2 flex items-center gap-2 px-1 text-sm font-black">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#173F32]"
                          style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}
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
                          className="aspect-[4/3] w-full rounded-xl bg-black object-contain"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-black/10 px-2 text-center text-xs">
                          {importMediaLoading ? "Cargando fragmento…" : !importMediaFailed && "Falta configurar este vídeo"}
                        </div>
                      )}
                      {item.label && (
                        <p className="mt-2 break-words px-1 text-sm font-bold">{item.label}</p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
          )}
          {phaseMediaUrl && phaseContent && phase === "test" && (
            <p className={`mx-auto max-w-4xl font-black whitespace-pre-wrap wrap-anywhere ${videoPhase ? "text-base md:text-lg" : "text-lg md:text-2xl"}`}>{phaseContent}</p>
          )}
          {phase === "solution" && test.logoSolutionImageUrl.startsWith("/banco-personas/") && (
            <p className="text-sm"><a className="underline" href="/banco-personas/creditos.html" target="_blank" rel="noreferrer">Créditos de las fotografías</a></p>
          )}
          {phaseVideoUrl ? (
            <div className="tv-featured-video">
              <video ref={(element) => { mediaRef.current = element; }} controls={!surprise} playsInline autoPlay={!mediaPaused && (test.mechanicId === "hidden_ad" || (alPieDeLaLetraTest && (phase === "test" || test.karaokeStage)))}
                onEnded={() => { if (test.observationRun) void confirmVideoEnd(test.observationRun); }}
                src={phaseVideoUrl} muted={mediaMuted} aria-label={phaseMediaName || "Vídeo de la prueba"} />
              {failedRun && failedRun === test.observationRun && (
                <p role="alert">No se pudo confirmar el final del vídeo. <button onClick={() => void confirmVideoEnd(failedRun)}>Reintentar</button></p>
              )}
            </div>
          ) : phaseMediaUrl && (
            <div className={`mx-auto mt-8 overflow-hidden rounded-[2rem] p-3 shadow-2xl ${largeQuestionImage ? "w-fit max-w-full" : "max-w-4xl"}`} style={{ ...panelStyle, ...(silhouetteRound && phase === "test" && test.clueIndex === 0 ? { backgroundColor: design.accentColor } : {}) }}>
              {phaseMediaIsImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={phaseMediaUrl} alt={phaseMediaName || (phase === "solution" ? "Imagen de la solución" : "Imagen por descubrir")} className={`mx-auto w-auto max-w-full rounded-2xl object-contain ${largeQuestionImage ? "max-h-[60dvh]" : "max-h-[42vh]"}`} />
              ) : (
                    <audio
                      ref={(element) => { mediaRef.current = element; }}
                      controls={!surprise}
                      autoPlay={
                        (!mediaPaused && songGuessTest) ||
                        (alPieDeLaLetraTest &&
                          (phase === "test" || test.karaokeStage))
                      }
                      className="mx-auto w-full max-w-2xl"
                      src={phaseMediaUrl}
                      muted={mediaMuted}
                    />
              )}
            </div>
          )}
          {pasitoRound && phase === "answers" && test.pasitoReplies ? (
            <section className="mx-auto grid max-w-6xl gap-3">
              <h2 className="text-xl font-black md:text-3xl">Respuestas de la pista {test.clueIndex + 1}</h2>
              <ul className="grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
                {test.pasitoReplies.map(({ ownerId, name, value, pass }) => (
                  <li key={ownerId} className="min-w-0 px-4 py-3" style={panelStyle}>
                    <p className="text-base font-black wrap-anywhere md:text-xl">{name}</p>
                    <p className="mt-1 text-lg font-bold wrap-anywhere md:text-2xl">
                      {pass ? "Pasó la pista" : value || "Sin respuesta"}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : lastStandingRound && (phase === "test" || phase === "solution") ? (
            <div className="mx-auto mt-3 w-full space-y-3">
              <LastStandingScore progress={test.lastStanding} />
              {test.mediaUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- Pista sincronizada, también admite una URL de objeto.
                <img key={test.lastStanding?.turn} src={test.mediaUrl} alt="Imagen por adivinar"
                  className="mx-auto max-h-[58dvh] w-auto max-w-full rounded-2xl object-contain" />
              )}
              {importMediaLoading && <p role="status">Cargando imagen…</p>}
            </div>
          ) : telephoneRound && phase === "test" ? (
            <section className="mx-auto mt-8 max-w-3xl rounded-3xl bg-[#DCE9DF] p-6 text-[#173F32]"><TelephoneStatus progress={test.telephone} /></section>
          ) : telephoneRound && phase === "solution" && test.telephone ? (
            <TelephoneHistory sessionId={sessionId} testId={activeTestId} progress={test.telephone} identity={pictureAuth} />
          ) : isMobilePilot && phase === "test" ? (
            <div className={`relative isolate mx-auto mt-10 max-w-3xl overflow-hidden rounded-[2rem] px-8 py-8`} style={panelStyle}>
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
              <h1 className="relative z-10 text-center text-2xl font-black md:text-4xl">{test.name}</h1>
              <div className="relative z-10 mt-7 grid grid-cols-2 gap-4">
                {MOBILE_PILOT_OPTIONS.map((option) => (
                  <span
                    key={option}
                    className="flex min-h-32 flex-col items-center justify-center gap-2 break-words rounded-3xl p-4 text-2xl font-black md:text-4xl"
                    style={{ backgroundColor: design.accentColor, color: contrastInk(design.accentColor) }}
                  >
                    <span>{option}</span><span className="text-xl md:text-2xl">{test.pilotOptions[option] !== option ? test.pilotOptions[option] : ""}</span>
                  </span>
                ))}
              </div>
              <p className="relative z-10 mt-6 text-center text-lg font-bold">
                {test.participationMode === "oral" ? "Elegid una opción en voz alta." :
                  individualAnswers ? "Elegid una opción desde vuestro móvil." : "Elegid una opción desde el móvil de vuestro equipo."}
              </p>
            </div>
          ) : isMobilePilot && phase === "answers" ? (
            <div className={`mx-auto mt-10 max-w-4xl rounded-[2rem] px-8 py-8 text-left`} style={panelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas de la piloto</h2>
              <ol className="mt-7 space-y-3">
                {displayedAnswers.map((answer, index) => (
                  <li key={answer.id} className={`flex items-center gap-4 rounded-2xl bg-black/10 px-5 py-4 text-2xl font-black md:text-3xl`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{individualAnswers ? answer.participantName || "Participante" : teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}</span>
                    <span className="text-right">{answer.value}</span>
                  </li>
                ))}
              </ol>
              {displayedAnswers.length === 0 && <p className="mt-6 text-center text-xl">
                {test.participationMode === "oral" ? "La piloto se ha respondido en voz alta." : "Aún no se muestran respuestas."}
              </p>}
            </div>
          ) : isMobilePilot && phase === "solution" ? (
            <div className={`mx-auto mt-10 max-w-4xl rounded-[2rem] px-8 py-8`} style={panelStyle}>
              {test.pilotResponses.length > 0 && <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas recibidas</h2>}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {test.pilotResponses.map((response) => (
                  <article key={response.teamId} className="flex items-center justify-between gap-4 rounded-2xl bg-black/10 p-4 text-xl font-black">
                    <span>{response.teamName}</span>
                    <span className="rounded-xl bg-white/60 px-4 py-2">{response.option}</span>
                  </article>
                ))}
              </div>
              <div className="mt-8 border-t border-current/15 pt-6">
                <p className="text-center text-lg font-bold">La respuesta correcta era</p>
                <p className="mt-3 text-center text-7xl font-black" style={{ color: panelHighlight }}>
                  {test.pilotCorrectOption || "B"}
                  <span className="mt-3 block text-2xl">{test.pilotOptions[test.pilotCorrectOption || "B"]}</span>
                </p>
              </div>
            </div>
          ) : phase === "answers" && alPieDeLaLetraTest && !individualAnswers ? (
            <div className={`mx-auto mt-10 max-w-4xl rounded-3xl px-8 py-8 text-left`} style={panelStyle}>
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
          ) : laUnionBoard ? (
            <LaUnionBoard labels={test.laUnionLabels} solution={phase === "solution" ? test.laUnionPairs : undefined} panelStyle={panelStyle} />
          ) : laUnionAnswers ? (
            <LaUnionAnswers panelStyle={panelStyle} labels={test.laUnionLabels} responses={answers
              .filter((answer) => answer.testId === activeTestId)
              .map(({ id, teamId, participantName, value }) => ({
                id,
                name: teamId && !individualAnswers ? teams.find((team) => team.id === teamId)?.name || "Equipo" : participantName || "Participante",
                value,
              }))}
            />
          ) : phase === "test" && elPrecioJustoTest ? (
            <PriceProductGallery items={test.priceItems} />
          ) : phase === "answers" && elPrecioJustoTest && !individualAnswers ? (
            <div className={`mx-auto mt-10 max-w-4xl rounded-3xl px-8 py-8 text-left`} style={panelStyle}>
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
            <div className="mx-auto mt-6 max-w-5xl rounded-3xl p-4 md:px-8 md:py-5" style={panelStyle}>
              <p className="text-center text-lg font-bold">El precio total era</p>
              <p className="mt-1 text-center text-[clamp(2.5rem,9dvh,5rem)] leading-none font-black" style={{ color: panelHighlight }}>
                {test.priceTotal === null ? "—" : euroFormat.format(test.priceTotal)}
              </p>
              <PriceProductGallery items={test.priceItems} reveal />
              <div className="mt-4 border-t border-current/15 pt-3">
                <p className="text-center text-sm font-black uppercase tracking-wider">Ganador{priceWinnerTeamIds.length === 1 ? "" : "es"}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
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
          ) : phase === "answers" && orderingTest && !individualAnswers ? (
            <div className={`mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={panelStyle}>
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
          ) : phase === "test" && milOjosTest && !test.content ? null : phase === "test" && milOjosTest ? (
            <div className={`mx-auto mt-8 grid text-left md:grid-cols-2 ${videoPhase ? "max-w-5xl gap-3" : "max-w-4xl gap-4"}`}>
              {([milOjosQuestions.first, milOjosQuestions.second] as const).map((question, index) => (
                <article key={index} className={`rounded-2xl bg-black/10 ${videoPhase ? "px-4 py-2" : "p-5"}`}>
                  <p className="text-sm font-black uppercase tracking-wider" style={{ color: panelHighlight }}>
                    Pregunta {index + 1}
                  </p>
                  <p className={`font-black ${videoPhase ? "text-base md:text-xl" : "mt-2 text-xl md:text-2xl"}`}>{question}</p>
                </article>
              ))}
            </div>
          ) : phase === "answers" && milOjosTest && !individualAnswers ? (
            <div className={`mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={panelStyle}>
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
            <div className={`mx-auto mt-10 grid max-w-4xl gap-4 text-left md:grid-cols-2`}>
              {[milOjosSolutions.first, milOjosSolutions.second].map((solution, index) => (
                <article key={index} className="rounded-2xl px-6 py-5" style={panelStyle}>
                  <p className="text-sm font-black uppercase tracking-wider" style={{ color: panelHighlight }}>
                    Respuesta {index + 1}
                  </p>
                  <p className="mt-2 text-2xl font-black md:text-3xl">{solution}</p>
                </article>
              ))}
            </div>
          ) : phase === "answers" && altoElLapizTest ? (
            <div className={`mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={panelStyle}>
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
          ) : phase === "answers" && (whatNextTest || laListaTest) && !individualAnswers ? (
            <div className={`mx-auto mt-10 max-w-5xl px-8 py-8 text-left`} style={panelStyle}>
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
          ) : phase === "answers" && imageGuess && !individualAnswers ? (
            <div className={`mx-auto mt-10 max-w-4xl px-8 py-8 text-left`} style={panelStyle}>
              <h2 className="text-center text-3xl font-black md:text-5xl">Respuestas de los equipos</h2>
              <ol className="mt-7 space-y-3">
                {displayedAnswers.map((answer, index) => (
                  <li key={answer.id} className={`flex items-center gap-4 rounded-2xl bg-black/10 px-5 py-4 text-2xl font-black md:text-3xl`}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{teams.find((team) => team.id === answer.teamId)?.name || "Equipo"}</span>
                    <span className="text-right">{answer.value}</span>
                  </li>
                ))}
              </ol>
              {displayedAnswers.length === 0 && <p className="mt-6 text-center text-xl">Preparando las respuestas…</p>}
            </div>
          ) : cinemaTest && phase === "solution" ? (
            <dl className="mx-auto grid max-w-4xl gap-2 rounded-3xl p-4 text-left sm:grid-cols-2" style={panelStyle}>
              {test.cinemaItems.map(({ letter, movieTitle }) => (
                <div key={letter} className="flex items-center gap-3 rounded-xl bg-black/10 p-3 text-xl font-black">
                  <dt className="shrink-0 rounded-lg bg-black/10 px-3 py-1">{letter}</dt>
                  <dd className="min-w-0 wrap-anywhere">{movieTitle || "—"}</dd>
                </div>
              ))}
            </dl>
          ) : phase === "answers" && test.mechanicId === "geo_pin" ? (
            <AdvancedRoundScreen kind="geo_pin" content="" solution="" reveal={false} teams={teams} style={panelStyle}
              state={{ results: answers.filter((answer) => answer.testId === activeTestId && answer.teamId).flatMap((answer) => {
                const point = readMapPoint(answer.value);
                return point && answer.teamId ? [{ teamId: answer.teamId, name: teams.find((team) => team.id === answer.teamId)?.name || "Equipo", point, points: 0, detail: "" }] : [];
              }) }} />
          ) : phase === "answers" && !topTenRound ? (
            <section aria-label="Respuestas recibidas" className="mx-auto mt-7 max-w-5xl space-y-3 rounded-3xl p-5 md:p-8" style={panelStyle}>
              {test.mechanicId === "auction" && (test.advanced.auction || test.participationMode === "oral") ? (
                (test.advanced.bids ?? test.advanced.oralBids ?? []).map(({ teamId, name, bid }) => (
                  <p key={teamId} className="rounded-xl bg-black/10 p-3 text-xl font-bold">{name} · {bid}</p>
                ))
              ) : answers.filter((answer) => answer.testId === activeTestId).map((answer) => {
                const name = !individualAnswers && answer.teamId
                  ? teams.find((team) => team.id === answer.teamId)?.name || "Equipo"
                  : answer.participantName || "Participante";
                const videoAnswers = milOjosTest ? readMilOjosResponse(answer.value) : null;
                const cinemaResponse = cinemaTest ? readCinemaResponse(answer.value) : {};
                if (Object.keys(cinemaResponse).length) return (
                  <article key={answer.id} className="rounded-xl bg-black/10 p-3 text-left">
                    <h2 className="text-lg font-black wrap-anywhere">{name}</h2>
                    <dl className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {CINEMA_LETTERS.map((letter) => (
                        <div className="flex gap-2 rounded-lg bg-black/10 p-2" key={letter}>
                          <dt className="font-black">{letter}</dt><dd className="min-w-0 wrap-anywhere">{cinemaResponse[letter] || "—"}</dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                );
                const value = videoAnswers ? [videoAnswers.first, videoAnswers.second].filter(Boolean).join(" · ")
                  : test.mechanicId === "connections" ? formatConnectionAnswer(readConnectionBoard(test.content), answer.value) : answer.value;
                return (
                  <article key={answer.id} className="rounded-xl bg-black/10 px-4 py-3 text-left">
                    <p className="font-bold wrap-anywhere">{name}</p>
                    <p className="mt-1 text-xl font-black wrap-anywhere md:text-3xl">{value}</p>
                  </article>
                );
              })}
              {!answers.some((answer) => answer.testId === activeTestId) && !(test.advanced.bids?.length || test.advanced.oralBids?.length) && (
                <p className="text-xl font-bold">{test.participationMode === "oral" ? "Respuestas en voz alta. El presentador asigna los puntos." : "Aún no hay respuestas."}</p>
              )}
            </section>
          ) : wordChainTest && (phase === "test" || phase === "solution") ? (
            <div key={phase} className={`mx-auto mt-12 max-w-4xl px-8 py-12 text-3xl font-black md:text-5xl`} style={panelStyle}>
              <WordChainPresentation
                content={test.content}
                solution={test.solution}
                revealSolution={phase === "solution"}
              />
            </div>
          ) : orderingTest && phase === "solution" ? (
            <div key={phase} className={`mx-auto mt-12 max-w-4xl px-8 py-12 text-3xl font-black md:text-5xl`} style={panelStyle}>
              <LetterSequencePresentation
                value={test.solution}
                orderingItems={test.orderingItems}
                className="text-4xl md:text-6xl"
              />
            </div>
          ) : whatNextTest && phase === "solution" ? (
            <div className={`mx-auto mt-12 max-w-4xl px-8 py-12`} style={panelStyle}>
              <p className="text-2xl font-bold md:text-4xl">La respuesta correcta era</p>
              <p className="mt-4 text-6xl font-black md:text-8xl" style={{ color: panelHighlight }}>
                {correctWhatNextOption || "—"}
              </p>
              {isWhatNextOption(correctWhatNextOption) && (
                <p className="mt-4 text-2xl font-black md:text-4xl">
                  {whatNextOptions[correctWhatNextOption]}
                </p>
              )}
            </div>
          ) : geoGuessrTest && phase === "solution" ? (
            <div className={`mx-auto mt-10 grid max-w-4xl gap-4 md:grid-cols-2`}>
              <article className="rounded-3xl px-6 py-7 text-center" style={panelStyle}>
                <p className="text-sm font-black uppercase tracking-wider" style={{ color: panelHighlight }}>Calle · 3 puntos</p>
                <p className="mt-3 text-3xl font-black md:text-5xl">{geoGuessrAnswers.street || "—"}</p>
              </article>
              <article className="rounded-3xl px-6 py-7 text-center" style={panelStyle}>
                <p className="text-sm font-black uppercase tracking-wider" style={{ color: panelHighlight }}>Barrio · 2 puntos</p>
                <p className="mt-3 text-3xl font-black md:text-5xl">{geoGuessrAnswers.neighborhood || "—"}</p>
              </article>
            </div>
          ) : phaseContent && !titleOnlyIntroduction && !(phase === "test" && (phaseMediaUrl || cinemaTest)) ? (
            <div key={phase} className={`mx-auto max-w-4xl font-black ${videoPhase ? "px-4 py-2 text-lg md:text-xl" : "mt-12 px-8 py-12 text-3xl md:text-5xl"}`} style={panelStyle}>
              {phaseContent}
            </div>
          ) : null}
          </div>
          )}
        </div>
      )}

      {status === "finished" && (
        <>
          <span className="text-7xl">🏆</span>
          <h1 className="mt-8 text-5xl font-black md:text-7xl">{winners.length ? winners.map(team => team.name).join(" · ") : "¡Gracias por jugar!"}</h1>
          <p className="mt-5 text-xl" style={{ color: mutedTextColor }}>{winners.length ? `${winners.length === 1 ? "Equipo ganador" : "Empate en el primer puesto"} · ${winners[0].score} puntos` : "La sesión ha terminado."}</p>
        </>
      )}
    </main>
  );
}
