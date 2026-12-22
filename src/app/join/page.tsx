"use client";

import { LastStandingScore } from "@/components/LastStanding";
import type { StandingView } from "@/lib/last-standing";
import { TelephoneHistory, TelephoneMobile } from "@/components/TelephoneRound";
import type { TelephoneProgress } from "@/lib/telephone";
import { liveDocument, resolveSurpriseRoom, saveSingleAnswer, surpriseCommand } from "@/lib/surprise-client";

import { useImportMedia } from "@/lib/use-import-media";
import { readTestName } from "@/components/studio/data";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { TestPresentationTitle } from "@/components/TestPresentationTitle";
import { LetterOrderInput } from "@/components/LetterOrderInput";
import { LetterSequencePresentation } from "@/components/LetterSequencePresentation";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db, getSessionUser } from "@/lib/firebase";
import type { ParticipationMode } from "@/lib/domain";
import { isPerformanceRound, normalizeRoundAnswer, readExactNumber, readPasitoRoster, readPasitoWinners, readPerformanceRound, readTopTen, type PasitoWinner, type PerformanceRound } from "@/lib/rounds";
import { contrastInk, DEFAULT_AMBIENCE, DEFAULT_DESIGN, lookColors, mobilePanelStyle, motionTiming, readAmbienceSettings, readDesignSettings, transitionClass } from "@/lib/contest-look";
import { AdvancedRoundPlayer } from "@/components/AdvancedRoundPlayer";
import { isAdvancedRound, type AdvancedState } from "@/lib/advanced-rounds";
import { PerformancePlayer } from "@/components/PerformanceStage";
import { RoundChoices } from "@/components/RoundChoices";
import { TopTenProgress } from "@/components/TopTenProgress";
import {
  WHAT_NEXT_OPTIONS,
  CINEMA_LETTERS,
  isCinemaTest,
  isCompleteCinemaResponse,
  isAltoElLapizTest,
  defaultImageGuessPrompt,
  isCompleteLetterSequence,
  isImageGuessTest,
  isGeoGuessrTest,
  isElPrecioJustoTest,
  isPasitoAPasitoTest,
  isLaListaTest,
  isLaUnionTest,
  isMilOjosTest,
  isMobilePilotOption,
  isMovieEmojiTest,
  isOrderingTest,
  isSongGuessTest,
  isWhatNextOption,
  isWhatNextTest,
  isUnoArribaUnoAbajoTest,
  isWordChainTest,
  MOBILE_PILOT_OPTIONS,
  readPilotSettings,
  MOBILE_PILOT_TEST_ID,
  orderingLetters,
  readMobilePilotResponses,
  readCinemaItems,
  readMultipleChoiceContent,
  readMilOjosQuestions,
  readAltoElLapizPrompt,
  readTestPoints,
  readTestMechanicId,
  readTimestampMillis,
  readWhatNextOptions,
  readGeoGuessrAnswers,
  readLaUnionPairs,
  singleWord,
  hasCompleteLaUnionPairs,
  writeMilOjosResponse,
  writeCinemaResponse,
} from "@/lib/domain";
import type {
  AltoElLapizLetter,
  CinemaClip,
  CinemaResponse,
  MobilePilotOption,
  MobilePilotResponse,
  MilOjosQuestions,
  WhatNextOptions,
} from "@/lib/domain";
import { WordChainPresentation } from "@/components/WordChainPresentation";
import { LaUnionInput } from "@/components/LaUnionInput";

function readParticipationMode(value: unknown) {
  return value === "team" || value === "individual" || value === "oral"
    ? value
    : "";
}

function startsWithLetter(value: string, letter: string) {
  const normalize = (text: string) =>
    text
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleUpperCase("es");
  return normalize(value).startsWith(normalize(letter));
}

function saveSessionCode(code: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("session", code);
  url.searchParams.delete("equipo");
  window.history.replaceState(window.history.state, "", url);
}

function answerReceipt(key: string, save = false) {
  try {
    if (save) window.sessionStorage.setItem(`noshe:answer:${key}`, "1");
    return window.sessionStorage.getItem(`noshe:answer:${key}`) === "1";
  } catch {
    return false;
  }
}

export default function JoinPage() {
  const [sessionCode, setSessionCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [checkedCode, setCheckedCode] = useState("");
  const checkingSession = sessionCode.length === 6 && sessionCode !== checkedCode;
  const [teamName, setTeamName] = useState("");
  const [availableTeams, setAvailableTeams] = useState<{
    id: string;
    name: string;
    createdBy: string;
    captainUid: string;
    captainName: string;
  }[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [surprise,setSurprise] = useState(false);
  const [pausedSeconds,setPausedSeconds] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [sessionStatus, setSessionStatus] = useState<"waiting" | "live" | "finished">("waiting");
  const [intermission, setIntermission] = useState(false);
  const [joined, setJoined] = useState(false);
  const [joinedTeamId, setJoinedTeamId] = useState<string | null>(null);
  const [teams, setTeams] = useState<{ id: string; name: string; score: number }[]>([]);
  const [isJoinedTeamCreator, setIsJoinedTeamCreator] = useState(false);
  const [teamCaptainUid, setTeamCaptainUid] = useState("");
  const [teamCaptainName, setTeamCaptainName] = useState("");
  const [teamMembers, setTeamMembers] = useState<{ id: string; displayName: string }[]>([]);
  const [selectedCaptainUid, setSelectedCaptainUid] = useState("");
  const [activeTestId, setActiveTestId] = useState("");
  const [answerRevealIndex, setAnswerRevealIndex] = useState(0);
  const [orderingPlaybackIndex, setOrderingPlaybackIndex] = useState(0);
  const [cinemaPlaybackIndex, setCinemaPlaybackIndex] = useState(0);
  const [revealedAnswers, setRevealedAnswers] = useState<{ id: string; testId: string; value: string; teamId: string | null; submittedAt: number }[]>([]);
  const loadedTestIdRef = useRef("");
  const lastPasitoClueRef = useRef("");
  const lastPhaseRef = useRef("");
  const lastTurnRef = useRef("");
  const lastAnswerKey = useRef("");
  const [storedProjection, setActiveTest] = useState<{
    name: string;
    mechanicTitle: string;
    type: string;
    mechanicId: import("@/lib/domain").TestMechanicId;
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
    telephone: TelephoneProgress | null;
    lastStanding: StandingView | null;
    isMobilePilot: boolean;
    pilotCorrectOption: MobilePilotOption | null;
    pilotOptions: ReturnType<typeof readPilotSettings>["answers"];
    pilotResponses: MobilePilotResponse[];
    isAltoElLapiz: boolean;
    isLaLista: boolean;
    isPasitoAPasito: boolean;
    pasitoClueIndex: number;
    pasitoClueId: string;
    pasitoRoster: string[] | null;
    pasitoWinners: PasitoWinner[];
    isLaUnion: boolean;
    altoLetter: AltoElLapizLetter;
    altoTheme: string;
    answerDeadline: number;
    isWhatNext: boolean;
    whatNextStage: "preview" | "question" | "fullVideo";
    whatNextOptions: WhatNextOptions;
    isMilOjos: boolean;
    milOjosQuestions: MilOjosQuestions;
    cinemaItems: CinemaClip[];
    performance: PerformanceRound | null;
    advanced: AdvancedState;
  } | null>(null);
  const [activePhase, setActivePhase] = useState<"introduction" | "test" | "answers" | "solution">("introduction");
  const mobileProjection = useMemo(() => storedProjection && {
    ...storedProjection,
    cinemaItems: storedProjection.cinemaItems.map(item => ({ ...item, mediaUrl: "" })),
    mediaUrl: storedProjection.mechanicId === "last_standing" || isSongGuessTest(storedProjection.mechanicTitle, storedProjection.mechanicId) ||
      storedProjection.isWhatNext || storedProjection.isMilOjos ||
      ["hidden_ad", "silhouette"].includes(storedProjection.mechanicId) ? "" : storedProjection.mediaUrl,
  }, [storedProjection]);
  const {data:activeTest,failed:importMediaFailed,retry:retryImportMedia} = useImportMedia(mobileProjection, sessionId, joined ? activePhase : null);
  const [ambience, setAmbience] = useState(DEFAULT_AMBIENCE);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const mediaVolume = ambience.volume / 100;
  const mediaMuted = ambience.muted;
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [sessionParticipationMode, setSessionParticipationMode] =
    useState<ParticipationMode>("team");
  const [testParticipationMode, setTestParticipationMode] = useState<ParticipationMode | "">("");
  const participationMode = testParticipationMode || (activeTestId === MOBILE_PILOT_TEST_ID ? "team" : sessionParticipationMode);
  const isTeamCaptain = Boolean(
    auth.currentUser && teamCaptainUid === auth.currentUser.uid,
  );
  const joinedTeamName =
    teams.find((team) => team.id === joinedTeamId)?.name ||
    availableTeams.find((team) => team.id === joinedTeamId)?.name ||
    teamName.trim() ||
    "Equipo";
  const resolvedCaptainName =
    teamCaptainName ||
    teamMembers.find((member) => member.id === teamCaptainUid)?.displayName ||
    "";
  const wordChainActive = Boolean(
    activeTest && isWordChainTest(activeTest.mechanicTitle),
  );
  const mobilePilotActive = activeTestId === MOBILE_PILOT_TEST_ID;
  const orderingActive = Boolean(
    activeTest && isOrderingTest(activeTest.mechanicTitle, activeTest.mechanicId),
  );
  const altoElLapizActive = activeTest?.isAltoElLapiz === true;
  const laListaActive = activeTest?.isLaLista === true;
  const topTenActive = activeTest?.mechanicId === "top_ten";
  const multipleEntries = laListaActive || topTenActive;
  const choiceRound = activeTest?.mechanicId === "multiple_choice";
  const mathRound = activeTest?.mechanicId === "number";
  const silhouetteActive = activeTest?.mechanicId === "silhouette";
  const performanceRound = isPerformanceRound(activeTest?.mechanicId);
  const performanceTurn = activeTest?.performance?.turn;
  const hotPotato = activeTest?.mechanicId === "hot_potato";
  const turnResponseId = performanceTurn?.id || (hotPotato && activeTest.advanced.status === "running" ? String(activeTest.advanced.passed ?? 0) : "");
  const canAnswerTurn = performanceRound
    ? Boolean(performanceTurn && performanceTurn.teamId === joinedTeamId && performanceTurn.performerUid !== auth.currentUser?.uid)
    : hotPotato ? Boolean(turnResponseId && activeTest.advanced.teamId === joinedTeamId) : true;
  const coordinatedPasito = Boolean(activeTest?.isPasitoAPasito && activeTest.pasitoRoster !== null);
  const pasitoOwner = participationMode === "team" ? joinedTeamId : auth.currentUser?.uid;
  const pasitoEligible = !coordinatedPasito || Boolean(pasitoOwner && activeTest?.pasitoRoster?.includes(pasitoOwner));
  const canSendMobile = participationMode !== "oral" && canAnswerTurn && pasitoEligible &&
    (participationMode !== "team" || Boolean(joinedTeamId && isTeamCaptain));
  const whatNextActive = activeTest?.isWhatNext === true;
  const milOjosActive = activeTest?.isMilOjos === true;
  const cinemaActive = isCinemaTest(activeTest?.mechanicTitle || "");
  const cinemaPlaying = cinemaActive && cinemaPlaybackIndex < CINEMA_LETTERS.length;
  const advancedRound = isAdvancedRound(activeTest?.mechanicId);
  const geoGuessrActive = !advancedRound && isGeoGuessrTest(activeTest?.mechanicTitle || "");
  const geoGuessrAnswers = readGeoGuessrAnswers(activeTest?.solution || "");
  const unoArribaUnoAbajoActive = isUnoArribaUnoAbajoTest(activeTest?.mechanicTitle || "");
  const priceGuessActive = isElPrecioJustoTest(activeTest?.mechanicTitle || "");
  const clueRound = activeTest?.isPasitoAPasito === true || silhouetteActive;
  const laUnionActive = activeTest?.isLaUnion === true;
  const laUnionPairs = readLaUnionPairs(activeTest?.solution || "");
  const answerSecondsRemaining = activeTest?.answerDeadline
    ? Math.max(
        0,
        Math.ceil((activeTest.answerDeadline - currentTime) / 1000),
      )
    : 0;
  const responseTimeExpired = pausedSeconds > 0 || Boolean(
    activeTest?.answerDeadline && answerSecondsRemaining === 0,
  );
  const whatNextOptions = activeTest?.whatNextOptions || {
    A: "",
    B: "",
    C: "",
    D: "",
  };
  const songGuessActive = Boolean(
    activeTest && isSongGuessTest(activeTest.mechanicTitle, activeTest.mechanicId),
  );
  const [allowTeamCreation, setAllowTeamCreation] = useState(true);
  const [requireName, setRequireName] = useState(true);
  const [answer, setAnswer] = useState("");
  const [laUnionAnswer, setLaUnionAnswer] = useState("");
  const [milOjosAnswers, setMilOjosAnswers] = useState({
    first: "",
    second: "",
  });
  const [cinemaAnswers, setCinemaAnswers] = useState<CinemaResponse>({});
  const [sentAnswerKey, setSentAnswerKey] = useState("");
  const receiptScope = turnResponseId ? `t${turnResponseId}` : clueRound ? `p${activeTest?.pasitoClueId ?? "0"}` : "";
  const receiptKey = [sessionId, auth.currentUser?.uid, activeTestId, receiptScope].join(":");
  const answerSent = sentAnswerKey === receiptKey;
  const [topTenEntries, setTopTenEntries] = useState<string[]>([]);
  const [orderingAnswers, setOrderingAnswers] = useState<Record<string, string>>({});
  const orderingAnswer = orderingAnswers[activeTestId] || orderingLetters.join("-");
  const isAnswerReady = cinemaActive ? isCompleteCinemaResponse(cinemaAnswers) : milOjosActive
    ? Boolean(milOjosAnswers.first.trim() && milOjosAnswers.second.trim())
    : orderingActive
      ? isCompleteLetterSequence(orderingAnswer)
      : laUnionActive
        ? hasCompleteLaUnionPairs(readLaUnionPairs(laUnionAnswer))
      : answer.trim().length > 0;
  const [showLeaderboard, setShowLeaderboard] = useState(true);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("session") || "";
    if (/^\d{6}$/.test(code)) startTransition(() => setSessionCode(code));
  }, []);

  useEffect(() => {
    if (
      activePhase !== "test" ||
      !activeTest?.answerDeadline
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
  }, [activePhase, activeTest?.answerDeadline]);

  useEffect(() => {
    if (sessionCode.length !== 6 || sessionId) return;

    let active = true;

    async function loadAvailableTeams() {
      try {
        const user = await getSessionUser();
        const sessionSnapshot = await getDocs(
          query(
            collection(db, "sessions"),
            where("accessCode", "==", sessionCode),
            where("status", "in", ["waiting", "live", "finished"]),
          ),
        );
        const sessionDocument = sessionSnapshot.docs.find((session) => session.data().status !== "finished") || sessionSnapshot.docs[0] || await resolveSurpriseRoom(sessionCode,"player");
        if (!sessionDocument) return;
        const sessionData = sessionDocument.data();
        const membership = await getDocs(query(collection(sessionDocument.ref, "participants"), where("authUid", "==", user.uid)));
        if (!active) return;
        const participant = membership.docs.find(({ id }) => id === user.uid)?.data();
        const choosingTeam = new URLSearchParams(window.location.search).get("equipo") === "elegir" &&
          !participant?.teamId && (sessionData.status === "waiting" || (sessionData.status === "live" && sessionData.settings?.allowLateJoin !== false));
        if (participant && !choosingTeam) {
          setDisplayName(participant.displayName || "");
          setJoinedTeamId(typeof participant.teamId === "string" ? participant.teamId : null);
          setSessionStatus(sessionData.status);
          saveSessionCode(sessionCode);
          setSurprise(sessionData.surprise === true);
          setSessionId(sessionDocument.id);
          setJoined(true);
          return;
        }
        if (choosingTeam && participant) setDisplayName(participant.displayName || "");
        if (sessionData.status === "finished") return;
        setSessionParticipationMode(readParticipationMode(sessionData.settings?.participationMode) || "team");
        setAllowTeamCreation(sessionData.settings?.allowTeamCreation !== false);
        setRequireName(sessionData.settings?.requireName !== false);

        const teamSnapshot = await getDocs(
          collection(db, "sessions", sessionDocument.id, "teams"),
        );
        if (!active) return;
        setAvailableTeams(
          teamSnapshot.docs.map((team) => ({
            id: team.id,
            name: team.data().name || "Equipo",
            createdBy: team.data().createdBy || "",
            captainUid: team.data().captainUid || "",
            captainName: team.data().captainName || "",
          })),
        );
      } catch (lookupError) {
        console.error(lookupError);
      } finally {
        if (active) setCheckedCode(sessionCode);
      }
    }

    loadAvailableTeams();
    return () => {
      active = false;
    };
  }, [sessionCode, sessionId]);

  useEffect(() => {
    if (!sessionId) return;

    return onSnapshot(
      liveDocument(sessionId,surprise),
      (snapshot) => {
        const data = snapshot.data();
        setPausedSeconds(data?.paused ? Math.ceil(data.remainingMs/1000) : 0);
        const status = data?.status;
        if (status === "waiting" || status === "live" || status === "finished") {
          setSessionStatus(status);
        }
        setIntermission(Boolean(data?.intermissionNextTestId));
        if (data?.activePhase === "introduction" || data?.activePhase === "test" || data?.activePhase === "answers" || data?.activePhase === "solution") {
          setActivePhase(data.activePhase);
          if (data.activePhase === "test" && lastPhaseRef.current !== "test" && !data.activeTestData?.resumedReview) {
            setAnswer("");
            setMilOjosAnswers({ first: "", second: "" });
            setCinemaAnswers({});
            setError("");
            setMessage("");
          }
          lastPhaseRef.current = data.activePhase;
        }
        setAnswerRevealIndex(Math.max(0, Number(data?.answerRevealIndex) || 0));
        setOrderingPlaybackIndex(
          Math.min(orderingLetters.length, Math.max(0, Number(data?.orderingPlaybackIndex) || 0)),
        );
        setCinemaPlaybackIndex(Math.min(CINEMA_LETTERS.length, Math.max(0, Number(data?.cinemaPlaybackIndex) || 0)));
        const sessionMode = readParticipationMode(
          data?.settings?.participationMode,
        );
        if (sessionMode) {
          setSessionParticipationMode(sessionMode);
        }
        setAllowTeamCreation(data?.settings?.allowTeamCreation !== false);
        setRequireName(data?.settings?.requireName !== false);
        setAmbience(readAmbienceSettings(data?.settings?.ambience));
        setDesign(readDesignSettings(data?.settings?.design));
        setShowLeaderboard(data?.settings?.showLeaderboard !== false);

        const nextTestId = data?.activeTestId || "";
        setActiveTestId(nextTestId);
        if (!nextTestId || !data?.activeTestData) {
          setActiveTest(null);
          setTestParticipationMode("");
          return;
        }

        const test = data.activeTestData;
        const mechanicTitle = typeof test.mechanicTitle === "string" ? test.mechanicTitle : test.name || "";
        const performance = readPerformanceRound(test.performance);
        const turnId = performance?.turn?.id || (test.mechanicId === "hot_potato" && test.advanced?.status === "running" ? String(test.advanced.passed ?? 0) : "");
        const clueIndex = Number(test.pasitoClueIndex) || 0;
        const clueId = typeof test.pasitoClueId === "string" ? test.pasitoClueId : String(clueIndex);
        const clue = test.mechanicId === "silhouette" || test.isPasitoAPasito === true || isPasitoAPasitoTest(mechanicTitle);
        const scope = turnId ? `t${turnId}` : clue ? `p${clueId}` : "";
        const key = [sessionId, auth.currentUser?.uid, nextTestId, scope].join(":");
        if (lastAnswerKey.current !== key) {
          lastAnswerKey.current = key;
          setSentAnswerKey(answerReceipt(key) ? key : "");
        }
        if (lastTurnRef.current !== turnId) {
          lastTurnRef.current = turnId;
          setAnswer("");
          setError("");
        }
        setTestParticipationMode(readParticipationMode(test.participationMode));
        const altoPrompt = readAltoElLapizPrompt(
          `${typeof test.altoLetter === "string" ? test.altoLetter : "A"}\n${typeof test.altoTheme === "string" ? test.altoTheme : ""}`,
        );
        const mechanicId = readTestMechanicId(test.mechanicId, mechanicTitle);
        setActiveTest({
          mechanicTitle,
          name: readTestName(test.name || "Prueba activa"),
          type: test.type || "",
          mechanicId,
          description: test.description || "",
          telephone: test.telephone ?? null,
          lastStanding: test.lastStanding ?? null,
          points: readTestPoints(test.points, mechanicId === "drawing_telephone" ? 0 : 1),
          content: test.content || "",
          solution: test.solution || "",
          mediaUrl: surprise && /^(audio|video)\//.test(test.mediaType ?? "") ? "" : test.mediaUrl || "",
          mediaName: test.mediaName || "",
          mediaType: test.mediaType || "",
          logoMysteryImageUrl: test.logoMysteryImageUrl || "",
          logoMysteryImageName: test.logoMysteryImageName || "",
          logoSolutionImageUrl: test.logoSolutionImageUrl || "",
          logoSolutionImageName: test.logoSolutionImageName || "",
          isMobilePilot: test.isMobilePilot === true || nextTestId === MOBILE_PILOT_TEST_ID,
          pilotCorrectOption: isMobilePilotOption(test.pilotCorrectOption)
            ? test.pilotCorrectOption
            : null,
          pilotResponses: readMobilePilotResponses(test.pilotResponses),
          pilotOptions: readPilotSettings({ answers: test.pilotOptions }).answers,
          isAltoElLapiz:
            test.isAltoElLapiz === true || isAltoElLapizTest(mechanicTitle || ""),
          isLaLista: test.isLaLista === true || isLaListaTest(mechanicTitle || ""),
          isPasitoAPasito:
            test.isPasitoAPasito === true ||
            isPasitoAPasitoTest(mechanicTitle || ""),
          pasitoClueIndex:
            typeof test.pasitoClueIndex === "number"
              ? test.pasitoClueIndex
              : 0,
          pasitoClueId: clueId,
          pasitoRoster: readPasitoRoster(test.pasitoRoster),
          pasitoWinners: readPasitoWinners(test.pasitoWinners, test.pasitoWinner),
          isLaUnion:
            test.isLaUnion === true || isLaUnionTest(mechanicTitle || "", test.mechanicId),
          altoLetter: altoPrompt.letter,
          altoTheme: altoPrompt.theme,
          answerDeadline: readTimestampMillis(test.answerDeadline),
          isWhatNext: test.isWhatNext === true || isWhatNextTest(mechanicTitle || ""),
          whatNextStage:
            test.whatNextStage === "question" ||
            test.whatNextStage === "fullVideo"
              ? test.whatNextStage
              : "preview",
          whatNextOptions: readWhatNextOptions(test.content || ""),
          isMilOjos: isMilOjosTest(mechanicTitle || ""),
          milOjosQuestions: readMilOjosQuestions(test.content || ""),
          cinemaItems: readCinemaItems(test.cinemaItems),
          performance,
          advanced: test.advanced ?? {},
        });
        if (loadedTestIdRef.current !== nextTestId) {
          loadedTestIdRef.current = nextTestId;
          lastPasitoClueRef.current = clueId;
          setAnswer("");
          setLaUnionAnswer("");
          setMilOjosAnswers({ first: "", second: "" });
          setCinemaAnswers({});
          setTopTenEntries([]);
          setError("");
          setMessage("");
        } else if (
          (test.mechanicId === "silhouette" || test.isPasitoAPasito === true ||
            isPasitoAPasitoTest(mechanicTitle || "")) &&
          lastPasitoClueRef.current !== clueId
        ) {
          lastPasitoClueRef.current = clueId;
          setAnswer("");
          setError("");
          setMessage("");
        }
      },
      () => setError("Se perdió la conexión con la sesión."),
    );
  }, [sessionId,surprise]);

  useEffect(() => {
    if (!sessionId || !joinedTeamId) return;

    const unsubscribeTeam = onSnapshot(
      doc(db, "sessions", sessionId, "teams", joinedTeamId),
      (snapshot) => {
        const data = snapshot.data();
        const captainUid = data?.captainUid || "";
        setIsJoinedTeamCreator(data?.createdBy === auth.currentUser?.uid);
        setTeamCaptainUid(captainUid);
        setTeamCaptainName(data?.captainName || "");
        setSelectedCaptainUid(captainUid);
      },
      () => setError("No se pudo cargar el anfitrión del equipo."),
    );
    const unsubscribeMembers = onSnapshot(
      query(
        collection(db, "sessions", sessionId, "participants"),
        where("teamId", "==", joinedTeamId),
      ),
      (snapshot) =>
        setTeamMembers(
          snapshot.docs.map((participant) => ({
            id: participant.id,
            displayName: participant.data().displayName || "Participante",
          })),
        ),
      () => setError("No se pudieron cargar las personas del equipo."),
    );

    return () => {
      unsubscribeTeam();
      unsubscribeMembers();
    };
  }, [sessionId, joinedTeamId]);

  useEffect(() => {
    if (!sessionId || activePhase !== "answers" || !activeTestId) return;

    return onSnapshot(
      query(
        collection(db, "sessions", sessionId, "answers"),
        where("testId", "==", activeTestId),
      ),
      (snapshot) =>
        setRevealedAnswers(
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
  }, [sessionId, activePhase, activeTestId]);

  useEffect(() => {
    if (mediaRef.current) mediaRef.current.volume = mediaVolume;
  }, [mediaVolume, activeTest?.mediaUrl]);

  useEffect(() => {
    if (!sessionId) return;

    return onSnapshot(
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
      () => setError("No se pudo cargar la clasificación."),
    );
  }, [sessionId]);

  async function submitAnswer(event: React.SyntheticEvent, pasitoPass = false) {
    event.preventDefault();
    if (pausedSeconds) return;
    if (busy || activePhase !== "test" || !canSendMobile || (pasitoPass && (!coordinatedPasito || answerSent))) return;
    if (laUnionActive && !isAnswerReady) return;
    if (performanceTurn?.endsAt && Date.now() >= performanceTurn.endsAt) {
      setError("Se acabó el turno.");
      return;
    }
    if (whatNextActive && activeTest?.whatNextStage !== "question") {
      setError("Espera a que el presentador muestre las opciones.");
      return;
    }
    if (
      !pasitoPass && activeTest?.answerDeadline &&
      Date.now() >= activeTest.answerDeadline
    ) {
      setError(
        multipleEntries
          ? "Se acabó el tiempo. Ya no se pueden añadir palabras."
          : "Se acabó el tiempo para responder a esta prueba.",
      );
      return;
    }
    if (orderingActive && orderingPlaybackIndex < orderingLetters.length) {
      setError("Espera a que se muestren los cinco fragmentos antes de enviar el orden.");
      return;
    }
    if (orderingActive && !isCompleteLetterSequence(orderingAnswer)) {
      setError("Ordena las cinco letras antes de enviar la respuesta.");
      return;
    }
    if (cinemaPlaying || (cinemaActive && !isCompleteCinemaResponse(cinemaAnswers))) return;
    const answerValue = pasitoPass ? "Sin respuesta" : cinemaActive ? writeCinemaResponse(cinemaAnswers) : milOjosActive
      ? writeMilOjosResponse(milOjosAnswers)
      : orderingActive
      ? orderingAnswer
      : laUnionActive
        ? laUnionAnswer
      : wordChainActive
        ? singleWord(answer)
        : answer.trim();
    if (
      !answerValue ||
      (milOjosActive &&
        (!milOjosAnswers.first.trim() || !milOjosAnswers.second.trim())) ||
      !sessionId ||
      !auth.currentUser ||
      (!multipleEntries && answerSent) ||
      (participationMode === "team" && !joinedTeamId)
    ) return;
    if (participationMode === "team" && !isTeamCaptain) {
        setError("Solo el anfitrión designado puede responder en nombre del equipo.");
      return;
    }
    if (
      altoElLapizActive &&
      !startsWithLetter(answerValue, activeTest?.altoLetter || "A")
    ) {
      setError(`La palabra debe empezar por ${activeTest?.altoLetter || "la letra indicada"}.`);
      return;
    }
    if (whatNextActive && !isWhatNextOption(answerValue)) {
      setError("Elige una opción entre A y D.");
      return;
    }
    if (
      unoArribaUnoAbajoActive &&
      (!answerValue.trim() || !Number.isInteger(Number(answerValue)))
    ) {
      setError("Escribe un resultado numérico entero.");
      return;
    }
    if (
      priceGuessActive &&
      (!answerValue.trim() ||
        !Number.isFinite(Number(answerValue)) ||
        Number(answerValue) < 0)
    ) {
      setError("Indica una cantidad válida, igual o superior a 0 €.");
      return;
    }
    if ((mobilePilotActive || choiceRound) && !isMobilePilotOption(answerValue)) {
      setError("Elige una opción entre A y D.");
      return;
    }
    if (mathRound && readExactNumber(answerValue) === null) {
      setError("Escribe un resultado numérico. Puedes usar coma o punto para los decimales.");
      return;
    }
    if (topTenActive && (!normalizeRoundAnswer(answerValue) || topTenEntries.some((entry) => normalizeRoundAnswer(entry) === normalizeRoundAnswer(answerValue)))) {
      setError("Escribe un nombre que todavía no hayas añadido.");
      return;
    }

    setBusy(true);
    try {
      const answerData = {
        sessionId,
        authUid: auth.currentUser.uid,
        testId: activeTestId,
        teamId: joinedTeamId,
        participantName: displayName.trim(),
        value: answerValue,
        submittedAt: serverTimestamp(),
        reviewed: false,
        ...(clueRound
          ? { clueIndex: activeTest?.pasitoClueIndex ?? 0 }
          : {}),
        ...((coordinatedPasito || (surprise && silhouetteActive)) ? { pasitoClueId: activeTest?.pasitoClueId ?? "0" } : {}),
        ...(pasitoPass ? { pasitoPass: true } : {}),
        ...(turnResponseId ? { turnId: turnResponseId } : {}),
      };
      if (multipleEntries) {
        const entries = collection(db, "sessions", sessionId, "answers");
        if (surprise && topTenActive) await surpriseCommand({action:"topTenGuess",sessionId,value:answerValue});
        else await saveSingleAnswer(doc(entries),answerData,surprise);
      } else {
        const owner = participationMode === "team" ? joinedTeamId : auth.currentUser.uid;
        const scope = turnResponseId ? `_t${turnResponseId}` : clueRound ? `_p${activeTest?.pasitoClueId ?? "0"}` : "";
        await saveSingleAnswer(doc(db, "sessions", sessionId, "answers", `${activeTestId}${scope}_${owner}`), answerData,surprise);
        answerReceipt(receiptKey, true);
        if (lastAnswerKey.current === receiptKey) setSentAnswerKey(receiptKey);
      }
      if (multipleEntries) {
        setAnswer("");
        setError("");
        if (topTenActive) setTopTenEntries((entries) => [...entries, answerValue]);
        setMessage(topTenActive ? "Nombre añadido." : "Palabra añadida.");
      } else if (altoElLapizActive) {
        setError("");
        setMessage("Respuesta enviada. Espera la revisión del presentador.");
      } else {
        setMessage(participationMode === "team"
          ? "Respuesta de tu equipo enviada. Espera a que contesten los demás equipos."
          : "Respuesta enviada. Espera la decisión del presentador.");
      }
    } catch (submitError) {
      console.error(submitError);
      const errorCode =
        typeof submitError === "object" &&
        submitError !== null &&
        "code" in submitError &&
        typeof submitError.code === "string"
          ? submitError.code
          : "";
      setError(errorCode === "permission-denied"
        ? "Solo el anfitrión designado puede responder, el equipo ya contestó o la prueba se ha cerrado."
        : "No se pudo enviar la respuesta.");
    } finally {
      setBusy(false);
    }
  }

  async function assignTeamCaptain() {
    if (
      !sessionId ||
      !joinedTeamId ||
      !isJoinedTeamCreator ||
      sessionStatus !== "waiting" ||
      !selectedCaptainUid
    ) return;

    const captain = teamMembers.find((member) => member.id === selectedCaptainUid);
    if (!captain) {
      setError("El anfitrión debe formar parte de este equipo.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, "sessions", sessionId, "teams", joinedTeamId), {
        captainUid: captain.id,
        captainName: captain.displayName,
      });
      setMessage(`${captain.displayName} será el anfitrión del equipo.`);
    } catch (captainError) {
      console.error(captainError);
      setError("No se pudo guardar el anfitrión del equipo.");
    } finally {
      setBusy(false);
    }
  }

  async function joinSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checkingSession || !sessionCode || (requireName && !displayName.trim())) return;
    if (sessionParticipationMode === "team" && !selectedTeamId && !teamName.trim()) {
      setError("Crea un equipo o selecciona uno existente para unirte al concurso.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const user = await getSessionUser();
      const sessionQuery = query(
        collection(db, "sessions"),
        where("accessCode", "==", sessionCode),
        where("status", "in", ["waiting", "live"]),
      );
      const sessionSnapshot = await getDocs(sessionQuery);
      const sessionDocument = sessionSnapshot.docs[0] || await resolveSurpriseRoom(sessionCode,"player");

      if (!sessionDocument) {
        setError("No encontramos una sesión abierta con ese código.");
        return;
      }

      const sessionData = sessionDocument.data();
      if (sessionData.status === "live" && sessionData.settings?.allowLateJoin === false) {
        setError("El presentador ha cerrado las incorporaciones a esta sesión.");
        return;
      }
      if (teamName.trim() && sessionData.settings?.allowTeamCreation === false) {
        setError("El presentador ha desactivado la creación de equipos nuevos.");
        return;
      }

      let teamId: string | null = null;
      let teamCreatorId = "";
      let teamCaptain = { uid: "", name: "" };
      if (selectedTeamId) {
        teamId = selectedTeamId;
        const selectedTeam = availableTeams.find((team) => team.id === selectedTeamId);
        teamCreatorId = selectedTeam?.createdBy || "";
        teamCaptain = {
          uid: selectedTeam?.captainUid || "",
          name: selectedTeam?.captainName || "",
        };
      } else if (teamName.trim()) {
        const team = await addDoc(
          collection(db, "sessions", sessionDocument.id, "teams"),
          {
            sessionId: sessionDocument.id,
            name: teamName.trim(),
            score: 0,
            createdBy: user.uid,
            captainUid: "",
            captainName: "",
            createdAt: serverTimestamp(),
          },
        );
        teamId = team.id;
        teamCreatorId = user.uid;
      }

      await setDoc(
        doc(db, "sessions", sessionDocument.id, "participants", user.uid),
        {
          sessionId: sessionDocument.id,
          authUid: user.uid,
          displayName: displayName.trim(),
          teamId,
          connected: true,
          joinedAt: serverTimestamp(),
        },
      );

      saveSessionCode(sessionCode);
      setSurprise(sessionData.surprise === true);
      setSessionId(sessionDocument.id);
      setJoinedTeamId(teamId);
      setIsJoinedTeamCreator(Boolean(teamId && teamCreatorId === user.uid));
      setTeamCaptainUid(teamCaptain.uid);
      setTeamCaptainName(teamCaptain.name);
      setSelectedCaptainUid(teamCaptain.uid);
      setJoined(true);
      setMessage("Te has unido correctamente. Espera las instrucciones del presentador.");
    } catch (joinError) {
      console.error(joinError);
      setError("No se pudo entrar. Comprueba que Anonymous está habilitado en Firebase.");
    } finally {
      setBusy(false);
    }
  }

  const phaseTransitionClass = transitionClass(ambience);
  const imageGuess = isImageGuessTest(activeTest?.mechanicTitle || "", activeTest?.mechanicId);
  const movieEmojiActive = isMovieEmojiTest(activeTest?.mechanicTitle || "");
  const phaseMediaUrl = orderingActive || songGuessActive || whatNextActive || milOjosActive || silhouetteActive || activeTest?.mechanicId === "hidden_ad"
    ? ""
    : movieEmojiActive
    ? activePhase === "solution"
      ? activeTest?.mediaUrl
      : ""
    : imageGuess
      ? activePhase === "test"
        ? activeTest?.logoMysteryImageUrl
        : activePhase === "solution"
          ? activeTest?.logoSolutionImageUrl
          : ""
      : activeTest?.mediaUrl;
  const phaseMediaName = orderingActive || songGuessActive || whatNextActive
    ? ""
    : movieEmojiActive
    ? activeTest?.mediaName
    : imageGuess
      ? activePhase === "test"
        ? activeTest?.logoMysteryImageName
        : activeTest?.logoSolutionImageName
      : activeTest?.mediaName;
  const visibleTeamAnswers = revealedAnswers
    .filter((entry) => entry.testId === activeTestId)
    .filter((entry) => entry.teamId)
    .filter((entry, index, list) => list.findIndex((answerEntry) => answerEntry.teamId === entry.teamId) === index)
    .slice(0, answerRevealIndex);
  const lastStandingRound = activeTest?.mechanicId === "last_standing";
  const telephoneRound = activeTest?.mechanicId === "drawing_telephone";
  const liveTestScreen = joined && sessionStatus === "live" && activeTest !== null;
  const intermissionScreen = joined && sessionStatus === "live" && intermission;

  return (
    <main data-contest-motion={ambience.animations ? "on" : "off"} style={{
      ...lookColors(design), ...motionTiming(ambience),
      backgroundColor: liveTestScreen ? design.primaryColor : design.backgroundColor,
      color: contrastInk(liveTestScreen ? design.primaryColor : design.backgroundColor),
    }} className={`min-h-screen ${liveTestScreen ? "px-4 py-6 sm:px-6 sm:py-8" : "flex items-center justify-center px-5 py-10"}`}>
      <section className={liveTestScreen ? "mx-auto w-full max-w-2xl" : "w-full max-w-md rounded-[var(--look-radius)] bg-white/90 p-7 text-center text-[#173F32] shadow-xl shadow-[#173F32]/10"}>
        {importMediaFailed && joined && <p role="alert">No se pudo cargar el recurso privado de la sesión. <button onClick={retryImportMedia}>Reintentar</button></p>}
        {!liveTestScreen && (
          <>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8BE50] text-3xl">
          🎉
        </div>
        <p className="mt-6 text-xs font-black uppercase tracking-widest text-[#829487]">
          ¡Noshe de Trivia!
        </p>
        <h1 className="mt-2 text-3xl font-black">
          {intermissionScreen ? "Descansito" : joined
            ? sessionStatus === "finished"
              ? "Concurso terminado"
              : sessionStatus === "live"
                ? "En directo"
                : "Ya estás dentro"
            : "Únete a la sesión"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#718176]">
          {intermissionScreen ? "El concurso continuará cuando lo indique el presentador." : joined
            ? sessionStatus === "waiting"
              ? "Esperando a que el presentador empiece."
              : sessionStatus === "live"
                ? "El presentador está preparando la prueba."
                : "Gracias por participar en el concurso."
            : "Escanea el QR del presentador o introduce el código que aparece en pantalla."}
        </p>

        {joined && sessionStatus === "finished" && (
          <div>
            {teams.length > 0 && (
              <p className="mt-4 text-xl font-black">
                🏆 {teams.filter(team => team.score === teams[0].score).map(team => team.name).join(" · ")} · {teams[0].score} puntos
              </p>
            )}
            <a href="/join" className="mt-4 inline-block rounded-lg bg-[#173F32] px-4 py-2 font-bold text-white">Unirme a otro concurso</a>
          </div>
        )}
        {!joined && <form onSubmit={joinSession}>
          <label className="mt-7 block text-left text-xs font-bold uppercase tracking-wider text-[#829487]">
            Código de sesión
            <input
              value={sessionCode}
              onChange={(event) => {
                setSessionCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setCheckedCode("");
                setAvailableTeams([]);
                setSelectedTeamId("");
              }}
              inputMode="numeric"
              placeholder="000000"
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] px-4 py-4 text-center text-2xl font-black tracking-[0.3em] outline-none focus:border-[#173F32]"
            />
          </label>

          <label className="mt-4 block text-left text-xs font-bold uppercase tracking-wider text-[#829487]">
            Tu nombre {requireName ? "" : "(opcional)"}
            <input
              required={requireName}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Ej. Pablo"
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
            />
          </label>

          {(sessionParticipationMode === "team" || allowTeamCreation || availableTeams.length > 0) && <label className="mt-4 block text-left text-xs font-bold uppercase tracking-wider text-[#829487]">
            {sessionParticipationMode === "team" ? "Elige o crea tu equipo" : "Equipo (opcional)"}
            {availableTeams.length > 0 && (
              <select
                value={selectedTeamId}
                onChange={(event) => {
                  setSelectedTeamId(event.target.value);
                  if (event.target.value) setTeamName("");
                }}
                className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
              >
                <option value="">Crear un equipo nuevo</option>
                {availableTeams.map((team) => (
                  <option key={team.id} value={team.id}>{`Unirse a ${team.name}`}</option>
                ))}
              </select>
            )}
            {allowTeamCreation ? (
              <input
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                disabled={Boolean(selectedTeamId)}
                placeholder="Ej. Los Trivialistas"
                className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
              />
            ) : (
              <p className="mt-2 rounded-xl bg-[#F6EEDC] px-3 py-2 text-xs text-[#829487]">
                {availableTeams.length > 0
                  ? "La creación de equipos nuevos está cerrada. Elige un equipo existente."
                  : "No hay equipos disponibles. Pide al presentador que permita crear uno."}
              </p>
            )}
          </label>}

          <button
            type="submit"
            disabled={busy || checkingSession || sessionCode.length !== 6 || (requireName && !displayName.trim()) || (sessionParticipationMode === "team" && !selectedTeamId && !teamName.trim())}
            className="mt-6 w-full rounded-xl bg-[#173F32] px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {checkingSession ? "Comprobando sesión…" : busy ? "Entrando..." : "Unirme a la sesión"}
          </button>
        </form>}

        {joined && (
          <div className="mt-6 rounded-2xl bg-[#173F32] p-5 text-left text-[#F6EEDC]">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">
              Estado de la sesión
            </p>
            <p className="mt-2 text-xl font-black">
              {sessionStatus === "waiting"
                ? "Esperando al presentador"
                : sessionStatus === "live"
                  ? "¡La sesión está en directo!"
                  : "Sesión finalizada"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#D7E1D8]">
              Esta pantalla se actualizará automáticamente cuando cambie el estado del concurso.
            </p>
          </div>
        )}

        {joined && joinedTeamId && (
          <section className="mt-5 rounded-2xl bg-white/80 p-5 text-left">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#829487]">Tu equipo</p>
            <h2 className="mt-1 text-xl font-black">{joinedTeamName}</h2>
            {resolvedCaptainName ? (
              <p className="mt-2 text-sm text-[#718176]">
                Anfitrión: <span className="font-black text-[#173F32]">{resolvedCaptainName}</span>
                {isTeamCaptain ? " · Tú enviarás las respuestas del equipo." : " · Esta persona responderá por el equipo."}
              </p>
            ) : isJoinedTeamCreator && sessionStatus === "waiting" ? (
              <div className="mt-4">
                <label className="block text-xs font-black uppercase tracking-wider text-[#829487]">
                  Elige quién responderá por el equipo
                  <select
                    value={selectedCaptainUid}
                    onChange={(event) => setSelectedCaptainUid(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold text-[#173F32]"
                  >
                    <option value="">Selecciona una persona</option>
                    {teamMembers.map((member) => (
                      <option key={member.id} value={member.id}>{member.displayName}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => void assignTeamCaptain()}
                  disabled={busy || !selectedCaptainUid}
                  className="mt-3 w-full rounded-xl bg-[var(--look-primary)] px-4 py-3 text-sm font-black text-[color:var(--look-on-primary)] disabled:opacity-40"
                >
                  Confirmar anfitrión
                </button>
                <p className="mt-2 text-xs text-[#829487]">Puedes elegirte a ti o a cualquier otra persona que ya se haya unido.</p>
              </div>
            ) : (
              <p className="mt-2 rounded-xl bg-[#F7EBCB] p-3 text-xs font-bold text-[#6F5A20]">
                {sessionStatus === "waiting"
                  ? "Quien creó el equipo debe elegir a la persona que responderá."
                  : "Este equipo aún no tiene anfitrión asignado. Avisa al presentador."}
              </p>
            )}
          </section>
        )}

          </>
        )}

        {liveTestScreen && activeTest && (
          <section key={activeTestId + "/" + activePhase} className={`${phaseTransitionClass} border p-5 text-left shadow-xl sm:p-7`} style={mobilePanelStyle(design, activePhase)}>
            {lastStandingRound && (activePhase === "test" || activePhase === "solution") ? (
              <div className="mt-4"><LastStandingScore progress={activeTest.lastStanding} mobile /></div>
            ) : telephoneRound && activePhase === "test" ? (
              <TelephoneMobile key={activeTest.telephone?.id + "/" + activeTest.telephone?.cursor} sessionId={sessionId} testId={activeTestId} progress={activeTest.telephone} />
            ) : telephoneRound && activePhase === "solution" ? (
              <TelephoneHistory sessionId={sessionId} testId={activeTestId} progress={activeTest.telephone} />
            ) : <>
            {!orderingActive && !songGuessActive && !milOjosActive && (
              <>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#6F5A20]">
                  {activePhase === "solution" ? (telephoneRound ? "Cadena revelada" : lastStandingRound ? "Resultado" : "Solución") : activePhase === "answers" ? "Respuestas" : activePhase === "test" ? "Prueba activa" : "Introducción"}
                </p>
                {laUnionActive ? (
                  <h2 className="mt-2 text-2xl font-black wrap-anywhere sm:text-3xl">{activeTest.name}</h2>
                ) : <TestPresentationTitle
                  key={`${activeTestId}-${activePhase}`}
                  title={activeTest.name}
                  mechanicTitle={activeTest.mechanicTitle}
                  type={activeTest.type}
                  level="h2"
                  animate={false}
                  className="mt-2 text-2xl sm:text-3xl"
                />}
                {activeTest.type && !laUnionActive && <p className="mt-1 text-xs font-bold text-[#6F5A20]">{activeTest.type}</p>}
                {!activeTest.isMobilePilot && activeTest.points > 0 && (
                  <p className="mt-3 w-fit rounded-full bg-[var(--look-primary)] px-4 py-2 text-sm font-black text-[color:var(--look-on-primary)]">
                    {geoGuessrActive
                      ? "Hasta 3 puntos · calle 3 / barrio 2"
                      : `${activeTest.points} ${activeTest.points === 1 ? "punto" : "puntos"}`}
                  </p>
                )}
                {clueRound && activePhase === "test" && (
                  <p className="mt-3 text-sm font-black text-[#6F5A20]">
                    Pista {activeTest.pasitoClueIndex + 1} · {activeTest.points} {activeTest.points === 1 ? "punto" : "puntos"} si aciertas
                  </p>
                )}
                {activePhase === "solution" && activeTest.logoSolutionImageUrl.startsWith("/banco-personas/") && (
                  <a className="text-xs underline" href="/banco-personas/creditos.html" target="_blank" rel="noreferrer">Créditos de las fotografías</a>
                )}
                {phaseMediaUrl && (
                  <div className="mt-4 overflow-hidden rounded-xl bg-white/40 p-2">
                    {imageGuess || activeTest.mediaType.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={phaseMediaUrl} alt={phaseMediaName || (activePhase === "solution" ? "Imagen de la solución" : "Imagen por descubrir")} className="max-h-64 w-full rounded-lg object-contain" />
                    ) : activeTest.mediaType.startsWith("audio/") ? (
                      <audio ref={(element) => { mediaRef.current = element; }} controls className="w-full" src={phaseMediaUrl} muted={mediaMuted} />
                    ) : (
                      <video ref={(element) => { mediaRef.current = element; }} controls className="max-h-64 w-full rounded-lg" src={phaseMediaUrl} muted={mediaMuted} />
                    )}
                  </div>
                )}
              </>
            )}
            {activePhase === "test" && mobilePilotActive && participationMode !== "oral" && (
              <div className="mt-5 rounded-2xl bg-white/70 p-4">
                <h3 className="text-center text-lg font-black">{activeTest.name}</h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {MOBILE_PILOT_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={answer === option}
                      onClick={() => setAnswer(option)}
                      disabled={answerSent || !canSendMobile || responseTimeExpired}
                      className={`rounded-xl px-5 py-4 text-2xl font-black text-white disabled:opacity-40 ${answer === option ? "bg-[#E77D62]" : "bg-[#173F32]"}`}
                    >
                      <span className="block">{option}</span><span className="mt-1 block break-words text-sm">{activeTest.pilotOptions[option] !== option ? activeTest.pilotOptions[option] : ""}</span>
                    </button>
                  ))}
                </div>
                {participationMode === "team" && !isTeamCaptain && (
                  <p className="mt-3 text-center text-xs font-bold text-[#9B4E3D]">
                    Solo el anfitrión designado puede responder desde su móvil.
                  </p>
                )}
              </div>
            )}
            {altoElLapizActive && activePhase === "test" && (
              <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-[#173F32] p-4 text-[#F6EEDC]">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-[#E8BE50]">
                    Temática
                  </p>
                  <p className="mt-1 text-lg font-black">{activeTest.altoTheme}</p>
                </div>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#E8BE50] text-3xl font-black text-[#173F32]">
                  {activeTest.altoLetter}
                </span>
              </div>
            )}
            {activePhase === "test" &&
              currentTime > 0 &&
              activeTest?.answerDeadline > 0 && (
                <p
                  aria-live="polite"
                  className={`mt-4 rounded-xl bg-[#173F32] p-4 text-center text-2xl font-black text-[#F6EEDC] ${
                    answerSecondsRemaining === 0 ? "text-[#E77D62]" : ""
                  }`}
                >
                  {Math.floor(answerSecondsRemaining / 60)}:
                  {String(answerSecondsRemaining % 60).padStart(2, "0")}
                </p>
              )}
            {!orderingActive &&
              !songGuessActive &&
              !whatNextActive &&
              !choiceRound &&
              !performanceRound &&
              !advancedRound &&
              !topTenActive &&
              !milOjosActive &&
              !altoElLapizActive && (
            activePhase === "answers" && mobilePilotActive && participationMode !== "team" ? (
              <p className="mt-4 text-sm font-bold">{participationMode === "oral" ? "La piloto se ha respondido en voz alta." : "Las respuestas se muestran en la TV."}</p>
            ) : activePhase === "answers" && mobilePilotActive ? (
              <div className="mt-5 space-y-3">
                <h3 className="text-center text-lg font-black">Respuestas de los equipos</h3>
                {visibleTeamAnswers.map((entry, index) => (
                  <article key={entry.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/70 p-3">
                    <span className="text-xs font-black text-[#829487]">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{teams.find((team) => team.id === entry.teamId)?.name || "Equipo"}</span>
                    <span className="text-right text-lg font-black">{entry.value}</span>
                  </article>
                ))}
                {visibleTeamAnswers.length === 0 && <p className="text-center text-sm text-[#829487]">Preparando las respuestas…</p>}
              </div>
            ) : activePhase === "solution" && activeTest.isMobilePilot ? (
              <div className="mt-5 space-y-4">
                {activeTest.pilotResponses.length > 0 && <h3 className="text-center text-lg font-black">Respuestas recibidas</h3>}
                <div className="grid gap-2 sm:grid-cols-2">
                  {activeTest.pilotResponses.map((response) => (
                    <article key={response.teamId} className="flex items-center justify-between gap-3 rounded-xl bg-white/70 p-3">
                      <span className="text-sm font-bold">{response.teamName}</span>
                      <span className="rounded-lg bg-[#E8BE50] px-3 py-1 text-lg font-black">{response.option}</span>
                    </article>
                  ))}
                </div>
                <div className="rounded-xl bg-[#173F32] p-4 text-center text-white">
                  <p className="text-xs font-bold">Respuesta correcta</p>
                  <p className="mt-1 text-4xl font-black">{activeTest.pilotCorrectOption || "B"}</p>
                  <p className="mt-2 text-lg font-black">{activeTest.pilotOptions[activeTest.pilotCorrectOption || "B"]}</p>
                </div>
              </div>
            ) : activePhase === "test" && mobilePilotActive ? null
            : activePhase === "answers" && imageGuess ? (
              <div className="mt-5 space-y-3">
                <h3 className="text-center text-lg font-black">Respuestas de los equipos</h3>
                <ol className="space-y-2">
                  {visibleTeamAnswers.map((entry, index) => (
                    <li key={entry.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/70 p-3">
                      <span className="text-xs font-black text-[#829487]">{index + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-bold">{teams.find((team) => team.id === entry.teamId)?.name || "Equipo"}</span>
                      <span className="text-right text-sm font-black">{entry.value}</span>
                    </li>
                  ))}
                </ol>
                {visibleTeamAnswers.length === 0 && (
                  <p className="text-center text-sm text-[#829487]">Preparando las respuestas…</p>
                )}
              </div>
            ) : activePhase === "solution" && cinemaActive ? (
              <dl className="mt-5 grid gap-2 sm:grid-cols-2">
                {activeTest.cinemaItems.map(({ letter, movieTitle }) => (
                  <div key={letter} className="flex items-center gap-3 rounded-xl bg-white/70 p-3 font-bold">
                    <dt className="shrink-0 rounded-lg bg-[#E8BE50] px-3 py-1 text-[#173F32]">{letter}</dt>
                    <dd className="min-w-0 wrap-anywhere">{movieTitle || "—"}</dd>
                  </div>
                ))}
              </dl>
            ) : activePhase === "solution" && laUnionActive ? (
              <div className="mt-5 grid grid-cols-5 gap-2">
                {Object.entries(laUnionPairs).map(([letter, number]) => (
                  <article key={letter} className="rounded-xl bg-white/70 p-3 text-center">
                    <p className="text-sm font-black">{letter}</p>
                    <p className="mt-1 text-xl font-black text-[#6F5A20]">{number || "—"}</p>
                  </article>
                ))}
              </div>
            ) : laUnionActive && activePhase !== "introduction" ? null
            : activePhase === "solution" && geoGuessrActive ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <article className="rounded-xl bg-white/70 p-4 text-center">
                  <p className="text-xs font-black uppercase tracking-wider text-[#829487]">Calle · 3 puntos</p>
                  <p className="mt-2 text-xl font-black">{geoGuessrAnswers.street || "—"}</p>
                </article>
                <article className="rounded-xl bg-white/70 p-4 text-center">
                  <p className="text-xs font-black uppercase tracking-wider text-[#829487]">Barrio · 2 puntos</p>
                  <p className="mt-2 text-xl font-black">{geoGuessrAnswers.neighborhood || "—"}</p>
                </article>
              </div>
            ) : activePhase === "answers" && orderingActive ? null : (
              (wordChainActive || orderingActive) &&
              (activePhase === "test" || activePhase === "solution") ? (
                wordChainActive ? (
                  <WordChainPresentation
                    content={activeTest.content}
                    solution={activeTest.solution}
                    revealSolution={activePhase === "solution"}
                    className="mt-5 text-xl sm:text-2xl"
                  />
                ) : activePhase === "solution" ? (
                  <LetterSequencePresentation
                    value={activeTest.solution}
                    className="mt-5 text-2xl"
                  />
                ) : (
                  <p className="mt-4 text-sm leading-relaxed text-[#4C472B]">
                    {activeTest.content || "Ordena los fragmentos de más antiguo a más nuevo."}
                  </p>
                )
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-[#4C472B]">
                  {activePhase === "solution" ? activeTest.solution : activePhase === "test" ? activeTest.content || (imageGuess ? defaultImageGuessPrompt(activeTest.mechanicTitle) : "") : activeTest.description}
                </p>
              )
            ))}

            {whatNextActive &&
              activePhase === "test" &&
              activeTest.whatNextStage !== "question" && (
                <p className="mt-5 rounded-xl bg-white/70 p-4 text-center text-sm font-bold">
                  {activeTest.whatNextStage === "preview"
                    ? "Mira el fragmento en la TV. El presentador abrirá las opciones después."
                    : "Mira el vídeo completo en la TV. Las respuestas se mostrarán al terminar."}
                </p>
              )}
            {(orderingActive || songGuessActive) && activePhase !== "test" && (
              <p className="mt-5 rounded-xl bg-white/70 p-4 text-center text-sm font-bold">
                {activePhase === "solution"
                  ? "La solución se muestra en la TV."
                  : activePhase === "answers"
                    ? "Las respuestas se muestran en la TV."
                    : "Espera a que el presentador empiece la prueba."}
              </p>
            )}
            {milOjosActive && activePhase === "test" && !activeTest.content && <p role="status">Mira el vídeo en la TV. Las preguntas aparecerán después.</p>}
            {milOjosActive && activePhase !== "test" && (
              <p className="mt-5 rounded-xl bg-white/70 p-4 text-center text-sm font-bold">
                Las respuestas y la puntuación se muestran en la TV.
              </p>
            )}

            {choiceRound && activePhase === "solution" && (
              <RoundChoices content={readMultipleChoiceContent(activeTest.content)} correct={activeTest.solution} />
            )}
            {topTenActive && activePhase === "solution" && (
              <ol className="list-decimal space-y-1 px-6 py-3 text-sm font-bold">
                {readTopTen(activeTest.solution).map(([name]) => <li key={name}>{name}</li>)}
              </ol>
            )}
            {pausedSeconds > 0 && <p role="status">En pausa · quedan {pausedSeconds} s</p>}
            {advancedRound && activePhase === "test" && (
              <AdvancedRoundPlayer surprise={surprise} key={activeTestId + "/" + (joinedTeamId ?? "") + "/" + isTeamCaptain + "/" + participationMode} sessionId={sessionId} testId={activeTestId}
                kind={activeTest.mechanicId} content={activeTest.content} teamId={joinedTeamId} userId={auth.currentUser?.uid || ""}
                displayName={displayName} captain={Boolean(isTeamCaptain)} mode={participationMode} expired={responseTimeExpired} state={activeTest.advanced} />
            )}
            {advancedRound && activePhase === "solution" && (
              <div className="mt-4 rounded-xl bg-white/70 p-4 text-center text-sm font-bold">
                {activeTest.advanced.results?.find(({ teamId }) => teamId === (participationMode === "individual" && !hotPotato ? auth.currentUser?.uid : joinedTeamId))?.detail || "La solución se muestra en la TV."}
              </div>
            )}
            {activePhase === "test" && cinemaPlaying && (
              <p role="status" className="mt-4 rounded-xl bg-white/70 p-3 text-center text-sm font-bold">
                Mira el fragmento {CINEMA_LETTERS[cinemaPlaybackIndex]} en la TV. Podréis responder al terminar los siete.
              </p>
            )}
            {coordinatedPasito && activePhase === "answers" && (
              <p className="mt-4 rounded-xl bg-white/70 p-3 text-center text-sm font-bold">Mira las respuestas de la pista {activeTest.pasitoClueIndex + 1} en la TV.</p>
            )}
            {coordinatedPasito && activePhase === "solution" && activeTest.pasitoWinners.length > 0 && (
              <section className="mt-4 rounded-xl bg-white/70 p-3 text-center text-sm font-bold">
                <h3>Aciertos en la pista {activeTest.pasitoClueIndex + 1}</h3>
                <ul>{activeTest.pasitoWinners.map(({ answerId, name }) => <li key={answerId}>{name}</li>)}</ul>
              </section>
            )}
            {coordinatedPasito && activePhase === "test" && !pasitoEligible && (
              <p className="mt-4 rounded-xl bg-white/70 p-3 text-sm font-bold">La prueba ya estaba en marcha. Podrás responder en la siguiente prueba.</p>
            )}
            {activePhase === "test" && (!milOjosActive || Boolean(activeTest.content)) && !cinemaPlaying && pasitoEligible &&
              (!advancedRound || hotPotato) &&
              participationMode !== "oral" &&
              canAnswerTurn &&
              (!whatNextActive || activeTest.whatNextStage === "question") && (
              <form onSubmit={submitAnswer} className="mt-5">
                {altoElLapizActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Cada {participationMode === "team" ? "equipo" : "participante"} envía una única respuesta.
                  </p>
                )}
                {laListaActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Añade una palabra cada vez.
                  </p>
                )}
                {topTenActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center font-bold">{activeTest.content}</p>
                )}
                {songGuessActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Escucha el fragmento en la TV y escribe el título de la canción.
                  </p>
                )}
                {unoArribaUnoAbajoActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Se acepta el resultado exacto, uno por encima o uno por debajo.
                  </p>
                )}
                {geoGuessrActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Calle correcta: 3 puntos · barrio correcto: 2 puntos.
                  </p>
                )}
                {priceGuessActive && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Escribe la cifra más alta que creas posible sin pasarte.
                  </p>
                )}
                {orderingActive && orderingPlaybackIndex < orderingLetters.length && (
                  <p className="mb-3 rounded-xl bg-white/70 p-3 text-center text-xs font-bold">
                    Escucha los cinco fragmentos. El orden se habilitará cuando aparezca el mosaico de repaso.
                  </p>
                )}
                {participationMode === "team" && !joinedTeamId && (
                  <div className="mb-3 rounded-xl bg-[#FBE5DF] p-3 text-xs font-bold text-[#9B4E3D]">
                    <p>Necesitas un equipo para responder a esta prueba.</p>
                    <a className="mt-2 inline-block underline" href={`/join?session=${sessionCode}&equipo=elegir`}>Elegir equipo</a>
                  </div>
                )}
                {participationMode === "team" && joinedTeamId && !isTeamCaptain && !mobilePilotActive && (
                  <p className="mb-3 rounded-xl bg-[#F7EBCB] p-3 text-xs font-bold text-[#6F5A20]">
                    Responde desde el móvil de {resolvedCaptainName || "la persona designada como anfitrión"}.
                  </p>
                )}
                {cinemaActive ? (
                  !answerSent && <fieldset disabled={!canSendMobile || responseTimeExpired || busy} className="grid gap-3 sm:grid-cols-2">
                    <legend className="mb-3 text-sm font-bold">Escribe el título de cada película. Si no lo sabes, escribe «Paso».</legend>
                    {CINEMA_LETTERS.map((letter) => (
                      <label key={letter} className="flex items-center gap-2 text-sm font-black">
                        <span className="rounded-lg bg-[#E8BE50] px-3 py-2 text-[#173F32]">{letter}</span>
                        <span className="sr-only">Película {letter}</span>
                        <input required maxLength={120} value={cinemaAnswers[letter] || ""}
                          onChange={(event) => setCinemaAnswers((current) => ({ ...current, [letter]: event.target.value }))}
                          className="min-w-0 flex-1 rounded-xl border border-[#173F32]/30 bg-white px-3 py-2 text-base text-[#173F32]" />
                      </label>
                    ))}
                  </fieldset>
                ) : choiceRound ? (
                  <RoundChoices content={readMultipleChoiceContent(activeTest.content)} selected={answer} disabled={answerSent || !canSendMobile || responseTimeExpired} onSelect={setAnswer} />
                ) : laUnionActive ? (
                  <>
                    <p className="mb-3 text-sm font-bold">
                      Mira las opciones en la TV y elige un número para cada letra. Usa cada número una sola vez.
                    </p>
                    <LaUnionInput
                      key={activeTestId}
                      value={laUnionAnswer}
                      disabled={busy || answerSent || responseTimeExpired || !canSendMobile}
                      onChange={setLaUnionAnswer}
                    />
                  </>
                ) : <label className="block text-xs font-black uppercase tracking-wider text-[#6F5A20]">
                  {participationMode === "team" ? "Respuesta de tu equipo" : "Tu respuesta"}
                  {mobilePilotActive ? (
                    <p className="mt-2 text-sm font-bold normal-case tracking-normal">
                      Elige una de las cuatro opciones para practicar.
                    </p>
                  ) : milOjosActive ? (
                    <div className="mt-3 space-y-3">
                      {(["first", "second"] as const).map((question, index) => (
                        <div key={question}>
                          <p className="text-sm font-black normal-case tracking-normal text-[#173F32]">
                            {index + 1}. {activeTest.milOjosQuestions[question]}
                          </p>
                          <input
                            required
                            value={milOjosAnswers[question]}
                            onChange={(event) =>
                              setMilOjosAnswers((previous) => ({
                                ...previous,
                                [question]: event.target.value,
                              }))
                            }
                            disabled={answerSent || (participationMode === "team" && (!joinedTeamId || !isTeamCaptain))}
                            placeholder={`Respuesta ${index + 1}`}
                            className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm text-[#173F32] outline-none focus:border-[#173F32] disabled:opacity-60"
                          />
                        </div>
                      ))}
                    </div>
                  ) : whatNextActive ? (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {WHAT_NEXT_OPTIONS.map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={answer === option}
                          onClick={() => setAnswer(option)}
                          disabled={answerSent || !isTeamCaptain}
                          className={`rounded-xl px-5 py-4 text-2xl font-black text-white disabled:opacity-40 ${
                            answer === option ? "bg-[#E77D62]" : "bg-[#173F32]"
                          }`}
                        >
                          {option}
                          <span className="mt-1 block text-xs font-bold">
                            {whatNextOptions[option]}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : altoElLapizActive || multipleEntries ? (
                    <input
                      required
                      type="text"
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      disabled={answerSent || (multipleEntries && (responseTimeExpired || !canSendMobile))}
                      maxLength={topTenActive ? 100 : undefined}
                      placeholder={topTenActive ? "Escribe un nombre…" : laListaActive ? "Añade una palabra de la temática..." : `Palabra que empiece por ${activeTest.altoLetter}...`}
                      className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm text-[#173F32] outline-none focus:border-[#173F32] disabled:opacity-60"
                    />
                  ) : orderingActive ? (
                    <>
                      <span className="mb-3 mt-2 block text-xs font-bold normal-case tracking-normal text-[#D7E1D8]">
                        Arrastra las letras para ordenarlas de más antiguo a más
                        nuevo.
                      </span>
                      <LetterOrderInput
                        key={activeTestId}
                        value={orderingAnswer}
                        disabled={answerSent || (orderingActive && orderingPlaybackIndex < orderingLetters.length) || (participationMode === "team" && (!joinedTeamId || !isTeamCaptain))}
                        onOrderChange={(value) =>
                          setOrderingAnswers((previous) => ({
                            ...previous,
                            [activeTestId]: value,
                          }))
                        }
                      />
                      <LetterSequencePresentation
                        value={orderingAnswer}
                        className="mt-4 text-xl"
                      />
                    </>
                  ) : priceGuessActive ? (
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      disabled={answerSent || (participationMode === "team" && (!joinedTeamId || !isTeamCaptain))}
                      placeholder="Tu estimación en euros..."
                      className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm text-[#173F32] outline-none focus:border-[#173F32] disabled:opacity-60"
                    />
                  ) : unoArribaUnoAbajoActive ? (
                    <input
                      required
                      type="number"
                      step="1"
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      disabled={answerSent || (participationMode === "team" && (!joinedTeamId || !isTeamCaptain))}
                      placeholder="Escribe un número entero..."
                      className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm text-[#173F32] outline-none focus:border-[#173F32] disabled:opacity-60"
                    />
                  ) : mathRound ? (
                    <input required inputMode="decimal" maxLength={32} value={answer} onChange={(event) => setAnswer(event.target.value)} disabled={answerSent || responseTimeExpired || (participationMode === "team" && !isTeamCaptain)} placeholder="Resultado sin calculadora…" className="mt-2 w-full rounded-xl border p-3 text-sm" />
                  ) : wordChainActive ? (
                    <input
                      required
                      type="text"
                      value={answer}
                      onChange={(event) =>
                        setAnswer(singleWord(event.target.value))
                      }
                      disabled={answerSent || (participationMode === "team" && (!joinedTeamId || !isTeamCaptain))}
                      placeholder="Escribe una sola palabra..."
                      className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm text-[#173F32] outline-none focus:border-[#173F32] disabled:opacity-60"
                    />
                  ) : (
                    <textarea
                      required
                      maxLength={coordinatedPasito || silhouetteActive || activeTest.mechanicId === "riddle" ? 500 : undefined}
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      disabled={answerSent || (coordinatedPasito && responseTimeExpired) || (participationMode === "team" && (!joinedTeamId || !isTeamCaptain))}
                      placeholder={songGuessActive ? "Escribe el nombre de la canción..." : "Escribe tu respuesta..."}
                      className="mt-2 min-h-24 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm text-[#173F32] outline-none focus:border-[#173F32] disabled:opacity-60"
                    />
                  )}
                </label>}
                <button
                  type="submit"
                  disabled={busy || (answerSent && !multipleEntries) || !isAnswerReady || responseTimeExpired || !canSendMobile || (orderingActive && orderingPlaybackIndex < orderingLetters.length)}
                  className="mt-3 w-full rounded-xl bg-[var(--look-primary)] px-4 py-3 text-sm font-black text-[color:var(--look-on-primary)] disabled:opacity-40"
                >
                  {multipleEntries
                    ? busy
                      ? "Añadiendo..."
                      : responseTimeExpired
                        ? "Tiempo terminado"
                        : topTenActive ? "+ Añadir nombre" : "+ Añadir palabra"
                    : altoElLapizActive
                    ? answerSent
                      ? "Respuesta enviada"
                      : busy
                        ? "Enviando..."
                        : "Enviar respuesta"
                    : answerSent
                      ? "Respuesta enviada"
                      : busy
                        ? "Enviando..."
                        : whatNextActive || choiceRound
                          ? "Enviar opción"
                          : cinemaActive ? "Enviar las siete respuestas"
                          : milOjosActive
                            ? "Enviar las dos respuestas"
                          : "Enviar respuesta"}
                </button>
                {coordinatedPasito && canSendMobile && !answerSent && (
                  <button type="button" disabled={busy} onClick={(event) => void submitAnswer(event, true)}
                    className="mt-2 w-full rounded-xl border border-[#173F32]/20 px-4 py-2 text-sm font-bold disabled:opacity-40">
                    {responseTimeExpired ? "Tiempo terminado · Pasar esta pista" : "Pasar esta pista"}
                  </button>
                )}
                {coordinatedPasito && answerSent && (
                  <p role="status" className="mt-2 text-center text-xs font-bold text-[#37664B]">Respuesta registrada. Espera al resto.</p>
                )}
                {(altoElLapizActive || multipleEntries) && message && (
                  <p role="status" className="mt-2 text-center text-xs font-bold text-[#37664B]">
                    {message}
                  </p>
                )}
                {topTenActive && topTenEntries.length > 0 && (
                  <ul aria-label="Nombres enviados" className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                    {topTenEntries.map((entry) => <li key={entry} className="rounded-full bg-[#DCE9DF] px-3 py-1">{entry}</li>)}
                  </ul>
                )}
              </form>
            )}
            {topTenActive && participationMode !== "oral" && (activePhase === "test" || activePhase === "answers") && (
              <TopTenProgress
                key={`${sessionId}/${activeTestId}/${participationMode}/${joinedTeamId ?? ""}`}
                sessionId={sessionId}
                testId={activeTestId}
                mode={participationMode}
                ownerId={(participationMode === "team" ? joinedTeamId : auth.currentUser?.uid) || ""}
              />
            )}
            {activePhase === "test" && performanceTurn && (
              <PerformancePlayer teamId={joinedTeamId} key={performanceTurn.id} sessionId={sessionId} turn={performanceTurn} userId={auth.currentUser?.uid || ""} drawing={activeTest.mechanicId === "drawing"} taboo={activeTest.mechanicId === "taboo"} oral={participationMode === "oral"} />
            )}
            {activePhase === "test" && participationMode === "oral" && !performanceTurn && !advancedRound && (
              <p className="mt-5 rounded-xl bg-white/50 p-3 text-xs font-bold text-[#4C472B]">
                Esta prueba se responde de forma oral. Espera las indicaciones del presentador.
              </p>
            )}
            </>}
          </section>
        )}

        {((liveTestScreen && error) || (!liveTestScreen && (message || error))) && (
          <p role={error ? "alert" : "status"} className={`mt-4 rounded-xl p-3 text-xs font-bold ${message ? "bg-[#DCE9DF] text-[#37664B]" : "bg-[#FBE5DF] text-[#9B4E3D]"}`}>
            {liveTestScreen ? error : message || error}
          </p>
        )}
        {joined && showLeaderboard && teams.length > 0 && (
          <section aria-label="Clasificación" className="mt-5 rounded-2xl bg-white/90 p-5 text-left text-[#173F32]">
            <h2 className="text-lg font-black">Clasificación</h2>
            <ol className="mt-3 space-y-2">
              {teams.map((team, index) => (
                <li key={team.id} className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-bold ${team.id === joinedTeamId ? "bg-[#F7E5AB]" : "bg-[#F6EEDC]"}`}>
                  <span>{index + 1}. {team.name}{team.id === joinedTeamId && <span className="ml-2 text-xs">· Tu equipo</span>}</span>
                  <span className="shrink-0">{team.score} pts</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </section>
    </main>
  );
}
