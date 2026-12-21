import { collection, doc, getDocsFromServer, increment, onSnapshot, query, runTransaction, serverTimestamp, Timestamp, where } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { advanceAuction, firstCodeTeam, rankAdvancedRound, roundBids, startAuction, type AdvancedState, type RoundResponse, type RoundTeam } from "@/lib/advanced-rounds";
import { readTimestampMillis, type LivePhase, type TestMechanicId } from "@/lib/domain";
import { db } from "@/lib/firebase";
import { TurnCountdown } from "./PerformanceStage";
import { AuctionMoveForm } from "./AuctionTurn";

const button = "rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40";

type Props = {
  onConfirmResults?: () => void;
  onCommand?: (action:string, fields?:Record<string,unknown>)=>Promise<boolean>;
  sessionId: string; testId: string; kind: TestMechanicId; phase: LivePhase; state: AdvancedState;
  solution: string; points: number; teams: RoundTeam[]; answers: RoundResponse[]; deadline: number;
  mode: string; duration: number | null;
  potatoRulesVersion?: number;
  participants: readonly { id: string; displayName: string; teamId: string | null }[];
  changePhase: (phase: LivePhase) => Promise<void>;
};

async function serverAnswers(sessionId: string, testId: string): Promise<RoundResponse[]> {
  const snapshot = await getDocsFromServer(query(collection(db, "sessions", sessionId, "answers"), where("testId", "==", testId)));
  return snapshot.docs.map((response) => {
    const data = response.data();
    return { teamId: typeof data.teamId === "string" ? data.teamId : null, authUid: data.authUid, value: typeof data.value === "string" ? data.value : "", submittedAt: readTimestampMillis(data.submittedAt) };
  });
}

export function AdvancedRoundHost({ onConfirmResults, onCommand, sessionId, testId, kind, phase, state, solution, points, teams, answers, deadline, duration, mode, participants, changePhase, potatoRulesVersion }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [potatoDeadline, setPotatoDeadline] = useState(0);
  const [bidTeamId, setBidTeamId] = useState("");
  const [bidText, setBidText] = useState("");
  const individual = mode === "individual" && kind !== "hot_potato";
  const contestants = useMemo(() => individual ? participants.map(({ id, displayName }) => ({ id, name: displayName || "Participante" })) : teams,
    [individual, participants, teams]);
  const identify = useCallback((entries: RoundResponse[]) => individual
    ? entries.map((answer) => ({ ...answer, teamId: answer.authUid || null })) : entries, [individual]);
  const stateStatus = state.status;
  const auctionTurnId = kind === "auction" && phase === "test" && stateStatus === "bidding" ? state.auction?.turnId : undefined;
  const auctionContestant = auctionTurnId ? state.auction?.queue[0] : undefined;
  const winningBid = state.bids?.[0];
  const codeSolved = kind === "secret_code" && Boolean(firstCodeTeam(solution, identify(answers)));

  useEffect(() => {
    if (onCommand || kind !== "hot_potato" || phase !== "test" || stateStatus !== "running") return;
    return onSnapshot(doc(db, "sessions", sessionId, "scores", "potato-" + testId),
      (snapshot) => setPotatoDeadline(readTimestampMillis(snapshot.data()?.endsAt)),
      () => setError("No se pudo recuperar el temporizador de la patata."));
  }, [kind, phase, sessionId, stateStatus, testId,onCommand]);

  const advance = useCallback(async (action: "start" | "pass" | "expire" | "close" | "challenge" | "count" | "lost") => {
    if (onCommand) {
      const command = {start:"startPotato",pass:"passPotato",expire:"tickCompetition",
        challenge:"auctionChallenge",count:"auctionCount",lost:"auctionLost",close:null}[action];
      if (command) await onCommand(command);
      return;
    }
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
          const time = duration ?? (potatoRulesVersion === 2 ? 60_001 + Math.floor(Math.random() * 59_999) : 25_000 + Math.floor(Math.random() * 25_001));
          transaction.set(potatoRef, { endsAt: time ? Timestamp.fromMillis(Date.now() + time) : null });
          transaction.update(sessionRef, { "activeTestData.advanced": { status: "running", teamIds, turn: 0, passed: 0, teamId: teamIds[0] } });
        } else if (kind === "hot_potato" && current.status === "running" && (action === "pass" || action === "expire")) {
          const end = readTimestampMillis((await transaction.get(potatoRef)).data()?.endsAt);
          if (!current.teamIds?.length) throw new Error("No hay equipos en la ronda.");
          if ((end && Date.now() >= end) || (!end && action === "expire")) {
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, status: "done" } });
          } else if (action === "pass" && current.passed === state.passed) {
            const turn = ((current.turn ?? 0) + 1) % current.teamIds.length;
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, turn, passed: (current.passed ?? 0) + 1, teamId: current.teamIds[turn] } });
          }
        } else if (kind === "auction" && action === "close" && current.status === "ready") {
          transaction.update(sessionRef, { "activeTestData.advanced.status": "closed" });
        } else if (kind === "auction" && action === "challenge" && current.status === "awarded") {
          transaction.update(sessionRef, { "activeTestData.advanced": { ...current, status: "challenge", hits: 0, endsAt: duration ? Date.now() + duration : 0 } });
        } else if (kind === "auction" && current.status === "challenge") {
          if (action === "lost" || (current.endsAt && Date.now() >= current.endsAt)) {
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, status: "done", outcome: "lost" } });
          } else if (action === "count" && current.hits === state.hits) {
            const hits = (current.hits ?? 0) + 1;
            const complete = hits >= (current.bids?.[0]?.bid ?? Infinity);
            transaction.update(sessionRef, { "activeTestData.advanced": { ...current, hits, ...(complete ? { status: "done", outcome: "won" } : {}) } });
          }
        }
      });
      if (kind === "auction" && action === "close") {
        const mobileBids = mode === "oral" ? [] : roundBids(contestants, identify(await serverAnswers(sessionId, testId)));
        await runTransaction(db, async (transaction) => {
          const session = (await transaction.get(sessionRef)).data();
          if (session?.activeTestId !== testId || session.activePhase !== "test" || session.activeTestData?.advanced?.status !== "closed") return;
          const bids = mode === "oral"
            ? [...(session.activeTestData.advanced.oralBids ?? [])].sort((a, b) => b.bid - a.bid)
            : mobileBids;
          transaction.update(sessionRef, { "activeTestData.advanced": { status: bids.length ? "awarded" : "done", bids, teamId: bids[0]?.teamId ?? "" } });
        });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo actualizar la prueba.");
    } finally { setBusy(false); }
  }, [contestants, duration, identify, kind, mode, potatoRulesVersion, sessionId, state.hits, state.passed, teams, testId,onCommand]);

  async function recordBid(event: React.FormEvent) {
    event.preventDefault();
    const team = teams.find(({ id }) => id === bidTeamId);
    if (!team || !/^(?:[1-9]|[12][0-9]|30)$/.test(bidText)) return;
    const sessionRef = doc(db, "sessions", sessionId);
    setBusy(true);
    setError("");
    try {
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        const current: AdvancedState = session?.activeTestData?.advanced ?? {};
        if (session?.activePhase !== "test" || session.activeTestId !== testId || current.status !== "ready") return;
        const bids = (current.oralBids ?? []).filter(({ teamId }) => teamId !== team.id);
        transaction.update(sessionRef, { "activeTestData.advanced.oralBids": [...bids, { teamId: team.id, name: team.name, bid: Number(bidText) }] });
      });
      setBidText("");
    } catch {
      setError("No se pudo registrar la puja.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (kind !== "hot_potato" || phase !== "test" || stateStatus !== "running" || !potatoDeadline) return;
    const timeout = window.setTimeout(() => void advance("expire"), Math.max(0, potatoDeadline - Date.now()) + 40);
    return () => window.clearTimeout(timeout);
  }, [advance, kind, phase, potatoDeadline, stateStatus]);

  const processAuctionMove = useCallback(async (turnId: string, manualValue?: number) => {
    if (onCommand) {
      if (manualValue !== undefined) await onCommand("auctionMove",{turnId,value:manualValue});
      return;
    }
    const sessionRef = doc(db, "sessions", sessionId);
    const moveRef = doc(sessionRef, "auctionMoves", turnId);
    const nextTurnId = crypto.randomUUID();

    if (manualValue !== undefined) setBusy(true);
    setError("");
    try {
      await runTransaction(db, async (transaction) => {
        const [sessionSnapshot, move] = await Promise.all([transaction.get(sessionRef), transaction.get(moveRef)]);
        const session = sessionSnapshot.data();
        const current: AdvancedState = session?.activeTestData?.advanced ?? {};
        if (session?.status !== "live" || session.activeTestId !== testId || session.activePhase !== "test" ||
            current.auction?.turnId !== turnId) return;
        const value: unknown = move.exists() ? move.data().value : manualValue;
        if (typeof value !== "number") return;
        const next = advanceAuction(current, value, nextTurnId);
        if (!next) throw new Error("La puja debe ser mayor que la actual.");
        transaction.update(sessionRef, { "activeTestData.advanced": next });
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo registrar la decisión del turno.");
    } finally {
      if (manualValue !== undefined) setBusy(false);
    }
  }, [sessionId, testId,onCommand]);

  useEffect(() => {
    if (onCommand || !auctionTurnId) return;
    return onSnapshot(doc(db, "sessions", sessionId, "auctionMoves", auctionTurnId), { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.exists() && !snapshot.metadata.fromCache) void processAuctionMove(auctionTurnId);
    }, () => setError("No se pudo leer la puja del móvil. Puedes registrarla desde Presentador."));
  }, [auctionTurnId, processAuctionMove, sessionId,onCommand]);

  async function sortAuction() {
    if (onCommand) { await onCommand("startAuction"); return; }
    if (!contestants.length) return;
    const initial = startAuction(contestants.map(({ id, name }) => ({ id, name })),
      Math.floor(Math.random() * contestants.length), crypto.randomUUID());
    setBusy(true);
    setError("");
    try {
      const sessionRef = doc(db, "sessions", sessionId);
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        if (session?.status === "live" && session.activeTestId === testId && session.activePhase === "test" &&
            session.activeTestData?.advanced?.status === "ready") {
          transaction.update(sessionRef, { "activeTestData.advanced": initial });
        }
      });
    } catch {
      setError("No se pudo sortear el primer turno.");
    } finally {
      setBusy(false);
    }
  }

  const auctionDeadline = state.endsAt;
  useEffect(() => {
    if (kind !== "auction" || phase !== "test" || stateStatus !== "challenge" || !auctionDeadline) return;
    const timeout = window.setTimeout(() => void advance("expire"), Math.max(0, auctionDeadline - Date.now()) + 40);
    return () => window.clearTimeout(timeout);
  }, [advance, auctionDeadline, kind, phase, stateStatus]);

  useEffect(() => {
    if (onConfirmResults || kind !== "secret_code" || phase !== "test" || (!deadline && !codeSolved)) return;
    const timeout = window.setTimeout(() => void changePhase("solution"), codeSolved ? 0 : Math.max(0, deadline - Date.now()) + 40);
    return () => window.clearTimeout(timeout);
  }, [changePhase, codeSolved, deadline, kind, phase, onConfirmResults]);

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
        const results = current.results ?? rankAdvancedRound(kind, solution, points, contestants, identify(responses), current, potatoRulesVersion);
        if (applyPoints && !awardSnapshot.exists()) {
          for (const result of results) {
            const scoreTeamId = individual ? participants.find(({ id }) => id === result.teamId)?.teamId : result.teamId;
            if (result.points && scoreTeamId) transaction.update(doc(sessionRef, "teams", scoreTeamId), { score: increment(result.points) });
          }
          transaction.set(award, { testId, results, assignedBy: session.hostId, createdAt: serverTimestamp() });
        }
        transaction.update(sessionRef, { "activeTestData.advanced": { ...current, results, scored: applyPoints || awardSnapshot.exists() || current.scored === true } });
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudieron publicar los resultados.");
    } finally { setBusy(false); }
  }, [contestants, identify, individual, kind, participants, points, potatoRulesVersion, sessionId, solution, testId]);

  const hasResults = Array.isArray(state.results);
  useEffect(() => {
    if (phase !== "solution" || hasResults || onConfirmResults) return;
    const timeout = window.setTimeout(() => void publish(), 0);
    return () => window.clearTimeout(timeout);
  }, [phase, hasResults, publish, onConfirmResults]);

  const teamName = winningBid?.name ?? contestants.find((team) => team.id === state.teamId)?.name ?? (individual ? "Participante" : "Equipo");
  const legacyBidding = Boolean(state.oralBids?.length || answers.length);
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-[#DCE9DF] p-3 text-sm text-[#173F32]">
      {phase === "test" && kind === "auction" && <>
        {stateStatus === "ready" && !legacyBidding && (
          <button type="button" className={button} disabled={busy || !contestants.length} onClick={() => void sortAuction()}>Sortear primer turno</button>
        )}
        {((stateStatus === "ready" && legacyBidding) || stateStatus === "closed") && <>
          <p className="font-bold">{mode === "oral" ? state.oralBids?.length ?? 0 : answers.length} pujas recibidas</p>
          {mode === "oral" && stateStatus === "ready" && <form onSubmit={recordBid} className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 font-bold">Equipo
              <select value={bidTeamId} onChange={(event) => setBidTeamId(event.target.value)} className="rounded-lg bg-white p-2">
                <option value="">Elige un equipo</option>
                {teams.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="grid gap-1 font-bold">Puja
              <input value={bidText} onChange={(event) => setBidText(event.target.value)} type="number" min={1} max={30} className="w-20 rounded-lg bg-white p-2" />
            </label>
            <button type="submit" className={button} disabled={busy || !bidTeamId || !bidText}>Registrar puja oral</button>
          </form>}
          <button type="button" className={button} disabled={busy} onClick={() => void advance("close")}>{stateStatus === "closed" ? "Reintentar adjudicación" : "Cerrar pujas y adjudicar"}</button>
        </>}
        {auctionTurnId && auctionContestant && (
          <div className="space-y-2">
            {winningBid && <p>Puja vigente: <strong>{winningBid.name} · {winningBid.bid}</strong></p>}
            {state.auction?.lastWithdrawal && <p>{state.auction.lastWithdrawal} se retira.</p>}
            <p className="font-black">Turno de {auctionContestant.name}</p>
            {mode === "oral" ? <AuctionMoveForm key={auctionTurnId} minimum={(winningBid?.bid ?? 0) + 1} busy={busy}
              onMove={(value) => void processAuctionMove(auctionTurnId, value)} /> : <p>Esperando la decisión desde el móvil.</p>}
            {mode !== "oral" && <p className="text-xs">Puedes registrar la decisión aquí o esperar a que llegue del móvil.</p>}
          </div>
        )}
        {(stateStatus === "awarded" || stateStatus === "challenge") && <p className="font-bold">{teamName} · {winningBid?.bid} respuestas válidas</p>}
        {stateStatus === "awarded" && <button type="button" className={button} disabled={busy} onClick={() => void advance("challenge")}>Empezar prueba</button>}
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
          {!onCommand && duration === 0 && <button type="button" className={button} disabled={busy} onClick={() => void advance("expire")}>Terminar ronda</button>}
        </>}
        {stateStatus === "done" && <p className="font-bold">¡Le ha explotado a {teamName}! Abre Solución.</p>}
      </>}
      {!onConfirmResults && phase === "test" && kind !== "hot_potato" && kind !== "auction" && <p className="font-bold">
        {kind === "secret_code" ? codeSolved ? "¡Código acertado! Abriendo la solución…" : answers.length + " intentos recibidos" : answers.length + " respuestas recibidas"}
      </p>}
      {phase === "solution" && <>
        {!hasResults ? <button type="button" className={button} disabled={busy} onClick={() => void publish()}>Publicar resultados</button> : <>
          {state.results?.length ? <ul className="space-y-1">
            {state.results.map((item) => <li key={item.teamId}>{item.name} · {item.detail} · <strong>{item.points > 0 ? "+" : ""}{item.points} pts</strong></li>)}
          </ul> : <p>{kind === "secret_code" ? "Ningún equipo acertó el código." : "No hay respuestas para puntuar."}</p>}
          {state.results?.some(({ points }) => points !== 0) && <button type="button" className={button} disabled={busy || state.scored} onClick={() => onConfirmResults ? onConfirmResults() : void publish(true)}>{state.scored ? "Puntos aplicados" : "Aplicar puntuación"}</button>}
        </>}
      </>}
      {error && <p role="alert" className="font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}
