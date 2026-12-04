import { collection, doc, getDocsFromServer, increment, onSnapshot, query, runTransaction, serverTimestamp, Timestamp, where } from "firebase/firestore";
import { useCallback, useEffect, useState } from "react";
import { AUCTION_CHALLENGE_MS, firstCodeTeam, rankAdvancedRound, roundBids, type AdvancedState, type RoundResponse, type RoundTeam } from "@/lib/advanced-rounds";
import { readTimestampMillis, type LivePhase, type TestMechanicId } from "@/lib/domain";
import { db } from "@/lib/firebase";
import { TurnCountdown } from "./PerformanceStage";

const button = "rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40";

type Props = {
  sessionId: string; testId: string; kind: TestMechanicId; phase: LivePhase; state: AdvancedState;
  solution: string; points: number; teams: RoundTeam[]; answers: RoundResponse[]; deadline: number;
  changePhase: (phase: LivePhase) => Promise<void>;
};

async function serverAnswers(sessionId: string, testId: string): Promise<RoundResponse[]> {
  const snapshot = await getDocsFromServer(query(collection(db, "sessions", sessionId, "answers"), where("testId", "==", testId)));
  return snapshot.docs.map((response) => {
    const data = response.data();
    return { teamId: typeof data.teamId === "string" ? data.teamId : null, value: typeof data.value === "string" ? data.value : "", submittedAt: readTimestampMillis(data.submittedAt) };
  });
}

export function AdvancedRoundHost({ sessionId, testId, kind, phase, state, solution, points, teams, answers, deadline, changePhase }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [potatoDeadline, setPotatoDeadline] = useState(0);
  const stateStatus = state.status;
  const codeSolved = kind === "secret_code" && Boolean(firstCodeTeam(solution, answers));

  useEffect(() => {
    if (kind !== "hot_potato" || phase !== "test" || stateStatus !== "running") return;
    return onSnapshot(doc(db, "sessions", sessionId, "scores", "potato-" + testId),
      (snapshot) => setPotatoDeadline(readTimestampMillis(snapshot.data()?.endsAt)),
      () => setError("No se pudo recuperar el temporizador de la patata."));
  }, [kind, phase, sessionId, stateStatus, testId]);

  const advance = useCallback(async (action: "start" | "pass" | "expire" | "close" | "challenge" | "count" | "lost") => {
    const sessionRef = doc(db, "sessions", sessionId);
    const potatoRef = doc(sessionRef, "scores", "potato-" + testId);
    setBusy(true);
    setError("");
    try {
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        if (session?.activePhase !== "test" || session.activeTestId !== testId) throw new Error("La prueba ya ha cambiado.");
        const current: AdvancedState = session.activeTestData?.advanced ?? {};
        if (kind === "hot_potato" && action === "start" && current.status === "ready") {
          const teamIds = teams.map(({ id }) => id);
          if (teamIds.length < 2) throw new Error("Se necesitan al menos dos equipos.");
          transaction.set(potatoRef, { endsAt: Timestamp.fromMillis(Date.now() + 25_000 + Math.floor(Math.random() * 25_001)) });
          transaction.update(sessionRef, { "activeTestData.advanced": { status: "running", teamIds, turn: 0, passed: 0, teamId: teamIds[0] } });
        } else if (kind === "hot_potato" && current.status === "running" && (action === "pass" || action === "expire")) {
          const end = readTimestampMillis((await transaction.get(potatoRef)).data()?.endsAt);
          if (!end || !current.teamIds?.length) throw new Error("El temporizador no está disponible.");
          if (Date.now() >= end) {
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, status: "done" } });
          } else if (action === "pass" && current.passed === state.passed) {
            const turn = ((current.turn ?? 0) + 1) % current.teamIds.length;
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, turn, passed: (current.passed ?? 0) + 1, teamId: current.teamIds[turn] } });
          }
        } else if (kind === "auction" && action === "close" && current.status === "ready") {
          transaction.update(sessionRef, { "activeTestData.advanced.status": "closed" });
        } else if (kind === "auction" && action === "challenge" && current.status === "awarded") {
          transaction.update(sessionRef, { "activeTestData.advanced": { ...current, status: "challenge", hits: 0, endsAt: Date.now() + AUCTION_CHALLENGE_MS } });
        } else if (kind === "auction" && current.status === "challenge") {
          if (action === "lost" || !current.endsAt || Date.now() >= current.endsAt) {
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, status: "done", outcome: "lost" } });
          } else if (action === "count" && current.hits === state.hits) {
            const hits = (current.hits ?? 0) + 1;
            const complete = hits >= (current.bids?.[0]?.bid ?? Infinity);
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, hits, ...(complete ? { status: "done", outcome: "won" } : {}) } });
          }
        }
      });
      if (kind === "auction" && action === "close") {
        const bids = roundBids(teams, await serverAnswers(sessionId, testId));
        await runTransaction(db, async (transaction) => {
          const session = (await transaction.get(sessionRef)).data();
          if (session?.activeTestId !== testId || session.activePhase !== "test" || session.activeTestData?.advanced?.status !== "closed") return;
          transaction.update(sessionRef, { "activeTestData.advanced": { status: bids.length ? "awarded" : "done", bids, teamId: bids[0]?.teamId ?? "" } });
        });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo actualizar la prueba.");
    } finally { setBusy(false); }
  }, [kind, sessionId, state.hits, state.passed, teams, testId]);

  useEffect(() => {
    if (kind !== "hot_potato" || phase !== "test" || stateStatus !== "running" || !potatoDeadline) return;
    const timeout = window.setTimeout(() => void advance("expire"), Math.max(0, potatoDeadline - Date.now()) + 40);
    return () => window.clearTimeout(timeout);
  }, [advance, kind, phase, potatoDeadline, stateStatus]);

  const auctionDeadline = state.endsAt;
  useEffect(() => {
    if (kind !== "auction" || phase !== "test" || stateStatus !== "challenge" || !auctionDeadline) return;
    const timeout = window.setTimeout(() => void advance("expire"), Math.max(0, auctionDeadline - Date.now()) + 40);
    return () => window.clearTimeout(timeout);
  }, [advance, auctionDeadline, kind, phase, stateStatus]);

  useEffect(() => {
    if (kind !== "secret_code" || phase !== "test" || !deadline) return;
    const timeout = window.setTimeout(() => void changePhase("solution"), codeSolved ? 0 : Math.max(0, deadline - Date.now()) + 40);
    return () => window.clearTimeout(timeout);
  }, [changePhase, codeSolved, deadline, kind, phase]);

  const publish = useCallback(async (applyPoints = false) => {
    const sessionRef = doc(db, "sessions", sessionId);
    const award = doc(sessionRef, "scores", "advanced-" + testId);
    setBusy(true);
    setError("");
    try {
      const responses = await serverAnswers(sessionId, testId);
      await runTransaction(db, async (transaction) => {
        const [sessionSnapshot, awardSnapshot] = await Promise.all([transaction.get(sessionRef), transaction.get(award)]);
        const session = sessionSnapshot.data();
        if (session?.activePhase !== "solution" || session.activeTestId !== testId) return;
        const current: AdvancedState = session.activeTestData?.advanced ?? {};
        const results = current.results ?? rankAdvancedRound(kind, solution, points, teams, responses, current);
        if (applyPoints && !awardSnapshot.exists()) {
          for (const result of results) {
            if (result.points) transaction.update(doc(sessionRef, "teams", result.teamId), { score: increment(result.points) });
          }
          transaction.set(award, { testId, results, assignedBy: session.hostId, createdAt: serverTimestamp() });
        }
        transaction.update(sessionRef, { "activeTestData.advanced": { ...current, results, scored: applyPoints || awardSnapshot.exists() || current.scored === true } });
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudieron publicar los resultados.");
    } finally { setBusy(false); }
  }, [kind, points, sessionId, solution, teams, testId]);

  const hasResults = Array.isArray(state.results);
  useEffect(() => {
    if (phase !== "solution" || hasResults) return;
    const timeout = window.setTimeout(() => void publish(), 0);
    return () => window.clearTimeout(timeout);
  }, [phase, hasResults, publish]);

  const teamName = teams.find((team) => team.id === state.teamId)?.name ?? "Equipo";
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-[#DCE9DF] p-3 text-sm text-[#173F32]">
      {phase === "test" && kind === "auction" && <>
        {(stateStatus === "ready" || stateStatus === "closed") && <>
          <p className="font-bold">{answers.length} pujas recibidas de {teams.length} equipos</p>
          <button type="button" className={button} disabled={busy} onClick={() => void advance("close")}>{stateStatus === "closed" ? "Reintentar adjudicación" : "Cerrar pujas y adjudicar"}</button>
        </>}
        {(stateStatus === "awarded" || stateStatus === "challenge") && <p className="font-bold">{teamName} · {state.bids?.[0]?.bid} respuestas válidas</p>}
        {stateStatus === "awarded" && <button type="button" className={button} disabled={busy} onClick={() => void advance("challenge")}>Iniciar los 30 segundos</button>}
        {stateStatus === "challenge" && <>
          <TurnCountdown endsAt={state.endsAt ?? 0} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} disabled={busy} onClick={() => void advance("count")}>Respuesta válida ({state.hits ?? 0}/{state.bids?.[0]?.bid})</button>
            <button type="button" className={button} disabled={busy} onClick={() => void advance("lost")}>Dar la puja por fallida</button>
          </div>
        </>}
        {stateStatus === "done" && <p className="font-bold">{state.teamId ? "Reto registrado. Abre Solución." : "Ningún equipo ha pujado."}</p>}
      </>}
      {phase === "test" && kind === "hot_potato" && <>
        {stateStatus === "ready" && <button type="button" className={button} disabled={busy || teams.length < 2} onClick={() => void advance("start")}>Arrancar la patata</button>}
        {stateStatus === "ready" && teams.length < 2 && <p>Se necesitan al menos dos equipos.</p>}
        {stateStatus === "running" && <>
          <p className="font-bold">Tiene la patata {teamName}</p>
          <button type="button" className={button} disabled={busy} onClick={() => void advance("pass")}>Respuesta válida · Pasar la patata</button>
        </>}
        {stateStatus === "done" && <p className="font-bold">¡Le ha explotado a {teamName}! Abre Solución.</p>}
      </>}
      {phase === "test" && kind !== "hot_potato" && kind !== "auction" && <p className="font-bold">
        {kind === "secret_code" ? codeSolved ? "¡Código acertado! Abriendo la solución…" : answers.length + " intentos recibidos" : answers.length + " respuestas recibidas"}
      </p>}
      {phase === "solution" && <>
        {!hasResults ? <button type="button" className={button} disabled={busy} onClick={() => void publish()}>Publicar resultados</button> : <>
          {state.results?.length ? <ul className="space-y-1">
            {state.results.map((item) => <li key={item.teamId}>{item.name} · {item.detail} · <strong>{item.points > 0 ? "+" : ""}{item.points} pts</strong></li>)}
          </ul> : <p>{kind === "secret_code" ? "Ningún equipo acertó el código." : "No hay respuestas para puntuar."}</p>}
          {state.results?.some(({ points }) => points !== 0) && <button type="button" className={button} disabled={busy || state.scored} onClick={() => void publish(true)}>{state.scored ? "Puntos aplicados" : "Aplicar puntuación"}</button>}
        </>}
      </>}
      {error && <p role="alert" className="font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}
