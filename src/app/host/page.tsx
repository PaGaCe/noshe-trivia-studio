"use client";

import { LastStandingHost } from "@/components/LastStanding";
import type { StandingView } from "@/lib/last-standing";
import { TelephoneHistory, TelephoneHost } from "@/components/TelephoneRound";
import type { TelephoneProgress } from "@/lib/telephone";
import { liveDocument, surpriseCommand, useSurpriseProgress } from "@/lib/surprise-client";

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";
import { useImportMedia } from "@/lib/use-import-media";
import { auth, db } from "@/lib/firebase";
import { readHostTest } from "@/lib/read-host-test";
import { stagedObservation, mobilePilotDataForPhase, publicTestForPhase, type HostTest } from "@/lib/host-projection";
import { canActivateTest } from "@/lib/test-readiness";
import { readContestSubtitle, readOpeningScreen, type OpeningScreen } from "@/lib/contest-opening";
import { getContestTestProgress, readContestTestProgress, shouldShowIntermission } from "@/lib/contest-progress";
import { readResponseProgress, responseProgressScope } from "@/lib/response-progress";
import {
  isPerformanceRound, performancePromptError, roundDuration, roundParticipation, parseRoundDuration,
  cardsPerTeam, normalizeRoundAnswer, evaluatePasitoClue, pasitoClueKey, rankTopTen, readExactNumber, readPasitoRoster, readPasitoWinners, readPerformanceRound, readPrompts, readTopTen, readTopTenResults,
  roundContentError, type PasitoWinner, type PerformanceRound, type TopTenResult,
} from "@/lib/rounds";
import { LaUnionBoard } from "@/components/LaUnionBoard";
import { readLaUnionLabels } from "@/lib/domain";
import { AdvancedRoundHost } from "@/components/AdvancedRoundHost";
import { connectionBoard, formatConnectionAnswer, isAdvancedRound, startAuction, type AdvancedState } from "@/lib/advanced-rounds";
import { PerformanceControls } from "@/components/PerformanceControls";
import { usePublishTopTenProgress } from "@/components/TopTenProgress";
import {
  CINEMA_CLIP_DURATION_MS,
  CINEMA_LETTERS,
  cinemaAwardedPoints,
  isAltoElLapizTest,
  isAlPieDeLaLetraTest,
  isCinemaTest,
  isImageGuessTest,
  isGeoGuessrTest,
  isElPrecioJustoTest,
  isLaListaTest,
  isLaUnionTest,
  isMilOjosTest,
  isOrderingTest,
  isPasitoAPasitoTest,
  isUnoArribaUnoAbajoTest,
  isWhatNextTest,
  isMobilePilotOption,
  readPilotSettings,
  MOBILE_PILOT_TEST_ID,
  ORDERING_CLIP_DURATION_MS,
  orderingLetters,
  readCinemaCorrectLetters,
  readCinemaResponse,
  readPlayablePasitoClues,
  readMilOjosResponse,
  readLaUnionPairs,
  readPriceProducts,
  priceProductsTotal,
  closestPriceGuessTeamIds,
  normalizeAltoElLapizAnswer,
  readTimestampMillis,
  isNumericAnswerWithinOne,
  numericCloseAnswerPoints,
} from "@/lib/domain";
import type {
  CinemaLetter,
  ParticipationMode,
} from "@/lib/domain";

function OwnerPreview({src, mime, label, session}: {src:string; mime:string; label:string; session?:string}) {
  const [openedSource, setOpenedSource] = useState("");
  const isPrivate = src.startsWith("/api/import/media?ref=");
  const showPreview = !isPrivate || openedSource === src;
  const { data: url, failed, retry } = useImportMedia(src, session ?? null, showPreview ? "owner" : null);
  if (!isPrivate) return <OwnerPreviewPlayer url={src} mime={mime} label={label} />;
  return (
    <div className="space-y-2">
      <button type="button" className="rounded-lg border border-[#173F32]/20 px-3 py-1 text-xs font-bold"
        aria-expanded={showPreview} onClick={() => setOpenedSource(showPreview ? "" : src)}>
        {showPreview ? "Cerrar vista previa" : `Ver recurso · ${label}`}
      </button>
      {showPreview && (failed
        ? <p role="alert">No se pudo cargar la vista previa. <button onClick={retry}>Reintentar</button></p>
        : <OwnerPreviewPlayer url={url} mime={mime} label={label} />)}
    </div>
  );
}

function OwnerPreviewPlayer({url, mime, label}: {url:string; mime:string; label:string}) {
  if (!url) return <p>Cargando recurso…</p>;
  if (mime.startsWith("audio/")) return <audio controls className="w-full" src={url} />;
  if (mime.startsWith("video/")) return <video controls className="max-h-40 w-full rounded-lg" src={url} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={label} className="max-h-40 w-full rounded-lg object-contain" />;
}

function participationModeLabel(mode: string) {
  if (mode === "team") return "Por equipos";
  if (mode === "individual") return "Individual";
  if (mode === "oral") return "Oral / manual";
  return "";
}

function formatAnswerDuration(duration: number) {
  const seconds = Math.ceil(duration / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type SessionState = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "answers" | "solution";
type WhatNextStage = "preview" | "question" | "fullVideo";

type HostTeam = {
  id: string;
  name: string;
  score: number;
  captainUid: string;
  captainName: string;
};
type HostParticipant = { id: string; displayName: string; teamId: string | null; connected: boolean };
type HostAnswer = { id: string; testId: string; value: string; authUid: string; teamId: string | null; valid: boolean; reviewed: boolean; submittedAt: number; correctLetters: CinemaLetter[]; clueIndex: number; pasitoPass: boolean; pasitoClueId: string };

async function fetchTopTenResults(sessionRef: DocumentReference, testId: string, solution: string, individual: boolean, points: number) {
  const [roster, responses] = await Promise.all([
    getDocsFromServer(collection(sessionRef, individual ? "participants" : "teams")),
    getDocsFromServer(query(collection(sessionRef, "answers"), where("testId", "==", testId))),
  ]);
  const contestants = roster.docs.map((entry) => ({
    id: entry.id,
    name: individual ? entry.data().displayName || "Participante" : entry.data().name || "Equipo",
  }));
  return rankTopTen(readTopTen(solution), contestants, responses.docs.map((response) => {
    const data = response.data();
    const owner = individual ? data.authUid : data.teamId;
    return { teamId: typeof owner === "string" ? owner : null, value: typeof data.value === "string" ? data.value : "" };
  }), points);
}

function canChangeTopTenPhase(current: Phase | null, next: Phase, mayReveal: boolean) {
  return (current === "introduction" && next === "test") ||
    (current === "test" && next === "answers") ||
    (current === "answers" && next === "solution" && mayReveal);
}

function uniqueTeamAnswers(answers: HostAnswer[]) {
  const seenTeams = new Set<string>();
  return [...answers]
    .filter((answer) => answer.teamId)
    .sort((first, second) => first.submittedAt - second.submittedAt)
    .filter((answer) => {
      if (!answer.teamId || seenTeams.has(answer.teamId)) return false;
      seenTeams.add(answer.teamId);
      return true;
    });
}

export default function HostPage() {
  const [surprise,setSurprise] = useState(false);
  const [revision,setRevision] = useState(0);
  const [tvLink,setTvLink] = useState("");
  const [pasitoEnd,setPasitoEnd] = useState(false);
  const [paused,setPaused] = useState(false);
  const [mediaPaused,setMediaPaused] = useState(false);
  const [board,setBoard] = useState(true);
  const [userId, setUserId] = useState("");
  const [sessionCode, setSessionCode] = useState("");
  const [autoSessionCode, setAutoSessionCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [pilotSettings, setPilotSettings] = useState(() => readPilotSettings(null));
  const [contestId, setContestId] = useState("");
  const [showJoinQr, setShowJoinQr] = useState(false);
  const [openingScreen, setOpeningScreen] = useState<OpeningScreen>("lobby");
  const [pilotCompleted, setPilotCompleted] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<SessionState>("waiting");
  const [activeTestId, setActiveTestId] = useState("");
  const [activePhase, setActivePhase] = useState<Phase | null>(null);
  const [roundStartedAt, setRoundStartedAt] = useState(0);
  const [intermissionNextTestId, setIntermissionNextTestId] = useState<string | null>(null);
  const [activeAnswerDeadline, setActiveAnswerDeadline] = useState(0);
  const [answerRevealIndex, setAnswerRevealIndex] = useState(0);
  const [pasitoClueIndex, setPasitoClueIndex] = useState(0);
  const [pasitoRunId, setPasitoRunId] = useState("");
  const [pasitoRoster, setPasitoRoster] = useState<string[] | null>(null);
  const [pasitoWinners, setPasitoWinners] = useState<PasitoWinner[]>([]);
  const [pasitoReview, setPasitoReview] = useState(false);
  const [pasitoAwarded, setPasitoAwarded] = useState(false);
  const [lastStanding, setLastStanding] = useState<StandingView | null>(null);
  const [telephone, setTelephone] = useState<TelephoneProgress | null>(null);
  const [advanced, setAdvanced] = useState<AdvancedState>({});
  const [reviewFromTest, setReviewFromTest] = useState(false);
  const [sessionMode, setSessionMode] = useState<ParticipationMode>("team");
  const [performance, setPerformance] = useState<PerformanceRound | null>(null);
  const [topTenScored, setTopTenScored] = useState(false);
  const [topTenReview, setTopTenReview] = useState<TopTenResult[] | null>(null);
  const [observationQuestions, setObservationQuestions] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const [karaokeStage, setKaraokeStage] = useState(false);
  const [listScored, setListScored] = useState(false);
  const [whatNextStage, setWhatNextStage] = useState<WhatNextStage>("preview");
  const [orderingPlaybackIndex, setOrderingPlaybackIndex] = useState(0);
  const [orderingPlaybackStartedAt, setOrderingPlaybackStartedAt] = useState(0);
  const [cinemaPlaybackIndex, setCinemaPlaybackIndex] = useState(0);
  const [cinemaPlaybackStartedAt, setCinemaPlaybackStartedAt] = useState(0);
  const [tests, setTests] = useState<HostTest[]>([]);
  const [teams, setTeams] = useState<HostTeam[]>([]);
  const [participantSnapshot, setParticipantSnapshot] = useState<{ sessionId: string; members: HostParticipant[] }>();
  const participants = useMemo(() => participantSnapshot?.sessionId === sessionId ? participantSnapshot.members : [],
    [participantSnapshot, sessionId]);
  const [answers, setAnswers] = useState<HostAnswer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const autoAnswersStartedRef = useRef("");
  const autoLoadSessionRef = useRef("");
  const orderingPlaybackUpdateRef = useRef<number | null>(null);
  const cinemaPlaybackUpdateRef = useRef<number | null>(null);

  const control = useCallback(async (action:string,fields:Record<string,unknown> = {}) => {
    setBusy(true);
    setError("");
    try {
      const result = await surpriseCommand({action,sessionId,revision,...fields});
      if (result.ticket) setTvLink(location.origin+"/tv?session="+sessionCode+"#pair="+result.ticket);
      if (action === "revoke" || action === "finish") setTvLink("");
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo completar la acción.");
      return false;
    } finally { setBusy(false); }
  },[sessionId,sessionCode,revision]);

  useEffect(() => {
    if (!surprise || activePhase !== "test" || advanced.status !== "running") return;
    const timer = window.setInterval(() => {
      void surpriseCommand({action:"tickCompetition",sessionId,revision}).catch(() => undefined);
    },1000);
    return () => window.clearInterval(timer);
  },[surprise,activePhase,advanced.status,sessionId,revision]);

  const activeTest = tests.find((test) => test.id === activeTestId);
  const showingClips = activePhase === "test" && Boolean(activeTest &&
    (isOrderingTest(activeTest.mechanicTitle,activeTest.mechanicId) && orderingPlaybackIndex < orderingLetters.length ||
     isCinemaTest(activeTest.mechanicTitle) && cinemaPlaybackIndex < CINEMA_LETTERS.length));
  const performanceSetupError = !surprise && activeTest && isPerformanceRound(activeTest.mechanicId) && !performance
    ? performancePromptError(activeTest.content, teams.length, activeTest.mechanicId) : "";
  const activeMode = activeTestId === MOBILE_PILOT_TEST_ID ? pilotSettings.participationMode
    : activeTest ? roundParticipation(activeTest.mechanicId, activeTest.participationMode) || sessionMode : sessionMode;
  const activeTestProgress = getContestTestProgress(tests, activeTestId);
  const intermissionTest = intermissionNextTestId
    ? tests.find((test) => test.id === intermissionNextTestId) ?? tests.slice(Math.ceil(tests.length / 2)).find(canActivateTest)
    : undefined;
  const pasitoActive = Boolean(activeTest && isPasitoAPasitoTest(activeTest.mechanicTitle));
  const pasitoClues = pasitoActive && activeTest ? readPlayablePasitoClues(activeTest.content) : [];
  const pasitoPoints = Math.max(1, 4 - pasitoClueIndex);
  const topTenActive = activeTest?.mechanicId === "top_ten";
  const oralRound = activeMode === "oral";
  const coordinatedPasito = pasitoActive && !oralRound;
  const topTenReviewPending = !surprise && topTenActive && !oralRound && activePhase === "answers" &&
    (topTenReview === null || topTenReview.some(({ correctAnswers }) => !correctAnswers));
  const silhouetteActive = activeTest?.mechanicId === "silhouette";
  const individualRound = activeMode === "individual";
  const roundContestants = useMemo(() => individualRound
    ? participants.map(({ id, displayName }) => ({ id, name: displayName || "Participante" }))
    : teams, [individualRound, participants, teams]);
  const topTenResults = topTenActive && activeTest ? rankTopTen(readTopTen(activeTest.solution), roundContestants,
    answers.filter((answer) => answer.testId === activeTestId).map((answer) => ({ ...answer, teamId: activeMode === "individual" ? answer.authUid : answer.teamId })), activeTest.points) : [];
  const activeConnectionBoard = activeTest?.mechanicId === "connections" ? connectionBoard(activeTest.solution).map(({ word }) => word) : [];

  useEffect(() => {
    if (!sessionId) return;
    return onSnapshot(liveDocument(sessionId,surprise), (snapshot) => {
      const session = snapshot.data();
      if (!session) return;
      const phase = session.activePhase;
      const active = session.activeTestData;
      if (surprise) {
        setRevision(session.revision);
        setPasitoEnd(active?.pasitoEnd === true);
        setPaused(session.paused === true);
        setMediaPaused(session.mediaPaused === true);
        setBoard(session.settings.showScoresOnTv);
        setAnswerRevealIndex(session.answerRevealIndex || 0);
        setKaraokeStage(active?.karaokeStage === true);
        setListScored(active?.listScored === true);
        setPilotSettings(readPilotSettings({question:active?.name,answers:active?.pilotOptions,
          correctOption:active?.pilotCorrectOption,participationMode:session.pilotMode}));
        setTests(session.testIds.map((id:string,index:number) => readHostTest(id,
          id === session.activeTestId ? {...active,content:active.laUnionLabels ? JSON.stringify(active.laUnionLabels)
            : active.priceItems ? JSON.stringify(active.priceItems) : active.content} : {name:"Prueba "+(index+1)},index)));
        if (phase !== "answers" && phase !== "solution") setAnswers([]);
      }
      if (session.status === "waiting" || session.status === "live" || session.status === "finished") setSessionStatus(session.status);
      setOpeningScreen(readOpeningScreen(session.openingScreen, session.showWelcomeScreen));
      setShowJoinQr(session.showJoinQr === true);
      setActiveTestId(session.activeTestId || "");
      setRoundStartedAt(readTimestampMillis(session.roundStartedAt));
      setActivePhase(phase === "introduction" || phase === "test" || phase === "answers" || phase === "solution" ? phase : null);
      setPilotCompleted(session.pilotCompleted === true || Boolean(session.activeTestId && session.activeTestId !== MOBILE_PILOT_TEST_ID));
      setIntermissionNextTestId(typeof session.intermissionNextTestId === "string" ? session.intermissionNextTestId : null);
      setPerformance(readPerformanceRound(active?.performance));
      setLastStanding(active?.lastStanding ?? null);
      setTelephone(active?.telephone ?? null);
      setAdvanced(active?.advanced ?? {});
      setReviewFromTest(active?.reviewFromTest === true);
      setObservationQuestions(active?.observationQuestions === true);
      setVideoEnded(active?.observationEnded === true);
      const mode = session.settings?.participationMode;
      setSessionMode(mode === "individual" || mode === "oral" ? mode : "team");
      setActiveAnswerDeadline(readTimestampMillis(active?.answerDeadline));
      setTopTenScored(Array.isArray(active?.topTenResults));
      setTopTenReview(Array.isArray(active?.topTenReview) ? readTopTenResults(active.topTenReview) : null);
      setOrderingPlaybackIndex(Number(session.orderingPlaybackIndex) || 0);
      setOrderingPlaybackStartedAt(Number(session.orderingPlaybackStartedAt) || 0);
      setCinemaPlaybackIndex(Number(session.cinemaPlaybackIndex) || 0);
      setCinemaPlaybackStartedAt(Number(session.cinemaPlaybackStartedAt) || 0);
      if (surprise && !active?.whatNextStage) setWhatNextStage("preview");
      if (active?.whatNextStage === "preview" || active?.whatNextStage === "question" || active?.whatNextStage === "fullVideo") {
        setWhatNextStage(active.whatNextStage);
      }
      setPasitoClueIndex(Number(active?.pasitoClueIndex) || 0);
      setPasitoRunId(typeof active?.pasitoRunId === "string" ? active.pasitoRunId : "");
      setPasitoRoster(readPasitoRoster(active?.pasitoRoster));
      setPasitoWinners(readPasitoWinners(active?.pasitoWinners, active?.pasitoWinner));
      setPasitoReview(Array.isArray(active?.pasitoReplies));
      setPasitoAwarded(active?.pasitoAwarded === true);
    }, () => setError("No se pudo actualizar el estado de la prueba."));
  }, [sessionId,surprise]);
  const priceTotal = activeTest
    ? priceProductsTotal(readPriceProducts(activeTest.content))
    : null;
  const isPilotActive = activeTestId === MOBILE_PILOT_TEST_ID;
  const activePasitoClueId = pasitoClueKey(pasitoRunId, pasitoClueIndex);
  const progress = useSurpriseProgress(sessionId,activeTestId,(pasitoActive || silhouetteActive) ? activePasitoClueId : "",
    surprise && activePhase === "test");
  const activeAnswers = useMemo(
    () =>
      answers.filter(
        (answer) =>
          answer.testId === activeTestId &&
          (!pasitoActive || (answer.clueIndex === pasitoClueIndex &&
            (!pasitoRunId || answer.pasitoClueId === activePasitoClueId))),
      ),
    [answers, activeTestId, pasitoActive, pasitoClueIndex, pasitoRunId, activePasitoClueId],
  );

  useEffect(() => {
    if (!sessionId || !userId || !activeTestId || sessionStatus !== "live" || activePhase !== "test" || activeMode === "oral") return;
    const scope = responseProgressScope(activeTestId, roundStartedAt, pasitoClueIndex);
    const respondentIds = new Set<string>();
    for (const answer of activeAnswers) {
      if (!answer.submittedAt || answer.pasitoPass ||
          (silhouetteActive && answer.clueIndex !== pasitoClueIndex)) continue;
      const id = activeMode === "team" ? answer.teamId : answer.authUid;
      if (id) respondentIds.add(id);
    }
    if (!respondentIds.size) return;

    const sessionRef = doc(db, "sessions", sessionId);
    let active = true;
    let retry: number | undefined;
    async function publish() {
      try {
        await runTransaction(db, async (transaction) => {
          const current = (await transaction.get(sessionRef)).data();
          if (!active || current?.hostId !== userId || current.status !== "live" || current.activePhase !== "test" ||
              scope !== responseProgressScope(current.activeTestId, readTimestampMillis(current.roundStartedAt),
                Number(current.activeTestData?.pasitoClueIndex) || 0)) return;
          const mode = current.activeTestData?.participationMode || current.settings?.participationMode || "team";
          if (mode !== activeMode) return;
          const previous = readResponseProgress(current.responseProgress);
          const sameScope = previous.scope === scope;
          const teamIds = new Set(sameScope ? previous.teamIds : []);
          if (activeMode === "team") respondentIds.forEach((id) => teamIds.add(id));
          const previousCount = sameScope ? previous.participantCount : 0;
          const participantCount = activeMode === "individual" ? Math.max(previousCount, respondentIds.size) : 0;
          if (sameScope && teamIds.size === previous.teamIds.length && participantCount === previousCount) return;
          transaction.update(sessionRef, { responseProgress: { scope, teamIds: [...teamIds], participantCount } });
        });
      } catch {
        if (active) retry = window.setTimeout(publish, 3000);
      }
    }

    void publish();
    return () => {
      active = false;
      window.clearTimeout(retry);
    };
  }, [sessionId, userId, sessionStatus, activeTestId, activePhase, activeMode, roundStartedAt,
    pasitoClueIndex, silhouetteActive, activeAnswers]);

  usePublishTopTenProgress({
    sessionId,
    testId: activeTestId,
    mode: activeMode,
    solution: topTenActive && sessionStatus === "live" && (activePhase === "test" || activePhase === "answers")
      ? activeTest.solution : "",
    answers: activeAnswers,
  });
  const pasitoStatus = coordinatedPasito && pasitoRoster && activeTest
    ? evaluatePasitoClue(pasitoRoster, activeAnswers.map((answer) => ({
      ...answer, ownerId: (individualRound ? answer.authUid : answer.teamId) ?? "", pass: answer.pasitoPass,
    })), activeTest.solution) : null;
  const pasitoComplete = pasitoStatus?.complete === true;
  const pasitoClueEndsRound = surprise ? pasitoEnd : pasitoWinners.length > 0 || pasitoClueIndex + 1 >= pasitoClues.length;
  const shownAnswers = useMemo(() => coordinatedPasito
    ? answers.filter((answer) => answer.testId === activeTestId &&
      (!pasitoRunId || answer.pasitoClueId === pasitoClueKey(pasitoRunId, answer.clueIndex)))
      .sort((a, b) => b.clueIndex - a.clueIndex || a.submittedAt - b.submittedAt)
    : activeAnswers, [coordinatedPasito, answers, activeTestId, activeAnswers, pasitoRunId]);
  const priceWinnerTeamIds =
    priceTotal === null
      ? []
      : closestPriceGuessTeamIds(surprise ? activeAnswers.map(answer => ({...answer,teamId:answer.id})) : activeAnswers, priceTotal);
  const orderedTeamAnswers = useMemo(
    () => uniqueTeamAnswers(activeAnswers),
    [activeAnswers],
  );
  const mobilePilotResponses = useMemo(
    () => (pilotSettings.participationMode === "individual" ? activeAnswers : orderedTeamAnswers).flatMap((answer) => {
        const individual = pilotSettings.participationMode === "individual";
        const id = individual ? answer.authUid : answer.teamId;
        if (!id || !isMobilePilotOption(answer.value)) return [];
        return [{
          teamId: id,
          teamName: individual ? participants.find((player) => player.id === id)?.displayName || "Participante"
            : teams.find((team) => team.id === id)?.name || "Equipo",
          option: answer.value,
        }];
      }),
    [activeAnswers, orderedTeamAnswers, participants, pilotSettings.participationMode, teams],
  );
  const firstTest = tests[0];
  const reviewPointOptions =
    pasitoActive
      ? [0, pasitoPoints]
      : activeTest && isGeoGuessrTest(activeTest.mechanicTitle)
        ? [0, 2, 3]
        : activeTest && isUnoArribaUnoAbajoTest(activeTest.mechanicTitle)
          ? [0, activeTest.points]
          : activeTest && isElPrecioJustoTest(activeTest.mechanicTitle)
            ? [0, activeTest.points]
      :
    activeTest &&
    (isMilOjosTest(activeTest.mechanicTitle) || isAltoElLapizTest(activeTest.mechanicTitle))
      ? [0, 1, 2]
      : [...new Set([0, 1, 2, 5, activeTest?.points ?? 1])];
  const quickScoreOptions = [...new Set([1, 2, 5, 10, activeTest?.points ?? 1])].filter((points) => points > 0);

  useEffect(() => onAuthStateChanged(auth, (user) => setUserId(user?.uid || "")), []);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("session") || "";
    if (/^\d{6}$/.test(code)) {
      startTransition(() => {
        setSessionCode(code);
        setAutoSessionCode(code);
      });
    }
  }, []);

  useEffect(() => {
    if (!sessionId) return;

    const unsubscribeTeams = onSnapshot(
      collection(db, "sessions", sessionId, "teams"),
      (snapshot) =>
        setTeams(
          snapshot.docs.map((team) => ({
            id: team.id,
            name: team.data().name || "Equipo",
            score: team.data().score || 0,
            captainUid: team.data().captainUid || "",
            captainName: team.data().captainName || "",
          })),
        ),
      () => setError("No se pudieron cargar los equipos."),
    );
    const unsubscribeParticipants = onSnapshot(
      collection(db, "sessions", sessionId, "participants"),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache) return;
        setParticipantSnapshot({
          sessionId,
          members: snapshot.docs.map((participant) => ({
            id: participant.id,
            displayName: participant.data().displayName || "Participante",
            teamId: participant.data().teamId || null,
            connected: participant.data().connected !== false,
          })),
        });
      },
      () => setError("No se pudieron cargar los participantes."),
    );
    return () => {
      unsubscribeTeams();
      unsubscribeParticipants();
    };
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId || !userId || participantSnapshot?.sessionId !== sessionId || sessionStatus !== "waiting") return;
    const membersByTeam = new Map<string, string[]>();
    for (const { teamId, displayName } of participantSnapshot.members) {
      if (!teamId) continue;
      const members = membersByTeam.get(teamId) ?? [];
      members.push(displayName);
      membersByTeam.set(teamId, members);
    }
    let active = true;
    void setDoc(doc(db, "sessions", sessionId, "lobby", "roster"), {
      membersByTeam: Object.fromEntries(membersByTeam),
    }).catch(() => {
      if (active) setError("No se pudo actualizar la lista de participantes en la TV.");
    });
    return () => { active = false; };
  }, [sessionId, userId, sessionStatus, participantSnapshot]);

  useEffect(() => {
    if (!sessionId || (surprise && (!activeTestId || (activePhase !== "answers" && activePhase !== "solution")))) return;
    const source = collection(db,"sessions",sessionId,"answers");
    return onSnapshot(
      surprise ? query(source,where("testId","==",activeTestId)) : source,
      (snapshot) =>
        setAnswers(
          snapshot.docs.map((answer) => ({
            id: answer.id,
            value: answer.data().value || "",
            testId: answer.data().testId || "",
            authUid: answer.data().authUid || "",
            teamId: answer.data().teamId || null,
            valid: answer.data().valid === true,
            reviewed: answer.data().reviewed === true,
            submittedAt: answer.data().submittedAt?.toMillis?.() || 0,
            correctLetters: readCinemaCorrectLetters(answer.data().correctLetters),
            pasitoPass: answer.data().pasitoPass === true,
            pasitoClueId: typeof answer.data().pasitoClueId === "string" ? answer.data().pasitoClueId : "",
            clueIndex:
              typeof answer.data().clueIndex === "number"
                ? answer.data().clueIndex
                : -1,
          })),
        ),
      () => setError("No se pudieron cargar las respuestas."),
    );

  }, [sessionId,surprise,activeTestId,activePhase]);

  const loadSession = useCallback(async (
    codeOverride?: string,
    event?: React.FormEvent<HTMLFormElement>,
  ) => {
    event?.preventDefault();
    const code = codeOverride || sessionCode;
    if (!userId || code.length !== 6) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const sessionSnapshot = await getDocs(
        query(collection(db, "sessions"), where("hostId", "==", userId)),
      );
      const sessionDocument = sessionSnapshot.docs.find(
        (candidate) => candidate.data().accessCode === code,
      );

      if (!sessionDocument) {
        setError("No encontramos una sesión con ese código.");
        return;
      }

      // Si el usuario actual no es el creador de la sesión, indicarle que use /join /tv
      if (sessionDocument.data().hostId !== userId) {
        setError(
          "Solo el creador de la sesión puede acceder al modo presentador. " +
            "Únete desde /join o /tv como participante."
        );
        return;
      }

      const session = sessionDocument.data();
      if (session.surprise === true) {
        setSurprise(true);
        setSessionId(sessionDocument.id);
        setContestId(session.contestId);
        setSessionCode(code);
        setMessage("Sesión sorpresa. El contenido se descubre al empezar cada prueba.");
        return;
      }
      const [testSnapshot, contestSnapshot] = await Promise.all([
        getDocs(collection(db, "contests", session.contestId, "tests")),
        getDoc(doc(db, "contests", session.contestId)),
      ]);
      const contest = contestSnapshot.data();
      const openingText = {
        ...(!session.contestName && contest?.name ? { contestName: contest.name } : {}),
        ...(typeof session.contestSubtitle !== "string" ? { contestSubtitle: readContestSubtitle(contest?.subtitle, contest?.description) } : {}),
      };
      if (Object.keys(openingText).length > 0) {
        const sessionRef = sessionDocument.ref;
        await runTransaction(db, async (transaction) => {
          const current = (await transaction.get(sessionRef)).data();
          if (!current) return;
          const missing = {
            ...(!current.contestName && openingText.contestName ? { contestName: openingText.contestName } : {}),
            ...(typeof current.contestSubtitle !== "string" && openingText.contestSubtitle !== undefined ? { contestSubtitle: openingText.contestSubtitle } : {}),
          };
          if (Object.keys(missing).length > 0) transaction.update(sessionRef, missing);
        });
      }

      setSessionId(sessionDocument.id);
      setContestId(session.contestId);
      setPilotSettings(readPilotSettings(contestSnapshot.data()?.settings?.pilot));
      setSessionCode(code);
      setSessionStatus(session.status);
      setShowJoinQr(session.showJoinQr === true);
      setOpeningScreen(readOpeningScreen(session.openingScreen, session.showWelcomeScreen));
      setPilotCompleted(
        session.pilotCompleted === true ||
          Boolean(session.activeTestId && session.activeTestId !== MOBILE_PILOT_TEST_ID),
      );
      setActiveTestId(session.activeTestId || "");
      setIntermissionNextTestId(typeof session.intermissionNextTestId === "string" ? session.intermissionNextTestId : null);
      setPerformance(readPerformanceRound(session.activeTestData?.performance));
      setLastStanding(session.activeTestData?.lastStanding ?? null);
      setTelephone(session.activeTestData?.telephone ?? null);
      setAdvanced(session.activeTestData?.advanced ?? {});
      setPasitoRunId(typeof session.activeTestData?.pasitoRunId === "string" ? session.activeTestData.pasitoRunId : "");
      setPasitoRoster(readPasitoRoster(session.activeTestData?.pasitoRoster));
      setPasitoWinners(readPasitoWinners(session.activeTestData?.pasitoWinners, session.activeTestData?.pasitoWinner));
      setPasitoReview(Array.isArray(session.activeTestData?.pasitoReplies));
      setPasitoAwarded(session.activeTestData?.pasitoAwarded === true);
      setTopTenScored(Array.isArray(session.activeTestData?.topTenResults));
      setTopTenReview(Array.isArray(session.activeTestData?.topTenReview) ? readTopTenResults(session.activeTestData.topTenReview) : null);
      setActivePhase(session.activePhase || null);
      setActiveAnswerDeadline(
        readTimestampMillis(session.activeTestData?.answerDeadline),
      );
      setAnswerRevealIndex(Number(session.answerRevealIndex) || 0);
      setPasitoClueIndex(
        typeof session.activeTestData?.pasitoClueIndex === "number"
          ? session.activeTestData.pasitoClueIndex
          : 0,
      );
      setKaraokeStage(session.activeTestData?.karaokeStage === true);
      setWhatNextStage(
        session.activeTestData?.whatNextStage === "question" ||
          session.activeTestData?.whatNextStage === "fullVideo"
          ? session.activeTestData.whatNextStage
          : "preview",
      );
      setOrderingPlaybackIndex(Number(session.orderingPlaybackIndex) || 0);
      setOrderingPlaybackStartedAt(Number(session.orderingPlaybackStartedAt) || 0);
      setCinemaPlaybackIndex(Number(session.cinemaPlaybackIndex) || 0);
      setCinemaPlaybackStartedAt(Number(session.cinemaPlaybackStartedAt) || 0);
      orderingPlaybackUpdateRef.current = null;
      autoAnswersStartedRef.current = "";
      const orderedTests = testSnapshot.docs
          .map((testDocument, fallbackOrder) => {
            const data = testDocument.data();
            return readHostTest(testDocument.id, data, fallbackOrder);
          })
          .sort((first, second) => first.order - second.order || first.id.localeCompare(second.id));
      setTests(orderedTests);
      const progress = getContestTestProgress(orderedTests, session.activeTestId);
      const storedProgress = readContestTestProgress(session.testProgress);
      if (session.status === "live" && progress && (!storedProgress || progress.number !== storedProgress.number || progress.total !== storedProgress.total)) {
        const sessionRef = sessionDocument.ref;
        await runTransaction(db, async (transaction) => {
          const current = (await transaction.get(sessionRef)).data();
          if (current?.status === "live" && current.activeTestId === session.activeTestId && !current.intermissionNextTestId) {
            transaction.update(sessionRef, { testProgress: progress });
          }
        });
      }
      setMessage("Sesión cargada. Ya puedes controlar el concurso.");
    } catch (loadError) {
      console.error(loadError);
      setError("No se pudo cargar la sesión. Comprueba las reglas de Firestore.");
    } finally {
      setBusy(false);
    }
  }, [sessionCode, userId]);

  useEffect(() => {
    if (
      !autoSessionCode ||
      !userId ||
      sessionId ||
      autoLoadSessionRef.current === autoSessionCode
    ) {
      return;
    }

    autoLoadSessionRef.current = autoSessionCode;
    void loadSession(autoSessionCode);
  }, [autoSessionCode, loadSession, sessionId, userId]);

  const updateSession = useCallback(async (updates: {
    status?: SessionState;
    showJoinQr?: boolean;
    openingScreen?: OpeningScreen;
    contestTestCount?: number;
    pilotCompleted?: boolean;
    activeTestId?: string | null;
    roundStartedAt?: ReturnType<typeof serverTimestamp>;
    activePhase?: Phase | null;
    activeTestData?: Record<string, unknown>;
    testProgress?: null;
    intermissionNextTestId?: null;
    answerRevealIndex?: number;
    orderingPlaybackIndex?: number;
    orderingPlaybackStartedAt?: number;
    cinemaPlaybackIndex?: number;
    cinemaPlaybackStartedAt?: number;
  }, fromOpeningScreen?: OpeningScreen) => {
    if (!sessionId) return false;
    if (surprise) {
      if (updates.status === "finished") return control("finish");
      if (updates.openingScreen) return control("opening",{screen:updates.openingScreen});
      if (updates.showJoinQr !== undefined) return control("qr");
      return false;
    }

    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const payload = { ...updates, updatedAt: new Date().toISOString() };
      if (fromOpeningScreen) {
        const changed = await runTransaction(db, async (transaction) => {
          const current = (await transaction.get(sessionRef)).data();
          if (current?.status !== "waiting" || readOpeningScreen(current.openingScreen, current.showWelcomeScreen) !== fromOpeningScreen) return false;
          transaction.update(sessionRef, payload);
          return true;
        });
        if (!changed) {
          setError("Esta pantalla ya cambió desde otro control.");
          return false;
        }
      } else {
        await updateDoc(sessionRef, payload);
      }
      if (updates.status) setSessionStatus(updates.status);
      if (updates.showJoinQr !== undefined) setShowJoinQr(updates.showJoinQr);
      if (updates.openingScreen !== undefined) setOpeningScreen(updates.openingScreen);
      if (updates.pilotCompleted !== undefined) setPilotCompleted(updates.pilotCompleted);
      if (updates.activeTestId !== undefined) setActiveTestId(updates.activeTestId || "");
      if (updates.activePhase !== undefined) setActivePhase(updates.activePhase);
      if (updates.activeTestData !== undefined) {
        setActiveAnswerDeadline(
          readTimestampMillis(updates.activeTestData.answerDeadline),
        );
      }
      if (updates.answerRevealIndex !== undefined) setAnswerRevealIndex(updates.answerRevealIndex);
      if (updates.orderingPlaybackIndex !== undefined) setOrderingPlaybackIndex(updates.orderingPlaybackIndex);
      if (updates.orderingPlaybackStartedAt !== undefined) setOrderingPlaybackStartedAt(updates.orderingPlaybackStartedAt);
      if (updates.cinemaPlaybackIndex !== undefined) setCinemaPlaybackIndex(updates.cinemaPlaybackIndex);
      if (updates.cinemaPlaybackStartedAt !== undefined) setCinemaPlaybackStartedAt(updates.cinemaPlaybackStartedAt);
      if (updates.activeTestId !== undefined || updates.activePhase === "introduction") {
        autoAnswersStartedRef.current = "";
      }
      return true;
    } catch (updateError) {
      console.error(updateError);
      setError("No se pudo actualizar la sesión.");
      return false;
    } finally {
      setBusy(false);
    }
  }, [sessionId,surprise,control]);

  const changePhase = useCallback(async (phase: Phase) => {
    const kind = tests.find(test => test.id === activeTestId)?.mechanicId;
    if ((kind === "drawing_telephone" || kind === "last_standing") && (activePhase !== "introduction" || phase !== "test")) return;
    if (surprise) { await control(phase); return; }
    if (activeTestId === MOBILE_PILOT_TEST_ID) {
      if (phase === activePhase) return;
      await updateSession({
        status: "live",
        activePhase: phase,
        activeTestData: {
          ...mobilePilotDataForPhase(phase, mobilePilotResponses, pilotSettings, activeAnswerDeadline ? Timestamp.fromMillis(activeAnswerDeadline) : undefined),
          ...(phase === "test" ? { resumedReview: true } : {}),
        },
        ...(phase === "answers" ? { answerRevealIndex: pilotSettings.participationMode === "team" ? 0 : mobilePilotResponses.length } : {}),
      });
      return;
    }

    const test = tests.find((item) => item.id === activeTestId);
    if (!test) return;
    const performanceTest = isPerformanceRound(test.mechanicId);
    if (stagedObservation(test) && !observationQuestions && (phase === "answers" || phase === "solution")) return;
    const advancedTest = isAdvancedRound(test.mechanicId);
    const resume = phase === "test" && activePhase === "answers" && reviewFromTest;
    if (advancedTest) {
      if (activePhase === phase || phase === "introduction" || (phase === "test" && activePhase !== "introduction" && activePhase !== "answers")) return;
      if (phase === "solution" && ((activePhase !== "test" && activePhase !== "answers") ||
        ((test.mechanicId === "hot_potato" || test.mechanicId === "auction") && advanced.status !== "done"))) return;
    }
    if (performanceTest && performance && (phase === "introduction" || (phase === "test" && !resume))) return;
    if (performanceTest && phase === "solution" && (!performance || performance.completed < performance.teamIds.length)) {
      setError("Completa el turno de todos los equipos antes de mostrar la solución.");
      return;
    }
    if (phase === "test" && performanceTest && !performance) {
      const setupError = performancePromptError(test.content, teams.length, test.mechanicId);
      if (setupError) {
        setError(setupError);
        return;
      }
    }
    if (activePhase === phase && (performanceTest || test.mechanicId === "top_ten" || test.mechanicId === "silhouette" || test.mechanicId === "number")) return;
    if (phase === "test" && !resume && isOrderingTest(test.mechanicTitle, test.mechanicId)) {
      orderingPlaybackUpdateRef.current = null;
    }
    if (phase === "test" && !resume && isCinemaTest(test.mechanicTitle)) {
      cinemaPlaybackUpdateRef.current = null;
    }
    const duration = roundDuration(test.mechanicId, test.duration);
    const timedAnswers = test.mechanicId !== "last_standing" && !stagedObservation(test) && !performanceTest && test.mechanicId !== "hot_potato" && test.mechanicId !== "auction" &&
      !isOrderingTest(test.mechanicTitle, test.mechanicId) && !isWhatNextTest(test.mechanicTitle) && !isCinemaTest(test.mechanicTitle);
    const deadline = resume || phase === "answers" ? activeAnswerDeadline
      : phase === "test" && timedAnswers && duration > 0 ? Date.now() + duration : 0;
    // Keep the normal server-side deadline closed until the cinema playback finishes.
    const cinemaStillPlaying = phase === "test" && isCinemaTest(test.mechanicTitle) &&
      (!resume || cinemaPlaybackIndex < CINEMA_LETTERS.length);
    const answerDeadline = cinemaStillPlaying ? Timestamp.fromMillis(0)
      : deadline ? Timestamp.fromMillis(deadline) : undefined;
    const reviewFields = phase === "answers" ? {
      reviewFromTest: activePhase === "test",
      ...(answerDeadline ? { answerDeadline } : {}),
      ...(isWhatNextTest(test.mechanicTitle) ? { whatNextStage } : {}),
    } : {};
    if (isPasitoAPasitoTest(test.mechanicTitle) && !oralRound) {
      if (!sessionId || phase !== "test" ||
          !(activePhase === "introduction" || (activePhase === "answers" && pasitoRoster === null))) return;
      const roster = roundContestants.map(({ id }) => id);
      const runId = activePhase === "introduction" ? crypto.randomUUID() : "";
      if (!roster.length) {
        setError(individualRound ? "Se necesita al menos un participante." : "Se necesita al menos un equipo.");
        return;
      }
      setBusy(true);
      setError("");
      try {
        const sessionRef = doc(db, "sessions", sessionId);
        await runTransaction(db, async (transaction) => {
          const session = (await transaction.get(sessionRef)).data();
          if (session?.status !== "live" || session.activeTestId !== test.id || session.activePhase !== activePhase) return;
          const clueIndex = activePhase === "introduction" ? 0 : Number(session.activeTestData?.pasitoClueIndex) || 0;
          transaction.update(sessionRef, {
            activePhase: "test",
            updatedAt: new Date().toISOString(),
            activeTestData: {
              ...publicTestForPhase(test, "test", "preview", false, clueIndex, answerDeadline),
              pasitoRoster: roster,
              ...(runId ? { pasitoRunId: runId, pasitoClueId: pasitoClueKey(runId, clueIndex) } : {}),
            },
          });
        });
      } catch {
        setError("No se pudo abrir la pista de Pasito a pasito.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (test.mechanicId === "top_ten") {
      if (!sessionId || !canChangeTopTenPhase(activePhase, phase, oralRound || topTenScored)) return;
      setBusy(true);
      setError("");
      try {
        const sessionRef = doc(db, "sessions", sessionId);
        await runTransaction(db, async (transaction) => {
          const session = (await transaction.get(sessionRef)).data();
          if (session?.status !== "live" || session.activeTestId !== test.id || session.activePhase !== activePhase) return;
          const previous = session.activeTestData ?? {};
          if (!canChangeTopTenPhase(activePhase, phase, oralRound || Array.isArray(previous.topTenResults))) return;
          transaction.update(sessionRef, {
            activePhase: phase,
            updatedAt: new Date().toISOString(),
            ...(phase === "answers" ? { answerRevealIndex: 0 } : {}),
            activeTestData: {
              ...publicTestForPhase(test, phase, "preview", false, 0, answerDeadline),
              ...reviewFields,
              ...(phase === "solution" && Array.isArray(previous.topTenReview) ? { topTenReview: previous.topTenReview } : {}),
              ...(phase === "solution" && Array.isArray(previous.topTenResults) ? { topTenResults: previous.topTenResults } : {}),
            },
          });
        });
      } catch {
        setError("No se pudo actualizar la fase del Top 10.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const storedPerformance = performance && {
      ...performance,
      turn: performance.turn && { ...performance.turn, endsAt: performance.turn.endsAt ? Timestamp.fromMillis(performance.turn.endsAt) : null },
    };
    if (advancedTest) {
      if (!sessionId) return;
      if (test.mechanicId === "hot_potato" && phase === "test" && teams.length < 2) {
        setError("Se necesitan al menos dos equipos para jugar a la patata caliente.");
        return;
      }
      let initialState: AdvancedState = { status: "ready" };
      if (test.mechanicId === "auction" && phase === "test" && !resume) {
        const roster = roundContestants.map(({ id, name }) => ({ id, name }));
        if (!roster.length) {
          setError(individualRound ? "Se necesita al menos un participante." : "Se necesita al menos un equipo.");
          return;
        }
        initialState = startAuction(roster, Math.floor(Math.random() * roster.length), crypto.randomUUID());
      }
      setBusy(true);
      setError("");
      try {
        const sessionRef = doc(db, "sessions", sessionId);
        await runTransaction(db, async (transaction) => {
          const current = (await transaction.get(sessionRef)).data();
          if (current?.activeTestId !== test.id || current.activePhase !== activePhase || current.status === "finished") return;
          const state: AdvancedState = current.activeTestData?.advanced ?? {};
          if (phase === "solution" && (test.mechanicId === "auction" || test.mechanicId === "hot_potato") && state.status !== "done") return;
          transaction.update(sessionRef, {
            status: "live", activePhase: phase, updatedAt: new Date().toISOString(),
            ...(phase === "answers" ? { answerRevealIndex: 0 } : {}),
            activeTestData: {
              ...publicTestForPhase(test, phase, "preview", false, 0, answerDeadline),
              ...reviewFields,
              ...(resume ? { resumedReview: true } : {}),
              advanced: phase === "test" && !resume ? initialState : state,
            },
          });
        });
      } catch {
        setError("No se pudo actualizar la fase de la prueba.");
      } finally { setBusy(false); }
      return;
    }
    const updated = await updateSession({
      status: "live",
      activePhase: phase,
      activeTestData: { ...publicTestForPhase(
        test,
        phase,
        resume || phase === "answers" ? whatNextStage : "preview",
        false,
        pasitoClueIndex,
        answerDeadline,
        (resume || phase === "answers") && observationQuestions,
      ),
        ...(stagedObservation(test) && phase === "test" && !(resume && observationQuestions)
          ? { observationRun: doc(collection(db, "sessions")).id } : {}),
        ...reviewFields,
        ...(resume ? { resumedReview: true } : {}),
        ...(performanceTest && phase === "test" ? {
          performance: resume && storedPerformance ? storedPerformance : { teamIds: [...teams].sort((a, b) => a.name.localeCompare(b.name, "es") || a.id.localeCompare(b.id)).map((team) => team.id), completed: 0, turn: null },
        } : {}),
        ...(performanceTest && phase === "answers" && storedPerformance ? { performance: storedPerformance } : {}),
        ...(performanceTest && phase === "solution" && performance ? {
          performance: { ...performance, turn: null },
          solution: readPrompts(test.content).slice(0, performance.teamIds.length * cardsPerTeam(test.mechanicId, readPrompts(test.content).length, performance.teamIds.length)).map((prompt) => test.mechanicId === "taboo" ? prompt.split("|")[0].trim() : prompt).join("\n"),
        } : {}),
      },
      ...(phase === "test" && !resume && isOrderingTest(test.mechanicTitle, test.mechanicId)
        ? {
          orderingPlaybackIndex: 0,
          orderingPlaybackStartedAt: Date.now(),
        }
        : {}),
      ...(phase === "test" && !resume && isCinemaTest(test.mechanicTitle)
        ? {
            cinemaPlaybackIndex: 0,
            cinemaPlaybackStartedAt: Date.now(),
          }
        : {}),
      ...(phase === "answers" ? { answerRevealIndex: 0 } : {}),
    });
    if (updated) setKaraokeStage(false);
  }, [surprise,control,activeTestId, activePhase, activeAnswerDeadline, cinemaPlaybackIndex, mobilePilotResponses, pasitoClueIndex, tests, updateSession, pilotSettings, performance, teams, roundContestants, individualRound, oralRound, topTenScored, pasitoRoster, advanced.status, sessionId, reviewFromTest, whatNextStage, observationQuestions]);

  const closePasitoClue = useCallback(async (allowIncomplete: boolean) => {
    if (surprise) { await control("answers"); return; }
    if (!sessionId || !coordinatedPasito || activePhase !== "test") return;
    const test = tests.find(({ id }) => id === activeTestId);
    if (!test) return;
    const sessionRef = doc(db, "sessions", sessionId);
    const names = new Map(roundContestants.map(({ id, name }) => [id, name]));
    const nameFor = (id: string) => names.get(id) || (individualRound ? "Participante" : "Equipo");
    await runTransaction(db, async (transaction) => {
      const session = (await transaction.get(sessionRef)).data();
      const active = session?.activeTestData;
      if (session?.status !== "live" || session.activePhase !== "test" || session.activeTestId !== test.id ||
          active?.isPasitoAPasito !== true || (Number(active.pasitoClueIndex) || 0) !== pasitoClueIndex ||
          (active.pasitoRunId ?? "") !== pasitoRunId) return;
      const previousRoster = readPasitoRoster(active.pasitoRoster);
      const roster = previousRoster ?? [...names.keys()];
      if (!roster.length) return;
      const clueId = typeof active.pasitoClueId === "string" ? active.pasitoClueId : String(pasitoClueIndex);
      const documents = await Promise.all(roster.map((ownerId) =>
        transaction.get(doc(sessionRef, "answers", `${test.id}_p${clueId}_${ownerId}`))));
      const replies = documents.flatMap((snapshot, index) => {
        const data = snapshot.data();
        return data && typeof data.value === "string" ? [{
          id: snapshot.id, ownerId: roster[index], value: data.value,
          teamId: typeof data.teamId === "string" ? data.teamId : null,
          submittedAt: readTimestampMillis(data.submittedAt), pass: data.pasitoPass === true,
        }] : [];
      });
      const result = evaluatePasitoClue(roster, replies, test.solution);
      if (!allowIncomplete && !result.complete) {
        if (!previousRoster) transaction.update(sessionRef, { "activeTestData.pasitoRoster": roster });
        return;
      }

      const replyByOwner = new Map(replies.map((reply) => [reply.ownerId, reply]));
      const winners = result.winners.map(({ id, ownerId }) => ({
        answerId: id, name: nameFor(ownerId), teamId: individualRound ? replyByOwner.get(ownerId)?.teamId ?? null : ownerId,
        points: pasitoPoints,
      }));
      transaction.update(sessionRef, {
        activePhase: "answers",
        updatedAt: new Date().toISOString(),
        activeTestData: {
          ...publicTestForPhase(test, "answers", "preview", false, pasitoClueIndex),
          pasitoRoster: roster,
          pasitoRunId,
          pasitoClueId: clueId,
          pasitoWinners: winners,
          pasitoReplies: roster.map((ownerId) => ({
            ownerId, name: nameFor(ownerId),
            value: replyByOwner.get(ownerId)?.value ?? null,
            pass: replyByOwner.get(ownerId)?.pass ?? false,
          })),
        },
      });
    });
  }, [surprise,control,sessionId, tests, activeTestId, coordinatedPasito, activePhase, pasitoClueIndex, pasitoRunId, pasitoPoints, roundContestants, individualRound]);

  useEffect(() => {
    if (!sessionId || sessionStatus !== "live" || activePhase !== "test" || !coordinatedPasito ||
        (!pasitoRoster && !roundContestants.length)) return;
    let active = true;
    let timer: number | undefined;
    function checkClue() {
      const remaining = activeAnswerDeadline ? activeAnswerDeadline - Date.now() : Infinity;
      if (pasitoComplete || !pasitoRoster || remaining <= 0) {
        void closePasitoClue(remaining <= 0).catch(() => {
          if (!active) return;
          setError("No se pudo mostrar la ronda de respuestas. Se volverá a intentar.");
          timer = window.setTimeout(checkClue, 3000);
        });
      } else if (activeAnswerDeadline) {
        timer = window.setTimeout(checkClue, Math.min(remaining, 2_147_483_647));
      }
    }

    checkClue();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [sessionId, sessionStatus, activePhase, coordinatedPasito, pasitoRoster, roundContestants.length,
    pasitoComplete, activeAnswerDeadline, closePasitoClue]);

  async function closePasitoManually() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await closePasitoClue(true);
    } catch {
      setError("No se pudo mostrar la ronda de respuestas.");
    } finally {
      setBusy(false);
    }
  }

  async function showNextPasitoClue() {
    if (surprise) { await control(pasitoEnd ? "solution" : "nextClue"); return; }
    if (!sessionId || !activeTest || !pasitoActive || busy ||
        (coordinatedPasito ? activePhase !== "answers" || !pasitoReview : activePhase !== "test")) return;
    const nextClueIndex = pasitoClueIndex + 1;
    if (!coordinatedPasito && nextClueIndex >= pasitoClues.length) {
      await changePhase("solution");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        const active = session?.activeTestData;
        if (session?.status !== "live" || session.activePhase !== activePhase || session.activeTestId !== activeTest.id ||
            active?.pasitoClueIndex !== pasitoClueIndex || (active.pasitoRunId ?? "") !== pasitoRunId ||
            (coordinatedPasito && !Array.isArray(active.pasitoReplies))) return;
        const winners = readPasitoWinners(active.pasitoWinners, active.pasitoWinner);
        const finished = coordinatedPasito && (winners.length > 0 || nextClueIndex >= pasitoClues.length);
        const phase = finished ? "solution" : "test";
        const clueIndex = finished ? pasitoClueIndex : nextClueIndex;
        const duration = roundDuration(activeTest.mechanicId, activeTest.duration);
        const deadline = coordinatedPasito
          ? !finished && duration ? Timestamp.fromMillis(Date.now() + duration) : undefined
          : active.answerDeadline;
        transaction.update(sessionRef, {
          activePhase: phase,
          activeTestData: {
            ...publicTestForPhase(activeTest, phase, "preview", false, clueIndex, deadline),
            ...(coordinatedPasito ? {
              pasitoRoster: active.pasitoRoster,
              pasitoRunId,
              pasitoClueId: pasitoClueKey(pasitoRunId, clueIndex),
            } : {}),
            ...(finished ? { pasitoWinners: winners } : {}),
          },
          updatedAt: new Date().toISOString(),
        });
      });
    } catch (clueError) {
      console.error(clueError);
      setError("No se pudo mostrar la siguiente pista.");
    } finally {
      setBusy(false);
    }
  }

  async function showNextSilhouetteClue() {
    if (surprise) { await control(activePhase === "test" ? "answers" : "nextClue"); return; }
    if (!activeTest || !silhouetteActive || activePhase !== "test") return;
    if (pasitoClueIndex > 0) {
      await changePhase("solution");
      return;
    }
    await updateSession({
      activeTestData: publicTestForPhase(activeTest, "test", "preview", false, 1,
        activeAnswerDeadline ? Timestamp.fromMillis(activeAnswerDeadline) : undefined),
    });
  }

  const topTenSolution = topTenActive ? String(activeTest.solution) : "";
  const topTenPoints = Number(topTenActive ? activeTest.points : 2);
  const prepareTopTenReview = useCallback(async () => {
    if (!sessionId || !topTenReviewPending) return;
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const results = await fetchTopTenResults(sessionRef, activeTestId, topTenSolution, individualRound, topTenPoints);
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        if (session?.status !== "live" || session.activeTestId !== activeTestId || session.activePhase !== "answers" ||
            readTimestampMillis(session.roundStartedAt) !== roundStartedAt) return;
        const stored = session.activeTestData?.topTenReview;
        const existing = Array.isArray(stored) ? readTopTenResults(stored) : null;
        if (existing && existing.every(({ correctAnswers }) => correctAnswers)) return;
        const namesByTeam = new Map(results.map(({ teamId, correctAnswers }) => [teamId, correctAnswers]));
        transaction.update(sessionRef, {
          "activeTestData.topTenReview": existing
            ? existing.map((result) => ({ ...result, correctAnswers: result.correctAnswers ?? namesByTeam.get(result.teamId) ?? [] }))
            : results,
        });
      });
    } catch {
      setError("No se pudieron cargar los resultados del Top 10.");
    }
  }, [sessionId, topTenReviewPending, activeTestId, topTenSolution, individualRound, roundStartedAt, topTenPoints]);

  useEffect(() => {
    if (!topTenReviewPending) return;
    const timer = window.setTimeout(() => void prepareTopTenReview(), 0);
    return () => window.clearTimeout(timer);
  }, [topTenReviewPending, prepareTopTenReview]);

  async function applyTopTen() {
    if (surprise) { await control("topTenAward"); return; }
    const legacy = activePhase === "solution" && topTenReview === null;
    if (!sessionId || !topTenActive || oralRound || busy || (!legacy && (activePhase !== "answers" || !topTenReview))) return;
    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const awardRef = doc(sessionRef, "scores", `top-ten-${activeTestId}`);
      const legacyResults = legacy ? await fetchTopTenResults(sessionRef, activeTestId, topTenSolution, individualRound, activeTest?.points ?? 2) : null;
      await runTransaction(db, async (transaction) => {
        const [snapshot, award] = await Promise.all([transaction.get(sessionRef), transaction.get(awardRef)]);
        const session = snapshot.data();
        if (session?.status !== "live" || session.activeTestId !== activeTestId || session.activePhase !== activePhase) return;
        if (award.exists()) {
          transaction.update(sessionRef, { "activeTestData.topTenResults": award.data().results });
          return;
        }
        const stored = session.activeTestData?.topTenReview;
        const results = Array.isArray(stored) ? readTopTenResults(stored) : legacyResults;
        if (!results) throw new Error("Vuelve a cargar los resultados antes de puntuar.");
        const winners = results.filter(({ points }) => points > 0);
        const recipients = await Promise.all(winners.map(async (result) => ({
          points: result.points,
          teamId: individualRound
            ? (await transaction.get(doc(sessionRef, "participants", result.teamId))).data()?.teamId
            : result.teamId,
        })));
        for (const { points, teamId } of recipients) {
          if (teamId) transaction.update(doc(sessionRef, "teams", teamId), { score: increment(points) });
        }
        transaction.set(awardRef, { testId: activeTestId, results, assignedBy: userId, createdAt: serverTimestamp() });
        transaction.update(sessionRef, { "activeTestData.topTenResults": results });
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo puntuar el Top 10.");
    } finally {
      setBusy(false);
    }
  }

  async function awardSilhouette(answer: HostAnswer, points: number) {
    if (!sessionId || !answer.teamId || busy) return;
    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const award = doc(sessionRef, "scores", `silhouette-${answer.testId}-${answer.teamId}`);
      const response = doc(sessionRef, "answers", answer.id);
      const team = doc(sessionRef, "teams", answer.teamId);
      await runTransaction(db, async (transaction) => {
        const [previous, submitted] = await Promise.all([transaction.get(award), transaction.get(response)]);
        if (previous.exists()) throw new Error("Este equipo ya ha puntuado en esta prueba.");
        if (!submitted.exists() || submitted.data().reviewed) throw new Error("Esta respuesta ya está revisada.");
        transaction.set(award, { testId: answer.testId, teamId: answer.teamId, points, assignedBy: userId, createdAt: serverTimestamp() });
        transaction.update(response, { reviewed: true, awardedPoints: points });
        transaction.update(team, { score: increment(points) });
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudieron asignar los puntos.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmPasitoWinners() {
    if (surprise) { await control("winners"); return; }
    if (!sessionId || !pasitoWinners.length || activePhase !== "solution" || busy || pasitoAwarded) return;
    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const awardId = `pasito-${activeTestId}${pasitoRunId ? `-${pasitoRunId}` : ""}`;
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        const active = session?.activeTestData;
        if (session?.status !== "live" || session.activePhase !== "solution" || session.activeTestId !== activeTestId ||
            !active || (active.pasitoRunId ?? "") !== pasitoRunId || active.pasitoAwarded) return;
        const winners = readPasitoWinners(active.pasitoWinners, active.pasitoWinner);
        if (!winners.length) return;
        const awards = await Promise.all(winners.map((_, index) =>
          transaction.get(doc(sessionRef, "scores", winners.length === 1 ? awardId : `${awardId}-${index + 1}`))));
        const teamPoints = new Map<string, number>();
        winners.forEach((winner, index) => {
          if (awards[index].exists()) return;
          if (winner.teamId) teamPoints.set(winner.teamId, (teamPoints.get(winner.teamId) ?? 0) + winner.points);
          transaction.update(doc(sessionRef, "answers", winner.answerId), { reviewed: true, awardedPoints: winner.points });
          transaction.set(awards[index].ref, { ...winner, testId: activeTestId, assignedBy: userId, createdAt: serverTimestamp() });
        });
        teamPoints.forEach((points, teamId) => {
          transaction.update(doc(sessionRef, "teams", teamId), { score: increment(points) });
        });
        transaction.update(sessionRef, { "activeTestData.pasitoAwarded": true });
      });
    } catch {
      setError("No se pudieron confirmar los puntos de Pasito a pasito.");
    } finally {
      setBusy(false);
    }
  }

  async function awardPasitoAnswer(answer: HostAnswer) {
    if (!sessionId || !activeTest || !answer.teamId || busy) return;
    setBusy(true);
    setError("");
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "sessions", sessionId, "answers", answer.id), {
        reviewed: true,
        awardedPoints: pasitoPoints,
      });
      batch.update(doc(db, "sessions", sessionId, "teams", answer.teamId), {
        score: increment(pasitoPoints),
      });
      batch.update(doc(db, "sessions", sessionId), {
        status: "live",
        activePhase: "solution",
        activeTestData: publicTestForPhase(
          activeTest,
          "solution",
          "preview",
          false,
          pasitoClueIndex,
        ),
        updatedAt: new Date().toISOString(),
      });
      await batch.commit();
      setActivePhase("solution");
    } catch (reviewError) {
      console.error(reviewError);
      setError("No se pudo cerrar la prueba ni asignar los puntos.");
    } finally {
      setBusy(false);
    }
  }

  async function showObservationQuestions(test: HostTest) {
    if (!sessionId || !stagedObservation(test) || !videoEnded || busy) return;
    if (surprise) { await control("openQuestions"); return; }
    setBusy(true);
    try {
      const session = doc(db, "sessions", sessionId);
      await runTransaction(db, async tx => {
        const current = (await tx.get(session)).data();
        if (current?.status !== "live" || current.activeTestId !== test.id || current.activePhase !== "test" ||
          current.activeTestData?.observationQuestions !== false || current.activeTestData.observationEnded !== true) return;
        const duration = roundDuration(test.mechanicId, test.duration);
        const deadline = duration ? Timestamp.fromMillis(Date.now() + duration) : undefined;
        tx.update(session, {
          activeTestData: publicTestForPhase(test, "test", "preview", false, 0, deadline, true),
          updatedAt: serverTimestamp(),
        });
      });
    } catch { setError("No se pudieron abrir las preguntas del vídeo."); }
    finally { setBusy(false); }
  }

  async function changeWhatNextStage(stage: WhatNextStage) {
    if (surprise) { await control(stage === "question" ? "openQuestions" : "playResolution"); return; }
    const test = tests.find((item) => item.id === activeTestId);
    if (!test || !isWhatNextTest(test.mechanicTitle) || activePhase !== "test") return;
    const duration = roundDuration(test.mechanicId, test.duration);
    const deadline = stage === "question" ? Date.now() + duration : activeAnswerDeadline;
    await updateSession({
      status: "live",
      activePhase: "test",
      activeTestData: publicTestForPhase(
        test,
        "test",
        stage,
        false,
        0,
        duration && deadline
          ? Timestamp.fromMillis(deadline)
          : undefined,
      ),
    });
  }

  async function startKaraoke() {
    if (surprise) { await control("playResolution"); return; }
    const test = tests.find((item) => item.id === activeTestId);
    if (
      !test ||
      !isAlPieDeLaLetraTest(test.mechanicTitle) ||
      activePhase !== "solution"
    ) {
      return;
    }
    const updated = await updateSession({
      status: "live",
      activePhase: "solution",
      activeTestData: publicTestForPhase(test, "solution", "preview", true),
    });
    if (updated) setKaraokeStage(true);
  }

  async function activateTest(test: HostTest, options: { completingPilot?: boolean; resumeIntermission?: boolean } = {}) {
    if (!sessionId || busy || (!pilotCompleted && !options.completingPilot)) return;
    if (surprise) { await control("activate",{testId:test.id}); return; }
    if (!canActivateTest(test)) {
      setError(roundContentError(test) || "Completa el contenido de la prueba antes de activarla.");
      return;
    }
    if (activeTestId === test.id && ((isPerformanceRound(test.mechanicId) && performance) ||
        ((isAdvancedRound(test.mechanicId) || coordinatedPasito) && activePhase !== "introduction"))) return;
    const mode = roundParticipation(test.mechanicId, test.participationMode) || sessionMode;
    const needsTeams = mode === "team" || isPerformanceRound(test.mechanicId) ||
      test.mechanicId === "hot_potato" || (test.mechanicId === "auction" && mode === "oral");
    if (needsTeams && teams.length === 0) {
      setError("Esta prueba necesita al menos un equipo.");
      return;
    }
    if (mode === "team" && teams.some((team) => !team.captainUid)) {
      setError("Cada equipo debe tener un anfitrión asignado antes de empezar.");
      return;
    }
    const nextProgress = getContestTestProgress(tests, test.id);
    if (!nextProgress) return;

    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const changed = await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(sessionRef)).data();
        if (!current || current.status === "finished") return false;
        if (options.resumeIntermission) {
          if (!intermissionNextTestId || current.intermissionNextTestId !== intermissionNextTestId) return false;
        } else if (current.intermissionNextTestId) {
          return false;
        }
        if (options.completingPilot && (current.activeTestId !== MOBILE_PILOT_TEST_ID || current.activePhase !== "solution")) return false;

        const currentProgress = getContestTestProgress(tests, current.activeTestId);
        const intermission = !options.resumeIntermission && shouldShowIntermission(currentProgress, nextProgress, current.intermissionShown === true);
        transaction.update(sessionRef, {
          status: "live",
          pilotCompleted: true,
          activeTestId: intermission ? null : test.id,
          activePhase: intermission ? null : "introduction",
          roundStartedAt: serverTimestamp(),
          activeTestData: intermission ? {} : publicTestForPhase(test, "introduction", "preview", false, 0),
          testProgress: intermission ? null : nextProgress,
          intermissionNextTestId: intermission ? test.id : null,
          intermissionShown: intermission || current.intermissionShown === true,
          answerRevealIndex: 0,
          orderingPlaybackIndex: 0,
          orderingPlaybackStartedAt: 0,
          cinemaPlaybackIndex: 0,
          cinemaPlaybackStartedAt: 0,
          updatedAt: new Date().toISOString(),
        });
        return true;
      });

      if (changed) {
        orderingPlaybackUpdateRef.current = null;
        cinemaPlaybackUpdateRef.current = null;
        autoAnswersStartedRef.current = "";
        setPasitoClueIndex(0);
        setKaraokeStage(false);
        setActiveAnswerDeadline(0);
        setAnswerRevealIndex(0);
        setOrderingPlaybackIndex(0);
        setOrderingPlaybackStartedAt(0);
        setCinemaPlaybackIndex(0);
        setCinemaPlaybackStartedAt(0);
      }
    } catch (activationError) {
      console.error(activationError);
      setError("No se pudo avanzar a la siguiente prueba.");
    } finally {
      setBusy(false);
    }
  }

  function startTestsAfterPilot() {
    if (activePhase !== "solution") {
      setError("Completa la solución de la pregunta piloto antes de empezar.");
      return;
    }
    if (!firstTest) {
      setError("Este concurso no tiene pruebas para empezar.");
      return;
    }
    if (!surprise && !canActivateTest(firstTest)) {
      setError("Configura la primera prueba antes de empezar el concurso.");
      return;
    }
    void activateTest(firstTest, { completingPilot: true });
  }

  async function replayIntroduction() {
    if (surprise) { await control("replay"); return; }
    if (!sessionId || busy || activePhase !== "introduction") return;
    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(sessionRef)).data();
        if (current?.status === "live" && current.activePhase === "introduction" && current.activeTestId === activeTestId) {
          transaction.update(sessionRef, { introductionReplay: increment(1) });
        }
      });
    } catch {
      setError("No se pudo repetir la introducción en la TV.");
    } finally {
      setBusy(false);
    }
  }

  async function startMobilePilot() {
    if (surprise) { await control("pilot"); return; }
    if (busy || sessionStatus !== "waiting" || openingScreen !== "rules") return;
    setBusy(true);
    let pilot: ReturnType<typeof readPilotSettings>;
    try {
      const contest = await getDoc(doc(db, "contests", contestId));
      pilot = readPilotSettings(contest.data()?.settings?.pilot);
      setPilotSettings(pilot);
    } catch {
      setBusy(false);
      setError("No se pudo cargar la configuración de la piloto. Vuelve a intentarlo.");
      return;
    }
    if (pilot.participationMode === "team" && (teams.length === 0 || teams.some((team) => !team.captainUid))) {
      setBusy(false);
      setError("Cada equipo debe elegir a su anfitrión antes de empezar la pregunta piloto.");
      return;
    }
    const duration = parseRoundDuration(pilot.duration);
    await updateSession({
      status: "live",
      pilotCompleted: false,
      showJoinQr: false,
      activeTestId: MOBILE_PILOT_TEST_ID,
      activePhase: "test",
      roundStartedAt: serverTimestamp(),
      activeTestData: mobilePilotDataForPhase("test", [], pilot, duration ? Timestamp.fromMillis(Date.now() + duration) : undefined),
      answerRevealIndex: 0,
    }, "rules");
  }

  useEffect(() => {
    if (!topTenActive || sessionStatus !== "live" || activePhase !== "test" || !activeAnswerDeadline) return;
    let timer: number | undefined;
    function closeAtDeadline() {
      const remaining = activeAnswerDeadline - Date.now();
      if (remaining <= 0) void changePhase("answers");
      else timer = window.setTimeout(closeAtDeadline, Math.min(remaining, 2_147_483_647));
    }
    timer = window.setTimeout(closeAtDeadline, Math.min(Math.max(0, activeAnswerDeadline - Date.now()), 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [topTenActive, sessionStatus, activePhase, activeAnswerDeadline, changePhase]);

  useEffect(() => {
    if (
      !sessionId ||
      activePhase !== "test" ||
      (isPilotActive ? pilotSettings.participationMode !== "team" : activeMode !== "team") ||
      (!isPilotActive && (!activeTest || !isImageGuessTest(activeTest.mechanicTitle, activeTest.mechanicId))) ||
      teams.length === 0
    ) return;

    const answeredTeams = new Set(activeAnswers.map((answer) => answer.teamId).filter(Boolean));
    if (!teams.every((team) => answeredTeams.has(team.id))) return;

    const transitionKey = `${sessionId}:${activeTestId}`;
    if (autoAnswersStartedRef.current === transitionKey) return;
    autoAnswersStartedRef.current = transitionKey;
    void changePhase("answers");
  }, [sessionId, activePhase, activeTest, activeTestId, isPilotActive, pilotSettings.participationMode, activeMode, teams, activeAnswers, changePhase]);

  useEffect(() => {
    if (
      surprise || !sessionId || !activeTest || !isOrderingTest(activeTest.mechanicTitle, activeTest.mechanicId) ||
      activePhase !== "test" ||
      orderingPlaybackStartedAt === 0 ||
      orderingPlaybackIndex >= orderingLetters.length
    ) return;

    const timer = window.setInterval(() => {
      if (Date.now() - orderingPlaybackStartedAt < ORDERING_CLIP_DURATION_MS) return;
      if (orderingPlaybackUpdateRef.current === orderingPlaybackIndex) return;

      const currentIndex = orderingPlaybackIndex;
      orderingPlaybackUpdateRef.current = currentIndex;
      const sessionRef = doc(db, "sessions", sessionId);
      void runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        if (session?.activePhase !== "test" || session.activeTestId !== activeTest.id || session.orderingPlaybackIndex !== currentIndex) return;
        const nextIndex = currentIndex + 1;
        const duration = roundDuration(activeTest.mechanicId, activeTest.duration);
        const now = Date.now();
        transaction.update(sessionRef, {
          orderingPlaybackIndex: nextIndex,
          orderingPlaybackStartedAt: now,
          ...(nextIndex === orderingLetters.length && duration > 0
            ? { "activeTestData.answerDeadline": Timestamp.fromMillis(now + duration) } : {}),
        });
      }).catch(() => {
        setError("No se pudo avanzar al siguiente fragmento.");
      }).finally(() => {
        if (orderingPlaybackUpdateRef.current === currentIndex) orderingPlaybackUpdateRef.current = null;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [activeTest, activePhase, orderingPlaybackIndex, orderingPlaybackStartedAt, sessionId,surprise]);

  useEffect(() => {
    if (
      surprise || !sessionId || !activeTest || !isCinemaTest(activeTest.mechanicTitle) ||
      activePhase !== "test" ||
      cinemaPlaybackStartedAt === 0 ||
      cinemaPlaybackIndex >= CINEMA_LETTERS.length
    ) return;

    const timer = window.setInterval(() => {
      if (Date.now() - cinemaPlaybackStartedAt < CINEMA_CLIP_DURATION_MS) return;
      if (cinemaPlaybackUpdateRef.current === cinemaPlaybackIndex) return;
      const currentIndex = cinemaPlaybackIndex;
      cinemaPlaybackUpdateRef.current = currentIndex;
      const sessionRef = doc(db, "sessions", sessionId);
      void runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        if (session?.activePhase !== "test" || session.activeTestId !== activeTest.id ||
          session.cinemaPlaybackIndex !== currentIndex || session.cinemaPlaybackStartedAt !== cinemaPlaybackStartedAt) return;
        const nextIndex = currentIndex + 1;
        const now = Date.now();
        const duration = roundDuration(activeTest.mechanicId, activeTest.duration);
        transaction.update(sessionRef, {
          cinemaPlaybackIndex: nextIndex,
          cinemaPlaybackStartedAt: now,
          ...(nextIndex === CINEMA_LETTERS.length
            ? { "activeTestData.answerDeadline": duration > 0 ? Timestamp.fromMillis(now + duration) : null } : {}),
        });
      }).catch(() => {
        setError("No se pudo avanzar al siguiente fragmento.");
      }).finally(() => {
        if (cinemaPlaybackUpdateRef.current === currentIndex) cinemaPlaybackUpdateRef.current = null;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [activeTest, activePhase, cinemaPlaybackIndex, cinemaPlaybackStartedAt, sessionId,surprise]);

  useEffect(() => {
    if (!surprise || !activeTest || !showingClips || mediaPaused) return;
    const ordering = isOrderingTest(activeTest.mechanicTitle,activeTest.mechanicId);
    const started = ordering ? orderingPlaybackStartedAt : cinemaPlaybackStartedAt;
    if (started === 0) return;
    const duration = ordering ? ORDERING_CLIP_DURATION_MS : CINEMA_CLIP_DURATION_MS;
    const timeout = window.setTimeout(() => void control("nextClip"),Math.max(0,started+duration-Date.now())+100);
    return () => window.clearTimeout(timeout);
  },[surprise,activeTest,showingClips,mediaPaused,orderingPlaybackStartedAt,cinemaPlaybackStartedAt,control]);

  useEffect(() => {
    if (
      !sessionId ||
      surprise || activePhase !== "answers" ||
      (isPilotActive ? pilotSettings.participationMode !== "team" : activeMode !== "team") ||
      (!isPilotActive && (!activeTest || !isImageGuessTest(activeTest.mechanicTitle, activeTest.mechanicId))) ||
      orderedTeamAnswers.length === 0
    ) return;

    const timer = window.setTimeout(() => {
      if (answerRevealIndex < orderedTeamAnswers.length) {
        void updateSession({ answerRevealIndex: answerRevealIndex + 1 });
      } else {
        void changePhase("solution");
      }
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [surprise,sessionId, activePhase, activeTest, isPilotActive, pilotSettings.participationMode, activeMode, orderedTeamAnswers.length, answerRevealIndex, changePhase, updateSession]);

  async function assignPoints(teamId: string, points: number) {
    if (surprise) { await control("score",{teamId,points}); return; }
    if (busy || sessionStatus === "finished") return;
    if (isPilotActive) {
      setError("La pregunta piloto no puntúa.");
      return;
    }
    if (!sessionId || !userId) return;

    setBusy(true);
    setError("");
    try {
      const session = doc(db, "sessions", sessionId);
      const batch = writeBatch(db);
      batch.set(doc(collection(session, "scores")), {
        sessionId,
        teamId,
        testId: activeTestId || null,
        points,
        note: points < 0 ? "Resta manual del presentador" : "Asignación manual del presentador",
        assignedBy: userId,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(session, "teams", teamId), { score: increment(points) });
      await batch.commit();
    } catch (scoreError) {
      console.error(scoreError);
      setError("No se pudieron asignar los puntos.");
    } finally {
      setBusy(false);
    }
  }

  async function reviewListWord(answer: HostAnswer, valid: boolean) {
    if (surprise) { await control("listWord", { answerId: answer.id, valid }); return; }
    setBusy(true);
    try {
      await updateDoc(doc(db, "sessions", sessionId, "answers", answer.id), { reviewed: true, valid });
    } catch { setError("No se pudo revisar la palabra."); }
    finally { setBusy(false); }
  }

  async function reviewAnswer(answer: HostAnswer, award: number | "cinema") {
    if (surprise) { await control("review",{answerId:answer.id,points:award}); return; }
    if (isPilotActive) {
      setError("La pregunta piloto no puntúa.");
      return;
    }
    if (!sessionId) return;
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const response = doc(sessionRef, "answers", answer.id);
      await runTransaction(db, async (transaction) => {
        const current = await transaction.get(response);
        if (!current.exists() || current.data().reviewed) return;
        const points = award === "cinema" ? cinemaAwardedPoints(readCinemaCorrectLetters(current.data().correctLetters).length) : award;
        transaction.update(response, { reviewed: true, awardedPoints: points });
        if (answer.teamId && points !== 0) {
          transaction.update(doc(sessionRef, "teams", answer.teamId), { score: increment(points) });
          transaction.set(doc(sessionRef, "scores", `answer-${answer.id}`), {
            sessionId, teamId: answer.teamId, testId: answer.testId, points,
            note: award === "cinema" ? "Puntuación neta de Cinéfilos" : "Revisión manual de una respuesta",
            assignedBy: userId, createdAt: serverTimestamp(),
          });
        }
      });
    } catch (reviewError) {
      console.error(reviewError);
      setError("No se pudo revisar la respuesta.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleCinemaLetter(answer: HostAnswer, letter: CinemaLetter) {
    if (surprise) { await control("cinemaLetter",{answerId:answer.id,letter}); return; }
    if (!sessionId || answer.reviewed || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = doc(db, "sessions", sessionId, "answers", answer.id);
      await runTransaction(db, async (transaction) => {
        const current = (await transaction.get(response)).data();
        if (!current || current.reviewed) return;
        const letters = readCinemaCorrectLetters(current.correctLetters);
        const correctLetters = letters.includes(letter) ? letters.filter((item) => item !== letter) : [...letters, letter];
        transaction.update(response, { correctLetters });
      });
    } catch (reviewError) {
      console.error(reviewError);
      setError("No se pudo actualizar la revisión de la respuesta.");
    } finally {
      setBusy(false);
    }
  }

  async function enterGoogle() {
    setError("");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (signInError) {
      console.error(signInError);
      setError("No se pudo iniciar sesión con Google.");
    }
  }

  const listReview = activePhase === "answers" && Boolean(activeTest && isLaListaTest(activeTest.mechanicTitle));
  const manualReview = listReview || (activePhase === "answers" && Boolean(activeTest && isAltoElLapizTest(activeTest.mechanicTitle)));
  const answerPanel = (
            <section hidden={topTenActive && activePhase !== "test"} className="rounded-3xl bg-white/80 p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">{isPilotActive ? "Respuestas de la pregunta piloto" : "Respuestas recibidas"}</h2>
                  <p className="mt-1 text-xs text-[#536859]">
                  {isPilotActive
                    ? "Respuestas de práctica; no se asignan puntos."
                    : activeTest && isCinemaTest(activeTest.mechanicTitle)
                      ? "Marca los títulos acertados de A a G y confirma la puntuación."
                    : activeTest && isMilOjosTest(activeTest.mechanicTitle)
                      ? "Revisa las dos respuestas y asigna 0, 1 o 2 puntos según los aciertos."
                      : activeTest && isGeoGuessrTest(activeTest.mechanicTitle)
                        ? "Revisa la respuesta: calle correcta = 3 puntos, barrio correcto = 2."
                      : activeTest && isUnoArribaUnoAbajoTest(activeTest.mechanicTitle)
                        ? "Acepta el resultado exacto, uno por encima o uno por debajo."
                        : activeTest && isElPrecioJustoTest(activeTest.mechanicTitle)
                          ? "Ganan la cifra más alta que no supere el total; los empates comparten la victoria."
                      : activeTest && isAltoElLapizTest(activeTest.mechanicTitle)
                        ? "Comprueba la validez y si la respuesta se repite; los puntos de cada concursante se suman a su equipo."
                        : activeTest && isLaListaTest(activeTest.mechanicTitle)
                          ? "Revisa las palabras añadidas y asigna puntos manualmente al equipo."
                          : coordinatedPasito ? "Respuestas recibidas por pista. Puntúan todos los aciertos de la pista que cierra la prueba."
                      : <>Revisa las respuestas y asigna puntos al equipo. Valor de esta prueba: {activeTest?.points ?? 1}{" "}{(activeTest?.points ?? 1) === 1 ? "punto" : "puntos"}.</>}
                  </p>
                </div>
                <span className="rounded-full bg-[#F7EBCB] px-3 py-1 text-xs font-black text-[#6F5A20]">{surprise && activePhase === "test" ? progress.count + (progress.count === 1 ? " recibida" : " recibidas") + " · privadas hasta el cierre" : shownAnswers.length + " respuestas"}</span>
              </div>
              <div className="mt-4 space-y-3">
                {listReview && <div className="flex flex-wrap gap-3">{teams.map(team => (
                  <span key={team.id} className="rounded-lg bg-[#DCE9DF] px-3 py-2 text-sm font-bold">
                    {team.name} · {new Set(activeAnswers.filter(answer => answer.teamId === team.id && answer.valid).map(answer => normalizeRoundAnswer(answer.value))).size} válidas
                  </span>
                ))}</div>}
                {shownAnswers.map((answer) => {
                  const cinemaResponse = activeTest && isCinemaTest(activeTest.mechanicTitle) ? readCinemaResponse(answer.value) : {};
                  const cinemaReview = Object.keys(cinemaResponse).length > 0;
                  const isAltoResponse =
                    activeTest !== undefined &&
                    isAltoElLapizTest(activeTest.mechanicTitle);
                  const isPasitoResponse =
                    activeTest !== undefined &&
                    isPasitoAPasitoTest(activeTest.mechanicTitle);
                  const isGeoGuessrResponse =
                    activeTest !== undefined &&
                    isGeoGuessrTest(activeTest.mechanicTitle);
                  const isCloseNumberResponse =
                    activeTest !== undefined &&
                    isUnoArribaUnoAbajoTest(activeTest.mechanicTitle);
                  const isPriceResponse =
                    activeTest !== undefined &&
                    isElPrecioJustoTest(activeTest.mechanicTitle);
                  const exactChoice = activeTest?.mechanicId === "number" || activeTest?.mechanicId === "multiple_choice";
                  const exactMatch = activeTest?.mechanicId === "number"
                    ? readExactNumber(answer.value) !== null && readExactNumber(answer.value) === readExactNumber(activeTest.solution)
                    : answer.value === activeTest?.solution;
                  const silhouettePoints = answer.clueIndex === 0 ? 2 : 1;
                  const isPriceWinner =
                    isPriceResponse &&
                    answer.teamId !== null &&
                    priceWinnerTeamIds.includes(surprise ? answer.id : answer.teamId);
                  const closeNumberIsAccepted =
                    isCloseNumberResponse &&
                    activeTest !== undefined &&
                    isNumericAnswerWithinOne(answer.value, activeTest.solution);
                  const normalizedResponse = normalizeAltoElLapizAnswer(
                    answer.value,
                  );
                  const isRepeatedAltoResponse =
                    isAltoResponse &&
                    activeAnswers.some(
                      (other) =>
                        other.id !== answer.id &&
                        normalizeAltoElLapizAnswer(other.value) ===
                          normalizedResponse,
                    );
                  const answerPointOptions = silhouetteActive ? [0, silhouettePoints]
                    : surprise && activeTest?.mechanicTitle === "La palabreja" ? [0,1,activeTest.points]
                    : surprise && activeTest && isMilOjosTest(activeTest.mechanicTitle) ? [0,1,2]
                    : surprise && activeTest && isWhatNextTest(activeTest.mechanicTitle)
                      ? answer.value === activeTest.solution ? [0,activeTest.points] : [0]
                    : exactChoice ? (exactMatch ? [0, activeTest?.points ?? 1] : [0])
                    : isGeoGuessrResponse
                    ? [0, 2, 3]
                    : isPriceResponse
                      ? isPriceWinner
                        ? [0, activeTest?.points ?? 1]
                        : [0]
                    : isCloseNumberResponse
                      ? closeNumberIsAccepted
                        ? [0, numericCloseAnswerPoints(answer.value, activeTest?.solution ?? "", activeTest?.points ?? 1, activeTest?.numericScoringVersion)]
                        : [0]
                    : isPasitoResponse
                    ? [0, pasitoPoints]
                    : isAltoResponse
                      ? [0, isRepeatedAltoResponse ? 1 : 2]
                      : surprise && activeTest ? [0, activeTest.points] : reviewPointOptions;
                  return (
                  <div key={answer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#173F32]/10 p-4">
                    <div className="min-w-0 flex-1">
                      {cinemaReview ? (
                        <ul className="grid gap-2 text-sm sm:grid-cols-2">
                          {activeTest?.cinemaItems.map(({ letter, movieTitle }) => (
                            <li key={letter} className="min-w-0">
                              <button type="button" aria-pressed={answer.correctLetters.includes(letter)} disabled={busy || answer.reviewed || (surprise && activePhase !== "solution")}
                                onClick={() => void toggleCinemaLetter(answer, letter)}
                                className={`w-full rounded-xl px-3 py-2 text-left wrap-anywhere ${answer.correctLetters.includes(letter) ? "bg-[#173F32] text-white" : "bg-[#DCE9DF]"}`}>
                                <span className="block font-black">{letter} · {cinemaResponse[letter] || "—"}</span>
                                <span className="block text-xs">Solución · {movieTitle}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : activeTest && isMilOjosTest(activeTest.mechanicTitle) ? (
                        <div className="space-y-1 text-sm font-bold">
                          <p>Pregunta 1: {readMilOjosResponse(answer.value).first || "—"}</p>
                          <p>Pregunta 2: {readMilOjosResponse(answer.value).second || "—"}</p>
                        </div>
                      ) : activeTest && isLaUnionTest(activeTest.mechanicTitle, activeTest.mechanicId) ? (
                        <div className="grid grid-cols-5 gap-1 text-center text-xs font-black">
                          {Object.entries(readLaUnionPairs(answer.value)).map(
                            ([letter, number]) => (
                              <span key={letter} className="rounded-lg bg-[#DCE9DF] p-2">
                                {letter} → {number || "—"}
                              </span>
                            ),
                          )}
                        </div>
                      ) : (
                        <p className="text-sm font-bold">{activeConnectionBoard.length ? formatConnectionAnswer(activeConnectionBoard, answer.value) : answer.value}</p>
                      )}
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-[#536859]">
                        {isAltoResponse
                          ? `${participants.find((participant) => participant.id === answer.authUid)?.displayName || "Participante"} · ${answer.teamId ? teams.find((team) => team.id === answer.teamId)?.name || "Equipo" : "Sin equipo"}`
                          : activeMode === "individual" ? participants.find((participant) => participant.id === answer.authUid)?.displayName || "Participante"
                            : answer.teamId ? teams.find((team) => team.id === answer.teamId)?.name || "Equipo" : "Individual"}
                        {coordinatedPasito ? ` · Pista ${answer.clueIndex + 1}` : answer.reviewed ? " · Revisada" : " · Pendiente"}
                        {pasitoWinners.some(({ answerId }) => answerId === answer.id) && " · Acierto"}
                      </p>
                      {isAltoResponse && (
                        <p className="mt-2 text-xs font-bold text-[#6F5A20]">
                          {isRepeatedAltoResponse
                            ? "Respuesta repetida: si es válida, vale 1 punto."
                            : "Respuesta única: si es válida, vale 2 puntos."}
                        </p>
                      )}
                      {isCloseNumberResponse && (
                        <p className="mt-2 text-xs font-bold text-[#6F5A20]">
                          {closeNumberIsAccepted
                            ? "Dentro del margen aceptado (resultado ±1)."
                            : "Fuera del margen aceptado; compara con el resultado exacto."}
                        </p>
                      )}
                      {silhouetteActive && <p className="mt-2 text-xs font-bold text-[#6F5A20]">Pista {answer.clueIndex + 1} · {silhouettePoints} {silhouettePoints === 1 ? "punto" : "puntos"} si acierta.</p>}
                      {isPriceResponse && (
                        <p className="mt-2 text-xs font-bold text-[#6F5A20]">
                          {Number.isFinite(Number(answer.value)) &&
                          Number(answer.value) >= 0 &&
                          (priceTotal === null || Number(answer.value) <= priceTotal)
                            ? isPriceWinner
                              ? "Ganador: mejor precio sin pasarse."
                              : "Respuesta válida, pero hay una cifra más alta sin pasarse."
                            : "Se pasó del precio o no indicó una cifra válida."}
                        </p>
                      )}
                    </div>
                    {cinemaReview && !answer.reviewed && (!surprise || activePhase === "solution") && (
                      <button type="button" onClick={() => void reviewAnswer(answer, "cinema")} disabled={busy}
                        className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                        Confirmar · {cinemaAwardedPoints(answer.correctLetters.length)} puntos
                      </button>
                    )}
                    {listReview && !answer.reviewed && (
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} onClick={() => void reviewListWord(answer, true)}>Válida</button>
                        <button type="button" disabled={busy} onClick={() => void reviewListWord(answer, false)}>No válida</button>
                      </div>
                    )}
                    {(!activeTest || !isLaListaTest(activeTest.mechanicTitle)) &&
                      (!surprise || activePhase === "solution" || manualReview) && !cinemaReview && !isPilotActive && !topTenActive && !coordinatedPasito &&
                      !isAdvancedRound(activeTest?.mechanicId) && !answer.reviewed && (
                      <div className="flex gap-2">
                        {answerPointOptions.map((points) => (
                          <button key={points} onClick={() => points > 0 && silhouetteActive && !surprise ? awardSilhouette(answer, points) : isPasitoResponse && points > 0 ? awardPasitoAnswer(answer) : reviewAnswer(answer, points)} disabled={busy} className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                            {isAltoResponse
                              ? points === 0
                                ? "No válida · 0"
                                : isRepeatedAltoResponse
                                  ? "Válida · 1"
                                  : "Válida · 2"
                              : isPasitoResponse
                                ? points === 0
                                  ? "Incorrecta · 0"
                                  : `Acierto · +${points} y terminar`
                                : isGeoGuessrResponse
                                  ? points === 0
                                    ? "Incorrecta · 0"
                                    : points === 2
                                      ? "Barrio · +2"
                                      : "Calle · +3"
                                : isCloseNumberResponse
                                  ? points === 0
                                    ? "No válida · 0"
                                    : `Válida · +${points}`
                                : isPriceResponse
                                  ? points === 0
                                    ? "No gana · 0"
                                    : `Ganador · +${points}`
                              : points === 0 ? "No" : `+${points}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  );
                })}
                {surprise && activeTest && isLaListaTest(activeTest.mechanicTitle) && (activePhase === "solution" || listReview) && (
                  <button type="button" disabled={busy || listScored || activeAnswers.some(answer=>!answer.reviewed)}
                    className="rounded-lg bg-[#E8BE50] px-3 py-2 text-sm font-bold"
                    onClick={() => void control("listAward")}>
                    {listScored ? "Puntuación de La lista aplicada" : "Aplicar puntuación de La lista"}
                  </button>
                )}
                {shownAnswers.length === 0 && !(surprise && activePhase === "test") && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#536859]">Todavía no hay respuestas para esta prueba.</p>}
              </div>
            </section>
  );

  return (
    <main className="min-h-screen bg-[#F6EEDC] px-5 py-8 text-[#173F32] md:px-10">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-black uppercase tracking-widest text-[#536859]">¡Noshe de Trivia! / Host</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black md:text-4xl">Control del presentador</h1>
            <p className="mt-2 text-sm text-[#536859]">Activa pruebas y avanza entre sus fases.</p>
          </div>
          {!userId && (
            <button onClick={enterGoogle} className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black">
              Entrar con Google
            </button>
          )}
        </div>

        {!sessionId ? (
          <form onSubmit={(event) => void loadSession(undefined, event)} className="mt-8 max-w-md rounded-3xl bg-white/80 p-6 shadow-lg">
            <label className="block text-xs font-black uppercase tracking-wider text-[#536859]">
              Código de sesión
              <input
                required
                value={sessionCode}
                onChange={(event) => setSessionCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                placeholder="000000"
                className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] px-4 py-4 text-center text-2xl font-black tracking-[0.3em] outline-none focus:border-[#173F32]"
              />
            </label>
            <button
              type="submit"
              disabled={!userId || busy || sessionCode.length !== 6}
              className="mt-5 w-full rounded-xl bg-[#173F32] px-5 py-3 text-sm font-black text-white disabled:opacity-40"
            >
              {busy ? "Cargando..." : "Abrir control"}
            </button>
          </form>
        ) : (
          <div className="mt-8 grid items-start gap-5 lg:grid-cols-[1fr_1.2fr]">
            <div className="grid min-w-0 gap-5">
              <section className="rounded-3xl bg-[#173F32] p-6 text-[#F6EEDC]">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">Sesión {sessionCode}</p>
                <h2 className="mt-2 text-3xl font-black">
                  {sessionStatus === "waiting"
                    ? { lobby: "Esperando jugadores", welcome: "Bienvenida en TV", rules: "Normas en TV" }[openingScreen]
                    : sessionStatus === "live" ? intermissionNextTestId ? "Descansito en TV" : "En directo" : "Finalizada"}
                </h2>
                <p className="mt-2 text-sm text-[#D7E1D8]">
                  {activeTestProgress ? `Prueba ${activeTestProgress.number} de ${activeTestProgress.total}` : `${tests.length} pruebas disponibles.`}
                </p>
                {surprise && sessionStatus !== "finished" && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-bold">
                    <button disabled={busy} onClick={() => control("invite")}>Vincular TV</button>
                    <button disabled={busy} onClick={() => control("revoke")}>Desvincular TV</button>
                    <button disabled={busy} onClick={() => control("board")}>{board ? "Ocultar marcador" : "Mostrar marcador"}</button>
                    {tvLink && <p className="w-full font-normal"><a href={tvLink} target="_blank" rel="noopener noreferrer" className="underline">Abrir TV en otra pestaña</a>. También puedes copiar el enlace a otro dispositivo. Caduca en dos minutos y solo sirve una vez.</p>}
                    {activePhase === "test" && (paused || activeAnswerDeadline > 0) &&
                      <button disabled={busy} onClick={() => control("timer")}>{paused ? "Reanudar tiempo" : "Pausar tiempo"}</button>}
                    {activePhase === "test" && (/^(audio|video)\//.test(activeTest?.mediaType ?? "") || activeTest?.whatNextPreviewUrl || showingClips) &&
                      <button disabled={busy || paused} onClick={() => control("media")}>{mediaPaused ? "Reanudar en TV" : "Pausar en TV"}</button>}
                  </div>
                )}
                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    onClick={() => updateSession({ showJoinQr: !showJoinQr })}
                    disabled={busy}
                    aria-pressed={showJoinQr}
                    className={`rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-40 ${
                      showJoinQr
                        ? "bg-[#E8BE50] text-[#173F32]"
                        : "border border-white/20 hover:bg-white/10"
                    }`}
                  >
                    {showJoinQr ? "Ocultar QR en TV" : "Mostrar QR en TV"}
                  </button>
                  {sessionStatus === "waiting" && openingScreen === "lobby" && (
                    <button type="button" onClick={() => void updateSession({ openingScreen: "welcome", showJoinQr: false }, "lobby")}
                      disabled={busy} className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:opacity-40">
                      Mostrar bienvenida en TV
                    </button>
                  )}
                  {sessionStatus === "waiting" && openingScreen === "welcome" && (
                    <button type="button" onClick={() => void updateSession({ openingScreen: "rules", contestTestCount: tests.length, showJoinQr: false }, "welcome")}
                      disabled={busy} className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:opacity-40">
                      Mostrar normas en TV
                    </button>
                  )}
                  {sessionStatus === "waiting" && openingScreen !== "lobby" && (
                    <button type="button" onClick={() => void updateSession({ openingScreen: "lobby" }, openingScreen)}
                      disabled={busy} className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10 disabled:opacity-40">
                      Volver a sala de espera
                    </button>
                  )}
                  <button
                    onClick={() => updateSession({
                      status: "finished",
                      showJoinQr: false,
                      openingScreen: "lobby",
                      activeTestId: null,
                      activePhase: null,
                      activeTestData: {},
                      testProgress: null,
                      intermissionNextTestId: null,
                      answerRevealIndex: 0,
                    })}
                    disabled={busy}
                    className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10 disabled:opacity-40"
                  >
                    Finalizar sesión
                  </button>
                  <Link href="/" className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10">
                    Volver al Studio
                  </Link>
                </div>
              </section>

              <section aria-labelledby="host-scoreboard-heading" className="rounded-3xl bg-white/80 p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 id="host-scoreboard-heading" className="text-xl font-black">Marcador</h2>
                    <p className="mt-1 text-xs text-[#536859]">
                      {isPilotActive ? "La pregunta piloto no suma puntos." : "Suma o resta puntos al equipo."}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#DCE9DF] px-3 py-1 text-xs font-black text-[#37664B]">{teams.length} equipos</span>
                </div>
                <div className="mt-4 space-y-3">
                  {teams.map((team) => (
                    <div key={team.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#173F32]/10 p-4">
                      <div>
                        <h3 className="font-black">{team.name}</h3>
                        {team.captainName && <p className="mt-1 text-xs text-[#536859]">Anfitrión: {team.captainName}</p>}
                        <p className="mt-1 text-2xl font-black text-[#9B4E3D]">{team.score} <span className="text-xs text-[#536859]">puntos</span></p>
                      </div>
                      {!isPilotActive && sessionStatus !== "finished" && (!surprise || activePhase === "solution" || manualReview) && <div className="flex flex-wrap gap-2">
                        {quickScoreOptions.map((points) => (
                          <div key={points} className="inline-flex overflow-hidden rounded-lg border border-[#173F32]/15">
                            <button type="button" aria-label={`Restar ${points} a ${team.name}`} onClick={() => void assignPoints(team.id, -points)} disabled={busy} className="bg-white px-2.5 py-2 text-xs font-black text-[#9B4E3D] hover:bg-[#FBE5DF] disabled:opacity-40">
                              −{points}
                            </button>
                            <button type="button" aria-label={`Sumar ${points} a ${team.name}`} onClick={() => void assignPoints(team.id, points)} disabled={busy} className="bg-[#E8BE50] px-2.5 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                              +{points}
                            </button>
                          </div>
                        ))}
                      </div>}
                    </div>
                  ))}
                  {teams.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#536859]">Todavía no hay equipos conectados.</p>}
                </div>
              </section>
            </div>

            <section className="rounded-3xl bg-white/80 p-6">
              <h2 className="text-xl font-black">Pruebas</h2>
              {sessionStatus === "live" && intermissionNextTestId && (
                <div className="mt-4 rounded-2xl border border-[#E8BE50] bg-[#F7EBCB] p-4">
                  <h3 className="font-black">Descansito</h3>
                  {intermissionTest ? (
                    <>
                      <p className="mt-1 text-sm text-[#536859]">Siguiente prueba · {intermissionTest.name}</p>
                      <button
                        type="button"
                        onClick={() => void activateTest(intermissionTest, { resumeIntermission: true })}
                        disabled={busy || (!surprise && !canActivateTest(intermissionTest))}
                        className="mt-3 rounded-xl bg-[#173F32] px-4 py-3 text-sm font-black text-white disabled:opacity-40"
                      >
                        Continuar concurso
                      </button>
                      {(!surprise && !canActivateTest(intermissionTest)) && (
                        <p className="mt-2 text-xs font-bold text-[#9B4E3D]">{roundContentError(intermissionTest)}</p>
                      )}
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-[#9B4E3D]">La siguiente prueba ya no está disponible.</p>
                  )}
                </div>
              )}
              {!pilotCompleted && !isPilotActive && (
                <div className="mt-4 rounded-2xl border border-[#E8BE50] bg-[#F7EBCB] p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-[#6F5A20]">Antes de empezar</p>
                  <h3 className="mt-1 font-black">Pregunta piloto · no puntúa</h3>
                  <p className="mt-1 text-sm text-[#536859]">
                    Practicad cómo responder, en la modalidad seleccionada en Studio.
                  </p>
                  <button
                    type="button"
                    onClick={startMobilePilot}
                    disabled={busy || sessionStatus !== "waiting" || openingScreen !== "rules"}
                    className="mt-3 rounded-xl bg-[#173F32] px-4 py-3 text-sm font-black text-white disabled:opacity-40"
                  >
                    Empezar pregunta piloto
                  </button>
                  {sessionStatus === "waiting" && openingScreen !== "rules" && (
                    <p className="mt-2 text-xs font-bold text-[#536859]">Proyecta la bienvenida y las normas antes de empezar la piloto.</p>
                  )}
                  {pilotSettings.participationMode === "team" && (teams.length === 0 || teams.some((team) => !team.captainUid)) && (
                    <p className="mt-2 text-xs font-bold text-[#9B4E3D]">
                      Espera a que se unan los equipos y cada uno elija a su anfitrión.
                    </p>
                  )}
                </div>
              )}
              {isPilotActive && (
                <div className="mt-4 rounded-2xl border border-[#E8BE50] bg-[#F7EBCB] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-[#6F5A20]">Práctica · no puntúa</p>
                      <h3 className="mt-1 font-black">{pilotSettings.question}</h3>
                      <p className="mt-1 text-sm text-[#536859]">
                        {surprise && activePhase === "test" ? Object.entries(pilotSettings.answers).map(([key,text]) => key+" · "+text).join(" / ") :
                          pilotSettings.participationMode === "oral" ? "Respuestas en voz alta." :
                          pilotSettings.participationMode === "individual" ? `${activeAnswers.length} respuestas individuales.` :
                            `${new Set(activeAnswers.map((answer) => answer.teamId).filter(Boolean)).size}/${teams.length} equipos han respondido.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startTestsAfterPilot}
                      disabled={busy || activePhase !== "solution" || !firstTest || (!surprise && !canActivateTest(firstTest))}
                      className="rounded-xl bg-[#173F32] px-4 py-3 text-sm font-black text-white disabled:opacity-40"
                    >
                      Empezar pruebas
                    </button>
                  </div>
                  {!firstTest && <p className="mt-3 text-xs font-bold text-[#9B4E3D]">Añade una prueba al concurso para poder continuar.</p>}
                  {firstTest && (!surprise && !canActivateTest(firstTest)) && (
                    <p className="mt-3 text-xs font-bold text-[#9B4E3D]">Configura la primera prueba antes de empezar el concurso.</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(["test", "answers", "solution"] as Phase[]).map((phase) => (
                      <button
                        key={phase}
                        type="button"
                        onClick={() => void changePhase(phase)}
                        disabled={busy || (surprise && !(phase === "answers" && activePhase === "test" || phase === "solution" && activePhase === "answers"))}
                        className={`rounded-lg px-3 py-2 text-xs font-bold ${activePhase === phase ? "bg-[#E8BE50] text-[#173F32]" : "bg-white text-[#536859]"}`}
                      >
                        {phase === "test" ? "Pregunta" : phase === "answers" ? "Respuestas" : "Solución"}
                      </button>
                    ))}
                    {activePhase === "answers" && (
                      <span className="self-center text-xs font-bold text-[#536859]">
                        Mostrando respuesta {Math.min(answerRevealIndex, orderedTeamAnswers.length)} de {orderedTeamAnswers.length}.
                      </span>
                    )}
                    {activePhase === "solution" && (
                      <span className="self-center text-xs font-black text-[#37664B]">Respuesta correcta: {pilotSettings.correctOption} — {pilotSettings.answers[pilotSettings.correctOption]}</span>
                    )}
                  </div>
                </div>
              )}
              {isPilotActive && answerPanel}
              {pilotCompleted && !isPilotActive && (
                <p className="mt-3 rounded-xl bg-[#DCE9DF] p-3 text-xs font-bold text-[#37664B]">
                  Pregunta piloto completada. Ya puedes activar las pruebas.
                </p>
              )}
              <div className="mt-4 space-y-3">
                {tests.map((test, index) => (
                  <div key={test.id} className={`rounded-2xl border p-4 ${activeTestId === test.id ? "border-[#E8BE50] bg-[#F7EBCB]" : "border-[#173F32]/10"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-wider text-[#536859]">Prueba {index + 1}</p>
                        <h3 className="mt-1 font-black">{test.name}</h3>
                        <p className="mt-1 text-xs text-[#536859]">
                          {test.type}
                          {" · "}
                          {test.points} {test.points === 1 ? "punto" : "puntos"}
                          {test.participationMode
                            ? ` · ${participationModeLabel(test.participationMode)}`
                            : ""}
                        </p>
                        {test.mediaUrl && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#DCE9DF] px-2 py-1 text-[10px] font-black text-[#37664B]">
                            {test.mediaType.startsWith("image/") ? "🖼️ Imagen" : test.mediaType.startsWith("audio/") ? "🎵 Audio" : "🎬 Vídeo"}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => void activateTest(test)}
                        disabled={busy || sessionStatus === "finished" || (activePhase === "test" && Boolean(telephone || lastStanding)) || Boolean(intermissionNextTestId) || !pilotCompleted || (surprise ? (activePhase !== "solution" && !manualReview) || index !== activeTestProgress?.number : !canActivateTest(test)) || (activeTestId === test.id && ((isPerformanceRound(test.mechanicId) && Boolean(performance)) || ((isAdvancedRound(test.mechanicId) || coordinatedPasito) && activePhase !== "introduction")))}
                        className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white disabled:opacity-40"
                      >
                        {!pilotCompleted ? "Tras la piloto" : "Activar"}
                      </button>
                    </div>
                    {!surprise && roundContentError(test) && <p className="mt-2 text-xs font-bold text-[#9B4E3D]">{roundContentError(test)}</p>}
                    {test.mediaUrl && (!surprise || test.mediaType.startsWith("image/")) && (
                      <div className="mt-4 overflow-hidden rounded-xl bg-[#F1EBDD] p-2">
                        <OwnerPreview session={surprise ? sessionId : undefined} src={test.mediaUrl} label={test.mediaName || "Recurso de la prueba"} mime={test.mediaType} />
                        {test.mediaName && <p className="mt-2 truncate px-1 text-xs text-[#536859]">{test.mediaName}</p>}
                      </div>
                    )}
                    {surprise && activeTestId === test.id && (
                      <div className="mt-3 space-y-2 text-sm font-bold">
                        {test.description && <p>{test.description}</p>}
                        {test.mechanicId === "matching" && test.content
                          ? <LaUnionBoard labels={readLaUnionLabels(test.content)} solution={test.solution ? readLaUnionPairs(test.solution) : undefined} panelStyle={{}} />
                          : <><p>{test.content}</p>{test.solution && <p>Solución · {test.solution}</p>}</>}
                        {(test.logoMysteryImageUrl || test.logoSolutionImageUrl) &&
                          <OwnerPreview session={sessionId} src={test.logoMysteryImageUrl || test.logoSolutionImageUrl} mime="image/*" label="Imagen actual" />}
                      </div>
                    )}
                    {!surprise && isImageGuessTest(test.mechanicTitle, test.mechanicId) && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {[
                          { label: "Imagen por descubrir", url: test.logoMysteryImageUrl },
                          { label: "Imagen de solución", url: test.logoSolutionImageUrl },
                        ].map((image) => (
                          <div key={image.label} className="rounded-xl bg-[#F1EBDD] p-3">
                            <p className="mb-2 text-xs font-bold">{image.label}</p>
                            {image.url ? (
                              <OwnerPreview src={image.url} label={image.label} mime="image/*" />
                            ) : (
                              <p className="text-xs text-[#9B4E3D]">Falta seleccionar esta imagen en el editor.</p>
                            )}
                          </div>
                        ))}
                        {(!test.logoMysteryImageUrl || !test.logoSolutionImageUrl || !test.solution.trim()) && (
                          <p className="text-xs font-bold text-[#9B4E3D] sm:col-span-2">
                            Para activar esta prueba, selecciona las dos imágenes y escribe la respuesta correcta en el campo Solución.
                          </p>
                        )}
                      </div>
                    )}
                    {isMilOjosTest(test.mechanicTitle) && !canActivateTest(test) && (
                      <p className="mt-3 rounded-xl bg-[#FBE5DF] p-3 text-xs font-bold text-[#9B4E3D]">
                        Para activar «Mil ojos quiero», selecciona un vídeo y configura las dos preguntas y sus respuestas correctas.
                      </p>
                    )}
                    {!surprise && isPasitoAPasitoTest(test.mechanicTitle) && !canActivateTest(test) && (
                      <p className="mt-3 rounded-xl bg-[#FBE5DF] p-3 text-xs font-bold text-[#9B4E3D]">
                        Configura entre una y cuatro pistas y una respuesta correcta antes de activar la prueba.
                      </p>
                    )}
                    {isElPrecioJustoTest(test.mechanicTitle) && !canActivateTest(test) && (
                      <p className="mt-3 rounded-xl bg-[#FBE5DF] p-3 text-xs font-bold text-[#9B4E3D]">
                        Añade al menos un producto con imagen y precio válido para activar la prueba.
                      </p>
                    )}
                    {activeTestId === test.id && (
                      <div className="mt-4 border-t border-[#173F32]/10 pt-3">
                        {isPerformanceRound(test.mechanicId) && !performance && (
                          <p className={`mb-2 text-xs font-bold ${performanceSetupError ? "text-[#9B4E3D]" : "text-[#536859]"}`}>
                            {performanceSetupError || (test.mechanicId === "drawing"
                              ? surprise ? "Al menos tres dibujos por equipo con un solo reloj." : `${cardsPerTeam("drawing", readPrompts(test.content).length, teams.length)} dibujos por equipo con un solo reloj.`
                              : "Hasta tres tarjetas por equipo, con un solo reloj para todo el turno.")}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                        {(["introduction", "test", "answers", "solution"] as const).filter(phase => !["drawing_telephone", "last_standing"].includes(test.mechanicId) || phase === "introduction" || phase === "test").filter(phase => phase !== "solution" || !(isLaListaTest(test.mechanicTitle) || isAltoElLapizTest(test.mechanicTitle))).map((phase) => (
                          <button
                            key={phase}
                            onClick={() => void changePhase(phase)}
                            disabled={busy || phase === activePhase || (["drawing_telephone", "last_standing"].includes(test.mechanicId) && activePhase !== "introduction") ||
                              (stagedObservation(test) && !observationQuestions && (phase === "answers" || phase === "solution")) ||
                              (surprise && !(phase === "test" && activePhase === "introduction" ||
                                phase === "answers" && activePhase === "test" && !showingClips &&
                                (!performance || performance.completed === performance.teamIds.length) &&
                                (!["hot_potato","auction"].includes(test.mechanicId) || advanced.status === "done") &&
                                (!isWhatNextTest(test.mechanicTitle) || whatNextStage === "question") &&
                                (!stagedObservation(test) || observationQuestions) ||
                                phase === "solution" && activePhase === "answers")) ||
                              (phase === "test" && Boolean(performanceSetupError)) ||
                              (coordinatedPasito && !(phase === "test" && (activePhase === "introduction" || (activePhase === "answers" && pasitoRoster === null)))) ||
                              (test.mechanicId === "top_ten" && !canChangeTopTenPhase(activePhase, phase, oralRound || topTenScored)) ||
                              (isAdvancedRound(test.mechanicId) && (
                                phase === "introduction" ||
                                (phase === "test" && activePhase !== "introduction" && activePhase !== "answers") ||
                                (phase === "solution" && ((activePhase !== "test" && activePhase !== "answers") ||
                                  ((test.mechanicId === "auction" || test.mechanicId === "hot_potato") && advanced.status !== "done")))
                              )) || (isPerformanceRound(test.mechanicId) && (
                                phase === "solution" ? !performance || performance.completed < performance.teamIds.length
                                  : (phase === "test" || phase === "introduction") && Boolean(performance) && !(phase === "test" && activePhase === "answers" && reviewFromTest)
                              ))}
                            className={`rounded-lg px-3 py-2 text-xs font-bold ${activePhase === phase ? "bg-[#E8BE50] text-[#173F32]" : "bg-white text-[#536859]"}`}
                          >
                            {phase === "introduction" ? "Introducción" : phase === "test" ? "Prueba" : phase === "answers" ? "Respuestas" : "Solución"}
                          </button>
                        ))}
                        {activePhase === "introduction" && (
                          <button type="button" disabled={busy} onClick={() => void replayIntroduction()}
                            className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#536859] disabled:opacity-40">
                            Repetir introducción en TV
                          </button>
                        )}
                        </div>
                        {test.mechanicId === "last_standing" && (activePhase === "test" || activePhase === "solution") && (
                          <LastStandingHost extendable={!surprise} key={test.id} sessionId={sessionId} testId={test.id} progress={lastStanding} />
                        )}
                        {test.mechanicId === "drawing_telephone" && activePhase === "test" && (
                          <TelephoneHost key={test.id} sessionId={sessionId} testId={test.id} progress={telephone}
                            teams={teams} people={participants.filter(person => person.connected).map(person => ({ id: person.id, name: person.displayName, teamId: person.teamId }))} />
                        )}
                        {test.mechanicId === "drawing_telephone" && activePhase === "solution" && telephone && (
                          <TelephoneHistory sessionId={sessionId} testId={test.id} progress={telephone} />
                        )}
                        {isAdvancedRound(test.mechanicId) && (activePhase === "test" || activePhase === "solution") && (
                          <AdvancedRoundHost onCommand={surprise ? control : undefined} onConfirmResults={surprise ? () => void control("advanced") : undefined} key={test.id} sessionId={sessionId} testId={test.id} kind={test.mechanicId} phase={activePhase}
                            state={advanced} solution={test.solution} points={test.points} teams={teams} answers={answers.filter((answer) => answer.testId === test.id)}
                            deadline={activeAnswerDeadline} duration={test.mechanicId === "hot_potato" ? parseRoundDuration(test.duration) : roundDuration(test.mechanicId, test.duration)}
                            mode={activeMode} participants={participants} changePhase={changePhase} potatoRulesVersion={test.potatoRulesVersion} />
                        )}
                        {isPerformanceRound(test.mechanicId) && activePhase === "test" && performance && (
                          <PerformanceControls key={test.id} sessionId={sessionId} testId={test.id} round={performance} kind={test.mechanicId} prompts={readPrompts(test.content)} teams={teams} participants={participants} taboo={test.mechanicId === "taboo"} command={surprise ? control : undefined}
                            duration={roundDuration(test.mechanicId, test.duration)} />
                        )}
                        {test.mechanicId === "silhouette" && activePhase === "test" && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#DCE9DF] p-3">
                            <p className="text-xs font-bold">{pasitoClueIndex ? "Imagen borrosa · 1 punto" : "Silueta · 2 puntos"}</p>
                            <button type="button" onClick={() => void showNextSilhouetteClue()} disabled={busy} className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">
                              {surprise ? "Cerrar pista y mostrar respuestas" : pasitoClueIndex ? "Mostrar solución" : "Mostrar imagen borrosa"}
                            </button>
                          </div>
                        )}
                        {test.mechanicId === "top_ten" && !oralRound &&
                          (activePhase === "answers" || (activePhase === "solution" && (surprise || topTenReview === null))) && (
                          <div className="mt-3 space-y-3 rounded-xl bg-[#DCE9DF] p-3 text-sm">
                            <p className="font-bold">Resultado del Top 10</p>
                            {topTenReviewPending ? (
                              <button type="button" onClick={() => void prepareTopTenReview()} className="rounded-lg bg-white px-3 py-2 text-xs font-bold">Cargar resultados</button>
                            ) : <>
                              <ul className="space-y-1">{(topTenReview ?? topTenResults).map((team) => (
                                <li key={team.teamId}>
                                  {team.name} · {team.hits}/10 · +{team.points} {team.points === 1 ? "punto" : "puntos"}
                                  {Boolean(team.correctAnswers?.length) && <p className="text-xs wrap-anywhere">{team.correctAnswers?.join(", ")}</p>}
                                </li>
                              ))}</ul>
                              <button type="button" onClick={() => void applyTopTen()} disabled={busy || topTenScored} className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">
                                {topTenScored ? "Puntos publicados" : "Confirmar y publicar puntos"}
                              </button>
                            </>}
                          </div>
                        )}
                        {stagedObservation(test) && activePhase === "test" && !observationQuestions && (
                          <button type="button" disabled={busy || !videoEnded} onClick={() => void showObservationQuestions(test)}
                            className="mt-3 rounded-lg bg-[#E8BE50] px-4 py-2 text-sm font-black text-[#173F32]">
                            {videoEnded ? "Vídeo terminado · Mostrar preguntas" : "Esperando a que termine el vídeo en TV…"}
                          </button>
                        )}
                        {isWhatNextTest(test.mechanicTitle) && (surprise ? activePhase === "test" || activePhase === "solution" : activePhase === "test") && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#536859]">
                              Paso: {whatNextStage === "preview" ? "fragmento" : whatNextStage === "question" ? "opciones" : "vídeo completo"}
                            </span>
                            {activePhase === "test" && <button
                              type="button"
                              onClick={() => void changeWhatNextStage("question")}
                              disabled={busy || whatNextStage !== "preview"}
                              className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40"
                            >
                              Mostrar opciones A–D
                            </button>}
                            {(!surprise || activePhase === "solution") && <button
                              type="button"
                              onClick={() => void changeWhatNextStage("fullVideo")}
                              disabled={busy || (surprise ? whatNextStage === "fullVideo" : whatNextStage !== "question")}
                              className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-black text-white disabled:opacity-40"
                            >
                              Reproducir vídeo completo
                            </button>}
                          </div>
                        )}
                        {isAlPieDeLaLetraTest(test.mechanicTitle) && activePhase === "solution" && (
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => void startKaraoke()}
                              disabled={busy || karaokeStage}
                              className="rounded-lg bg-[#E8BE50] px-4 py-2 text-xs font-black text-[#173F32] disabled:opacity-40"
                            >
                              {karaokeStage ? "Canción completa en curso" : "Iniciar canción completa"}
                            </button>
                            <span className="text-xs font-bold text-[#536859]">
                              TV muestra la frase y reproduce la canción completa.
                            </span>
                          </div>
                        )}
                        {activePhase === "test" && (isAltoElLapizTest(test.mechanicTitle) || isLaListaTest(test.mechanicTitle)) && (
                          <p className="mt-3 text-xs font-bold text-[#536859]">
                            {activeMode === "team" ? "Responde el anfitrión de cada equipo." : activeMode === "individual" ? "Responde cada participante." : "Las respuestas se dan en voz alta."}
                            {" "}{isLaListaTest(test.mechanicTitle) ? "Se pueden dar varias palabras." : "Una palabra por respuesta."}
                            {" "}{activeAnswerDeadline
                              ? `Tiempo disponible · ${formatAnswerDuration(roundDuration(test.mechanicId, test.duration))}.`
                              : "Sin límite de tiempo."}
                          </p>
                        )}
                        {surprise && silhouetteActive && activePhase === "answers" && pasitoClueIndex === 0 && (
                          <button type="button" disabled={busy} onClick={() => void showNextSilhouetteClue()}
                            className="mt-3 rounded-lg bg-[#E8BE50] px-4 py-2 text-sm font-black">
                            Mostrar imagen borrosa
                          </button>
                        )}
                        {isPasitoAPasitoTest(test.mechanicTitle) && activePhase === "test" && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#DCE9DF] p-3">
                            <p className="text-xs font-bold text-[#37664B]">
                              Pista {pasitoClueIndex + 1} de {surprise ? 4 : pasitoClues.length} · {pasitoPoints} {pasitoPoints === 1 ? "punto" : "puntos"} por acierto.
                            </p>
                            {coordinatedPasito && !surprise ? <p role="status" className="text-sm font-bold">
                              {pasitoStatus?.answered ?? 0}/{pasitoRoster?.length ?? roundContestants.length} {individualRound ? "participantes" : "equipos"} han respondido.
                            </p> : null}
                            <button
                              type="button"
                              onClick={() => void (coordinatedPasito ? closePasitoManually() : showNextPasitoClue())}
                              disabled={busy}
                              className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-black text-white disabled:opacity-40"
                            >
                              {coordinatedPasito ? "Cerrar pista y mostrar respuestas" : pasitoClueEndsRound ? "Mostrar solución" : "Siguiente pista"}
                            </button>
                          </div>
                        )}
                        {coordinatedPasito && activePhase === "answers" && pasitoReview && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#DCE9DF] p-3">
                            <p className="font-bold">Respuestas de la pista {pasitoClueIndex + 1} en TV</p>
                            <button type="button" onClick={() => void showNextPasitoClue()} disabled={busy}
                              className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">
                              {pasitoClueEndsRound ? "Mostrar solución" : "Siguiente pista"}
                            </button>
                          </div>
                        )}
                        {coordinatedPasito && activePhase === "solution" && pasitoWinners.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#DCE9DF] p-3">
                            <div>
                              <p className="font-bold">Aciertos en la pista {pasitoClueIndex + 1}</p>
                              <ul className="mt-1 text-sm font-bold">{pasitoWinners.map(({ answerId, name }) => <li key={answerId}>{name}</li>)}</ul>
                            </div>
                            <button type="button" onClick={() => void confirmPasitoWinners()} disabled={busy || pasitoAwarded}
                              className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">
                              {pasitoAwarded ? "Puntos confirmados" : `Confirmar +${pasitoWinners[0].points} ${pasitoWinners[0].points === 1 ? "punto" : "puntos"} por acierto`}
                            </button>
                          </div>
                        )}
                        {isCinemaTest(test.mechanicTitle) && activePhase === "test" && (
                          <p className="mt-3 text-xs font-bold text-[#536859]">
                            {cinemaPlaybackIndex < CINEMA_LETTERS.length
                              ? `Fragmento ${cinemaPlaybackIndex + 1} de ${CINEMA_LETTERS.length} · después se abre el turno de respuesta.`
                              : activeMode === "oral" ? "Ya se puede responder en voz alta." : "Ya se pueden enviar las respuestas A–G desde el móvil."}
                          </p>
                        )}
                        {!surprise && isImageGuessTest(test.mechanicTitle, test.mechanicId) && activePhase === "test" && (
                          <p className="mt-3 text-xs font-bold text-[#536859]">
                            Equipos que han respondido: {new Set(activeAnswers.map((answer) => answer.teamId).filter(Boolean)).size}/{teams.length}. La pantalla avanzará sola cuando todos contesten.
                          </p>
                        )}
                        {isImageGuessTest(test.mechanicTitle, test.mechanicId) && activePhase === "answers" && (
                          <p className="mt-3 text-xs font-bold text-[#536859]">
                            Mostrando respuesta {Math.min(answerRevealIndex, orderedTeamAnswers.length)} de {orderedTeamAnswers.length}. {surprise ? "Pulsa «Solución» para revelar." : "Después se revelará la solución."}
                          </p>
                        )}
                        {isOrderingTest(test.mechanicTitle, test.mechanicId) && activePhase === "answers" && (
                          <p className="mt-3 text-xs font-bold text-[#536859]">
                            Mostrando las combinaciones enviadas. Pulsa «Solución» para revelar el orden correcto.
                          </p>
                        )}
                        {isOrderingTest(test.mechanicTitle, test.mechanicId) && activePhase === "test" && (
                          <p className="mt-3 text-xs font-bold text-[#536859]">
                            {orderingPlaybackIndex < orderingLetters.length
                              ? `Reproduciendo fragmento ${orderingLetters[orderingPlaybackIndex]} (${orderingPlaybackIndex + 1} de ${orderingLetters.length}); cada vídeo dura unos 20 segundos.`
                              : "Ya se han mostrado todos los fragmentos. TV mantiene los cinco en pantalla para recordarlos mientras responden."}
                          </p>
                        )}
                      </div>
                    )}
                    {activeTestId === test.id && !["drawing_telephone", "last_standing"].includes(test.mechanicId) && answerPanel}
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-3xl bg-white/80 p-6">
              <h2 className="text-xl font-black">Participantes</h2>
              <p className="mt-1 text-xs text-[#536859]">{participants.length} personas en la sesión.</p>
              <div className="mt-4 space-y-2">
                {participants.map((participant) => (
                  <div key={participant.id} className="flex items-center justify-between rounded-xl bg-[#F6EEDC] px-3 py-3 text-sm">
                    <span className="font-bold">{participant.displayName}</span>
                    <span className={`text-[10px] font-black uppercase ${participant.connected ? "text-[#37664B]" : "text-[#9B4E3D]"}`}>
                      {participant.connected ? "Conectado" : "Desconectado"}
                    </span>
                  </div>
                ))}
                {participants.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#536859]">Todavía no hay participantes.</p>}
              </div>
            </section>

          </div>
        )}

        {(message || error) && (
          <p role={error ? "alert" : "status"} className={`mt-5 max-w-xl rounded-xl p-3 text-xs font-bold ${!error ? "bg-[#DCE9DF] text-[#37664B]" : "bg-[#FBE5DF] text-[#9B4E3D]"}`}>
            {error || message}
          </p>
        )}
      </div>
    </main>
  );
}
