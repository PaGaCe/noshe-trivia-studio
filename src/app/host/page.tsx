"use client";

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  isImageGuessTest,
  isCompleteLetterSequence,
  isMovieEmojiTest,
  isOrderingTest,
  isMobilePilotOption,
  MOBILE_PILOT_QUESTION,
  MOBILE_PILOT_TEST_ID,
  ORDERING_CLIP_DURATION_MS,
  orderingLetters,
  readOrderingItems,
  readTestPoints,
} from "@/lib/domain";
import type { MobilePilotOption, MobilePilotResponse, OrderingVideo } from "@/lib/domain";

type HostTest = {
  id: string;
  name: string;
  type: string;
  order: number;
  mediaUrl: string;
  mediaName: string;
  mediaType: string;
  description: string;
  points: number;
  content: string;
  solution: string;
  logoMysteryImageUrl: string;
  logoMysteryImageName: string;
  logoSolutionImageUrl: string;
  logoSolutionImageName: string;
  participationMode: string;
  orderingItems: OrderingVideo[];
};

function participationModeLabel(mode: string) {
  if (mode === "team") return "Por equipos";
  if (mode === "individual") return "Individual";
  if (mode === "oral") return "Oral / manual";
  return "";
}

type SessionState = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "answers" | "solution";

type HostTeam = {
  id: string;
  name: string;
  score: number;
  captainUid: string;
  captainName: string;
};
type HostParticipant = { id: string; displayName: string; teamId: string | null; connected: boolean };
type HostAnswer = { id: string; testId: string; value: string; authUid: string; teamId: string | null; reviewed: boolean; submittedAt: number };

const MOBILE_PILOT_CORRECT_OPTION: MobilePilotOption = "B";

function mobilePilotDataForPhase(
  phase: Phase,
  responses: MobilePilotResponse[] = [],
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    name: MOBILE_PILOT_QUESTION,
    type: "Pregunta piloto",
    points: 1,
    content: "",
    participationMode: "team",
    isMobilePilot: true,
  };

  if (phase === "solution") {
    data.solution = MOBILE_PILOT_CORRECT_OPTION;
    data.pilotCorrectOption = MOBILE_PILOT_CORRECT_OPTION;
    data.pilotResponses = responses;
  }

  return data;
}

function canActivateTest(test: HostTest) {
  return !(
    (isImageGuessTest(test.name) &&
      (!test.logoMysteryImageUrl ||
        !test.logoSolutionImageUrl ||
        !test.solution.trim())) ||
    (isOrderingTest(test.name) &&
      (test.orderingItems.some((item) => !item.mediaUrl) ||
        !isCompleteLetterSequence(test.solution)))
  );
}

function publicTestForPhase(test: HostTest, phase: Phase) {
  const movieEmojiTest = isMovieEmojiTest(test.name);
  const orderingTest = isOrderingTest(test.name);
  const publicTest = {
    name: test.name,
    type: test.type,
    description: test.description,
    points: test.points,
    content: test.content,
    participationMode:
      isImageGuessTest(test.name) || orderingTest
        ? "team"
        : test.participationMode,
    isImageGuess: isImageGuessTest(test.name),
    ...(isImageGuessTest(test.name) || orderingTest
      ? {}
      : !movieEmojiTest || phase === "solution"
        ? {
          mediaUrl: test.mediaUrl,
          mediaName: test.mediaName,
          mediaType: test.mediaType,
        }
        : {}),
    ...(orderingTest && phase === "test"
      ? { orderingItems: test.orderingItems }
      : {}),
    logoMysteryImageUrl: test.logoMysteryImageUrl,
    logoMysteryImageName: test.logoMysteryImageName,
  };
  return phase === "solution"
    ? {
        ...publicTest,
        solution: test.solution,
        logoSolutionImageUrl: test.logoSolutionImageUrl,
        logoSolutionImageName: test.logoSolutionImageName,
      }
    : publicTest;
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
  const [userId, setUserId] = useState("");
  const [sessionCode, setSessionCode] = useState("");
  const [autoSessionCode, setAutoSessionCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [showJoinQr, setShowJoinQr] = useState(false);
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(false);
  const [pilotCompleted, setPilotCompleted] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<SessionState>("waiting");
  const [activeTestId, setActiveTestId] = useState("");
  const [activePhase, setActivePhase] = useState<Phase | null>(null);
  const [answerRevealIndex, setAnswerRevealIndex] = useState(0);
  const [orderingPlaybackIndex, setOrderingPlaybackIndex] = useState(0);
  const [orderingPlaybackStartedAt, setOrderingPlaybackStartedAt] = useState(0);
  const [tests, setTests] = useState<HostTest[]>([]);
  const [teams, setTeams] = useState<HostTeam[]>([]);
  const [participants, setParticipants] = useState<HostParticipant[]>([]);
  const [answers, setAnswers] = useState<HostAnswer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const autoAnswersStartedRef = useRef("");
  const autoLoadSessionRef = useRef("");

  const activeTest = tests.find((test) => test.id === activeTestId);
  const isPilotActive = activeTestId === MOBILE_PILOT_TEST_ID;
  const activeAnswers = useMemo(
    () => answers.filter((answer) => answer.testId === activeTestId),
    [answers, activeTestId],
  );
  const orderedTeamAnswers = useMemo(
    () => uniqueTeamAnswers(activeAnswers),
    [activeAnswers],
  );
  const mobilePilotResponses = useMemo(
    () =>
      orderedTeamAnswers.flatMap((answer) => {
        if (!answer.teamId || !isMobilePilotOption(answer.value)) return [];
        return [{
          teamId: answer.teamId,
          teamName: teams.find((team) => team.id === answer.teamId)?.name || "Equipo",
          option: answer.value,
        }];
      }),
    [orderedTeamAnswers, teams],
  );
  const firstTest = tests[0];
  const reviewPointOptions = [
    ...new Set([0, 1, 2, 5, activeTest?.points ?? 1]),
  ];
  const quickScoreOptions = [
    ...new Set([1, 2, 5, 10, activeTest?.points ?? 1]),
  ];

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
      (snapshot) =>
        setParticipants(
          snapshot.docs.map((participant) => ({
            id: participant.id,
            displayName: participant.data().displayName || "Participante",
            teamId: participant.data().teamId || null,
            connected: participant.data().connected !== false,
          })),
        ),
      () => setError("No se pudieron cargar los participantes."),
    );
    const unsubscribeAnswers = onSnapshot(
      collection(db, "sessions", sessionId, "answers"),
      (snapshot) =>
        setAnswers(
          snapshot.docs.map((answer) => ({
            id: answer.id,
            value: answer.data().value || "",
            testId: answer.data().testId || "",
            authUid: answer.data().authUid || "",
            teamId: answer.data().teamId || null,
            reviewed: answer.data().reviewed === true,
            submittedAt: answer.data().submittedAt?.toMillis?.() || 0,
          })),
        ),
      () => setError("No se pudieron cargar las respuestas."),
    );

    return () => {
      unsubscribeTeams();
      unsubscribeParticipants();
      unsubscribeAnswers();
    };
  }, [sessionId]);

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
      const [testSnapshot, contestSnapshot] = await Promise.all([
        getDocs(collection(db, "contests", session.contestId, "tests")),
        getDoc(doc(db, "contests", session.contestId)),
      ]);
      const contestName = session.contestName || contestSnapshot.data()?.name || "";
      if (!session.contestName && contestName) {
        await updateDoc(doc(db, "sessions", sessionDocument.id), { contestName });
      }

      setSessionId(sessionDocument.id);
      setSessionCode(code);
      setSessionStatus(session.status);
      setShowJoinQr(session.showJoinQr === true);
      setShowWelcomeScreen(session.showWelcomeScreen === true);
      setPilotCompleted(
        session.pilotCompleted === true ||
          Boolean(session.activeTestId && session.activeTestId !== MOBILE_PILOT_TEST_ID),
      );
      setActiveTestId(session.activeTestId || "");
      setActivePhase(session.activePhase || null);
      setAnswerRevealIndex(Number(session.answerRevealIndex) || 0);
      setOrderingPlaybackIndex(Number(session.orderingPlaybackIndex) || 0);
      setOrderingPlaybackStartedAt(Number(session.orderingPlaybackStartedAt) || 0);
      autoAnswersStartedRef.current = "";
      setTests(
        testSnapshot.docs
          .map((testDocument) => ({
            id: testDocument.id,
            name: testDocument.data().name || "Prueba sin nombre",
            type: testDocument.data().type || "",
            order: testDocument.data().order ?? 0,
            mediaUrl: testDocument.data().mediaUrl || "",
            mediaName: testDocument.data().mediaName || "",
            mediaType: testDocument.data().mediaType || "",
            description: testDocument.data().description || "",
            points: readTestPoints(testDocument.data().points),
            content: testDocument.data().content || "",
            solution: testDocument.data().solution || "",
            logoMysteryImageUrl: testDocument.data().logoMysteryImageUrl || "",
            logoMysteryImageName: testDocument.data().logoMysteryImageName || "",
            logoSolutionImageUrl: testDocument.data().logoSolutionImageUrl || "",
            logoSolutionImageName: testDocument.data().logoSolutionImageName || "",
            participationMode: testDocument.data().participationMode || "",
            orderingItems: readOrderingItems(testDocument.data().orderingItems),
          }))
          .sort((first, second) => first.order - second.order),
      );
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
    showWelcomeScreen?: boolean;
    pilotCompleted?: boolean;
    activeTestId?: string | null;
    activePhase?: Phase | null;
    activeTestData?: Record<string, unknown>;
    answerRevealIndex?: number;
    orderingPlaybackIndex?: number;
    orderingPlaybackStartedAt?: number;
  }) => {
    if (!sessionId) return;

    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(db, "sessions", sessionId), {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      if (updates.status) setSessionStatus(updates.status);
      if (updates.showJoinQr !== undefined) setShowJoinQr(updates.showJoinQr);
      if (updates.showWelcomeScreen !== undefined) setShowWelcomeScreen(updates.showWelcomeScreen);
      if (updates.pilotCompleted !== undefined) setPilotCompleted(updates.pilotCompleted);
      if (updates.activeTestId !== undefined) setActiveTestId(updates.activeTestId || "");
      if (updates.activePhase !== undefined) setActivePhase(updates.activePhase);
      if (updates.answerRevealIndex !== undefined) setAnswerRevealIndex(updates.answerRevealIndex);
      if (updates.orderingPlaybackIndex !== undefined) setOrderingPlaybackIndex(updates.orderingPlaybackIndex);
      if (updates.orderingPlaybackStartedAt !== undefined) setOrderingPlaybackStartedAt(updates.orderingPlaybackStartedAt);
      if (updates.activeTestId !== undefined || updates.activePhase === "introduction") {
        autoAnswersStartedRef.current = "";
      }
    } catch (updateError) {
      console.error(updateError);
      setError("No se pudo actualizar la sesión.");
    } finally {
      setBusy(false);
    }
  }, [sessionId]);

  const changePhase = useCallback(async (phase: Phase) => {
    if (activeTestId === MOBILE_PILOT_TEST_ID) {
      await updateSession({
        status: "live",
        activePhase: phase,
        activeTestData: mobilePilotDataForPhase(phase, mobilePilotResponses),
        ...(phase === "answers" ? { answerRevealIndex: 0 } : {}),
      });
      return;
    }

    const test = tests.find((item) => item.id === activeTestId);
    if (!test) return;
    await updateSession({
      status: "live",
      activePhase: phase,
      activeTestData: publicTestForPhase(test, phase),
      ...(phase === "test" && isOrderingTest(test.name)
        ? {
          orderingPlaybackIndex: 0,
          orderingPlaybackStartedAt: Date.now(),
        }
        : {}),
      ...(phase === "answers" ? { answerRevealIndex: 0 } : {}),
    });
  }, [activeTestId, mobilePilotResponses, tests, updateSession]);

  async function activateTest(test: HostTest, completingPilot = false) {
    if (!pilotCompleted && !completingPilot) return;
    if (teams.length === 0 || teams.some((team) => !team.captainUid)) {
      setError("Cada equipo debe tener un anfitrión asignado antes de empezar.");
      return;
    }
    await updateSession({
      status: "live",
      pilotCompleted: true,
      showWelcomeScreen: false,
      activeTestId: test.id,
      activePhase: "introduction",
      activeTestData: publicTestForPhase(test, "introduction"),
      answerRevealIndex: 0,
      orderingPlaybackIndex: 0,
      orderingPlaybackStartedAt: 0,
    });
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
    if (!canActivateTest(firstTest)) {
      setError("Configura la primera prueba antes de empezar el concurso.");
      return;
    }
    void activateTest(firstTest, true);
  }

  function startMobilePilot() {
    if (teams.length === 0 || teams.some((team) => !team.captainUid)) {
      setError("Cada equipo debe elegir a su anfitrión antes de empezar la pregunta piloto.");
      return;
    }

    void updateSession({
      status: "live",
      pilotCompleted: false,
      showWelcomeScreen: false,
      activeTestId: MOBILE_PILOT_TEST_ID,
      activePhase: "test",
      activeTestData: mobilePilotDataForPhase("test"),
      answerRevealIndex: 0,
    });
  }

  useEffect(() => {
    if (
      !sessionId ||
      activePhase !== "test" ||
      (!isPilotActive && (!activeTest || !isImageGuessTest(activeTest.name))) ||
      teams.length === 0
    ) return;

    const answeredTeams = new Set(activeAnswers.map((answer) => answer.teamId).filter(Boolean));
    if (!teams.every((team) => answeredTeams.has(team.id))) return;

    const transitionKey = `${sessionId}:${activeTestId}`;
    if (autoAnswersStartedRef.current === transitionKey) return;
    autoAnswersStartedRef.current = transitionKey;
    void changePhase("answers");
  }, [sessionId, activePhase, activeTest, activeTestId, isPilotActive, teams, activeAnswers, changePhase]);

  useEffect(() => {
    if (
      !isOrderingTest(activeTest?.name || "") ||
      activePhase !== "test" ||
      orderingPlaybackStartedAt === 0 ||
      orderingPlaybackIndex >= orderingLetters.length
    ) return;

    const timer = window.setInterval(() => {
      const elapsedIndex = Math.min(
        orderingLetters.length,
        Math.floor((Date.now() - orderingPlaybackStartedAt) / ORDERING_CLIP_DURATION_MS),
      );
      if (elapsedIndex > orderingPlaybackIndex) {
        void updateSession({ orderingPlaybackIndex: elapsedIndex });
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [activeTest, activePhase, orderingPlaybackIndex, orderingPlaybackStartedAt, updateSession]);

  useEffect(() => {
    if (
      !sessionId ||
      activePhase !== "answers" ||
      (!isPilotActive && (!activeTest || !isImageGuessTest(activeTest.name))) ||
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
  }, [sessionId, activePhase, activeTest, isPilotActive, orderedTeamAnswers.length, answerRevealIndex, changePhase, updateSession]);

  async function assignPoints(teamId: string, points: number) {
    if (isPilotActive) {
      setError("La pregunta piloto no puntúa.");
      return;
    }
    if (!sessionId || !userId) return;

    setBusy(true);
    setError("");
    try {
      await addDoc(collection(db, "sessions", sessionId, "scores"), {
        sessionId,
        teamId,
        testId: activeTestId || null,
        points,
        note: "Asignación manual del presentador",
        assignedBy: userId,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "sessions", sessionId, "teams", teamId), {
        score: increment(points),
      });
    } catch (scoreError) {
      console.error(scoreError);
      setError("No se pudieron asignar los puntos.");
    } finally {
      setBusy(false);
    }
  }

  async function reviewAnswer(answer: HostAnswer, points: number) {
    if (isPilotActive) {
      setError("La pregunta piloto no puntúa.");
      return;
    }
    if (!sessionId) return;
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await updateDoc(doc(db, "sessions", sessionId, "answers", answer.id), {
        reviewed: true,
        awardedPoints: points,
      });
      if (answer.teamId && points !== 0) {
        await assignPoints(answer.teamId, points);
      }
    } catch (reviewError) {
      console.error(reviewError);
      setError("No se pudo revisar la respuesta.");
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

  return (
    <main className="min-h-screen bg-[#F6EEDC] px-5 py-8 text-[#173F32] md:px-10">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-black uppercase tracking-widest text-[#829487]">¡Noshe de Trivia! / Host</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black md:text-4xl">Control del presentador</h1>
            <p className="mt-2 text-sm text-[#718176]">Activa pruebas y avanza entre sus fases.</p>
          </div>
          {!userId && (
            <button onClick={enterGoogle} className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black">
              Entrar con Google
            </button>
          )}
        </div>

        {!sessionId ? (
          <form onSubmit={(event) => void loadSession(undefined, event)} className="mt-8 max-w-md rounded-3xl bg-white/80 p-6 shadow-lg">
            <label className="block text-xs font-black uppercase tracking-wider text-[#829487]">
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
          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
            <section className="rounded-3xl bg-[#173F32] p-6 text-[#F6EEDC]">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">Sesión {sessionCode}</p>
              <h2 className="mt-2 text-3xl font-black">
                {sessionStatus === "waiting"
                  ? showWelcomeScreen ? "Bienvenida en TV" : "Esperando jugadores"
                  : sessionStatus === "live" ? "En directo" : "Finalizada"}
              </h2>
              <p className="mt-2 text-sm text-[#D7E1D8]">{tests.length} pruebas disponibles.</p>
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
                {sessionStatus === "waiting" && (
                  <button
                    onClick={() => updateSession({ showWelcomeScreen: !showWelcomeScreen })}
                    disabled={busy}
                    aria-pressed={showWelcomeScreen}
                    className={`rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-40 ${
                      showWelcomeScreen
                        ? "bg-[#E8BE50] text-[#173F32]"
                        : "border border-white/20 hover:bg-white/10"
                    }`}
                  >
                    {showWelcomeScreen ? "Volver a sala de espera" : "Mostrar bienvenida en TV"}
                  </button>
                )}
                <button
                  onClick={() => updateSession({
                    status: "finished",
                    showWelcomeScreen: false,
                    activeTestId: null,
                    activePhase: null,
                    activeTestData: {},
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

            <section className="rounded-3xl bg-white/80 p-6">
              <h2 className="text-xl font-black">Pruebas</h2>
              {!pilotCompleted && !isPilotActive && (
                <div className="mt-4 rounded-2xl border border-[#E8BE50] bg-[#F7EBCB] p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-[#96732D]">Antes de empezar</p>
                  <h3 className="mt-1 font-black">Pregunta piloto · no puntúa</h3>
                  <p className="mt-1 text-sm text-[#718176]">
                    Practicad cómo responder desde el móvil. Solo el anfitrión elegido por cada equipo podrá contestar.
                  </p>
                  <button
                    type="button"
                    onClick={startMobilePilot}
                    disabled={busy || teams.length === 0 || teams.some((team) => !team.captainUid)}
                    className="mt-3 rounded-xl bg-[#173F32] px-4 py-3 text-sm font-black text-white disabled:opacity-40"
                  >
                    Empezar pregunta piloto
                  </button>
                  {(teams.length === 0 || teams.some((team) => !team.captainUid)) && (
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
                      <p className="text-xs font-black uppercase tracking-wider text-[#96732D]">Práctica · no puntúa</p>
                      <h3 className="mt-1 font-black">{MOBILE_PILOT_QUESTION}</h3>
                      <p className="mt-1 text-sm text-[#718176]">
                        {new Set(activeAnswers.map((answer) => answer.teamId).filter(Boolean)).size}/{teams.length} equipos han respondido.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startTestsAfterPilot}
                      disabled={busy || activePhase !== "solution" || !firstTest || !canActivateTest(firstTest)}
                      className="rounded-xl bg-[#173F32] px-4 py-3 text-sm font-black text-white disabled:opacity-40"
                    >
                      Empezar pruebas
                    </button>
                  </div>
                  {!firstTest && <p className="mt-3 text-xs font-bold text-[#9B4E3D]">Añade una prueba al concurso para poder continuar.</p>}
                  {firstTest && !canActivateTest(firstTest) && (
                    <p className="mt-3 text-xs font-bold text-[#9B4E3D]">Configura la primera prueba antes de empezar el concurso.</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(["test", "answers", "solution"] as Phase[]).map((phase) => (
                      <button
                        key={phase}
                        type="button"
                        onClick={() => void changePhase(phase)}
                        disabled={busy}
                        className={`rounded-lg px-3 py-2 text-xs font-bold ${activePhase === phase ? "bg-[#E8BE50] text-[#173F32]" : "bg-white text-[#718176]"}`}
                      >
                        {phase === "test" ? "Pregunta" : phase === "answers" ? "Respuestas" : "Solución"}
                      </button>
                    ))}
                    {activePhase === "answers" && (
                      <span className="self-center text-xs font-bold text-[#718176]">
                        Mostrando respuesta {Math.min(answerRevealIndex, orderedTeamAnswers.length)} de {orderedTeamAnswers.length}.
                      </span>
                    )}
                    {activePhase === "solution" && (
                      <span className="self-center text-xs font-black text-[#37664B]">Respuesta correcta: B</span>
                    )}
                  </div>
                </div>
              )}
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
                        <p className="text-[10px] font-black uppercase tracking-wider text-[#829487]">Prueba {index + 1}</p>
                        <h3 className="mt-1 font-black">{test.name}</h3>
                        <p className="mt-1 text-xs text-[#829487]">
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
                        disabled={busy || !pilotCompleted || !canActivateTest(test)}
                        className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white disabled:opacity-40"
                      >
                        {!pilotCompleted ? "Tras la piloto" : "Activar"}
                      </button>
                    </div>
                    {test.mediaUrl && (
                      <div className="mt-4 overflow-hidden rounded-xl bg-[#F1EBDD] p-2">
                        {test.mediaType.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={test.mediaUrl} alt={test.mediaName || "Recurso de la prueba"} className="max-h-40 w-full rounded-lg object-contain" />
                        ) : test.mediaType.startsWith("audio/") ? (
                          <audio controls className="w-full" src={test.mediaUrl} />
                        ) : (
                          <video controls className="max-h-40 w-full rounded-lg" src={test.mediaUrl} />
                        )}
                        {test.mediaName && <p className="mt-2 truncate px-1 text-xs text-[#829487]">{test.mediaName}</p>}
                      </div>
                    )}
                    {isImageGuessTest(test.name) && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {[
                          { label: "Imagen por descubrir", url: test.logoMysteryImageUrl },
                          { label: "Imagen de solución", url: test.logoSolutionImageUrl },
                        ].map((image) => (
                          <div key={image.label} className="rounded-xl bg-[#F1EBDD] p-3">
                            <p className="mb-2 text-xs font-bold">{image.label}</p>
                            {image.url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={image.url} alt={image.label} className="h-28 w-full rounded-lg object-contain" />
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
                    {activeTestId === test.id && (
                      <div className="mt-4 border-t border-[#173F32]/10 pt-3">
                        <div className="flex flex-wrap gap-2">
                        {(["introduction", "test", ...(isImageGuessTest(test.name) || isOrderingTest(test.name) ? ["answers" as const] : []), "solution"] as Phase[]).map((phase) => (
                          <button
                            key={phase}
                            onClick={() => void changePhase(phase)}
                            disabled={busy}
                            className={`rounded-lg px-3 py-2 text-xs font-bold ${activePhase === phase ? "bg-[#E8BE50] text-[#173F32]" : "bg-white text-[#718176]"}`}
                          >
                            {phase === "introduction" ? "Introducción" : phase === "test" ? "Prueba" : phase === "answers" ? "Respuestas" : "Solución"}
                          </button>
                        ))}
                        </div>
                        {isImageGuessTest(test.name) && activePhase === "test" && (
                          <p className="mt-3 text-xs font-bold text-[#718176]">
                            Equipos que han respondido: {new Set(activeAnswers.map((answer) => answer.teamId).filter(Boolean)).size}/{teams.length}. La pantalla avanzará sola cuando todos contesten.
                          </p>
                        )}
                        {isImageGuessTest(test.name) && activePhase === "answers" && (
                          <p className="mt-3 text-xs font-bold text-[#718176]">
                            Mostrando respuesta {Math.min(answerRevealIndex, orderedTeamAnswers.length)} de {orderedTeamAnswers.length}; después se revelará la solución.
                          </p>
                        )}
                        {isOrderingTest(test.name) && activePhase === "answers" && (
                          <p className="mt-3 text-xs font-bold text-[#718176]">
                            Mostrando las combinaciones enviadas. Pulsa «Solución» para revelar el orden correcto.
                          </p>
                        )}
                        {isOrderingTest(test.name) && activePhase === "test" && (
                          <p className="mt-3 text-xs font-bold text-[#718176]">
                            {orderingPlaybackIndex < orderingLetters.length
                              ? `Reproduciendo fragmento ${orderingLetters[orderingPlaybackIndex]} (${orderingPlaybackIndex + 1} de ${orderingLetters.length}); cada vídeo dura unos 20 segundos.`
                              : "Ya se han mostrado todos los fragmentos. TV mantiene los cinco en pantalla para recordarlos mientras responden."}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-3xl bg-white/80 p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black">Marcador</h2>
                    <p className="mt-1 text-xs text-[#829487]">
                      {isPilotActive ? "La pregunta piloto no suma puntos." : "Asigna puntos manualmente al equipo seleccionado."}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#DCE9DF] px-3 py-1 text-xs font-black text-[#37664B]">{teams.length} equipos</span>
                </div>
                <div className="mt-4 space-y-3">
                  {teams.map((team) => (
                    <div key={team.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#173F32]/10 p-4">
                      <div>
                        <h3 className="font-black">{team.name}</h3>
                        {team.captainName && <p className="mt-1 text-xs text-[#829487]">Anfitrión: {team.captainName}</p>}
                        <p className="mt-1 text-2xl font-black text-[#E77D62]">{team.score} <span className="text-xs text-[#829487]">puntos</span></p>
                      </div>
                      {!isPilotActive && <div className="flex gap-2">
                        {quickScoreOptions.map((points) => (
                          <button key={points} onClick={() => assignPoints(team.id, points)} disabled={busy} className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                            +{points}
                          </button>
                        ))}
                      </div>}
                    </div>
                  ))}
                  {teams.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#829487]">Todavía no hay equipos conectados.</p>}
                </div>
              </section>

              <section className="rounded-3xl bg-white/80 p-6">
                <h2 className="text-xl font-black">Participantes</h2>
                <p className="mt-1 text-xs text-[#829487]">{participants.length} personas en la sesión.</p>
                <div className="mt-4 space-y-2">
                  {participants.map((participant) => (
                    <div key={participant.id} className="flex items-center justify-between rounded-xl bg-[#F6EEDC] px-3 py-3 text-sm">
                      <span className="font-bold">{participant.displayName}</span>
                      <span className={`text-[10px] font-black uppercase ${participant.connected ? "text-[#37664B]" : "text-[#9B4E3D]"}`}>
                        {participant.connected ? "Conectado" : "Desconectado"}
                      </span>
                    </div>
                  ))}
                  {participants.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#829487]">Todavía no hay participantes.</p>}
                </div>
              </section>
            </div>
            <section className="mt-5 rounded-3xl bg-white/80 p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">{isPilotActive ? "Respuestas de la pregunta piloto" : "Respuestas recibidas"}</h2>
                  <p className="mt-1 text-xs text-[#829487]">
                  {isPilotActive
                    ? "Respuestas de práctica; no se asignan puntos."
                    : <>Revisa las respuestas y asigna puntos al equipo. Valor de esta prueba: {activeTest?.points ?? 1}{" "}{(activeTest?.points ?? 1) === 1 ? "punto" : "puntos"}.</>}
                  </p>
                </div>
                <span className="rounded-full bg-[#F7EBCB] px-3 py-1 text-xs font-black text-[#96732D]">{activeAnswers.length} respuestas</span>
              </div>
              <div className="mt-4 space-y-3">
                {activeAnswers.map((answer) => (
                  <div key={answer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#173F32]/10 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{answer.value}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-[#829487]">
                        {answer.teamId ? teams.find((team) => team.id === answer.teamId)?.name || "Equipo" : "Individual"}
                        {answer.reviewed ? " · Revisada" : " · Pendiente"}
                      </p>
                    </div>
                    {!isPilotActive && !answer.reviewed && (
                      <div className="flex gap-2">
                        {reviewPointOptions.map((points) => (
                          <button key={points} onClick={() => reviewAnswer(answer, points)} disabled={busy} className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                            {points === 0 ? "No" : `+${points}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {activeAnswers.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#829487]">Todavía no hay respuestas para esta prueba.</p>}
              </div>
            </section>
          </div>
        )}

        {(message || error) && (
          <p role={error ? "alert" : "status"} className={`mt-5 max-w-xl rounded-xl p-3 text-xs font-bold ${message ? "bg-[#DCE9DF] text-[#37664B]" : "bg-[#FBE5DF] text-[#9B4E3D]"}`}>
            {message || error}
          </p>
        )}
      </div>
    </main>
  );
}
