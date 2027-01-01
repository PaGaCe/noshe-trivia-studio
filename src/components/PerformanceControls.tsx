import { doc, onSnapshot, runTransaction, Timestamp } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { cardsPerTeam, readPerformanceRound, readTabooCard, type PerformanceRound } from "@/lib/rounds";
import { PerformanceMove } from "./PerformanceMove";
import { TurnCountdown } from "./PerformanceStage";

type Props = {
  sessionId: string;
  testId: string;
  round: PerformanceRound;
  duration: number;
  kind: string;
  taboo: boolean;
  prompts: string[];
  command?: (action:"startTurn"|"closeTurn",fields?:Record<string,unknown>)=>Promise<boolean>;
  teams: { id: string; name: string }[];
  participants: { id: string; teamId: string | null; displayName: string; connected: boolean }[];
};

export function PerformanceControls({ sessionId, testId, round, duration, kind, taboo, prompts, teams, participants, command }: Props) {
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const teamId = round.teamIds[round.completed];
  const team = teams.find((item) => item.id === teamId);
  const members = participants.filter((member) => member.teamId === teamId && member.connected);
  const performer = members.find((member) => member.id === selected);
  const turn = round.turn;
  const tabooTurnId = taboo ? turn?.id : undefined;
  const [tabooPrompt, setTabooPrompt] = useState<{ turnId: string; text: string | null } | null>(null);
  const visiblePrompt = tabooPrompt?.turnId === tabooTurnId ? tabooPrompt : null;
  const card = visiblePrompt?.text ? readTabooCard(visiblePrompt.text) : null;

  useEffect(() => {
    if (!tabooTurnId) return;
    return onSnapshot(doc(db, "sessions", sessionId, "performancePrompts", tabooTurnId), { includeMetadataChanges: true }, (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      const text = snapshot.data()?.text;
      setTabooPrompt({ turnId: tabooTurnId, text: typeof text === "string" ? text : null });
    }, () => setTabooPrompt({ turnId: tabooTurnId, text: null }));
  }, [sessionId, tabooTurnId]);

  async function changeTurn(action: "start" | "close") {
    if (busy) return;
    const sessionRef = doc(db, "sessions", sessionId);
    const turnId = crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
      if (command) {
        const success = await command(action === "start" ? "startTurn" : "closeTurn",
          action === "start" ? {performerUid:performer?.id} : {});
        if (success && action === "close") setSelected("");
        return;
      }
      await runTransaction(db, async (transaction) => {
        const session = (await transaction.get(sessionRef)).data();
        const confirmed = readPerformanceRound(session?.activeTestData?.performance);
        if (session?.activeTestId !== testId || session.activePhase !== "test" || !confirmed || confirmed.completed !== round.completed) {
          throw new Error("El turno ha cambiado. Revisa el equipo activo.");
        }
        if (action === "close") {
          if (!turn || confirmed.turn?.id !== turn.id) throw new Error("El turno ya no está activo.");
          transaction.update(sessionRef, { "activeTestData.performance.completed": confirmed.completed + 1, "activeTestData.performance.turn": null });
          return;
        }
        const prompt = prompts[confirmed.completed];
        if (confirmed.turn || !team || !performer || !prompt || confirmed.teamIds[confirmed.completed] !== team.id) {
          throw new Error("Selecciona a la persona que actuará y comprueba la consigna del equipo.");
        }
        const endsAt = duration ? Timestamp.fromMillis(Date.now() + duration) : null;
        transaction.set(doc(sessionRef, "performancePrompts", turnId), { text: prompt });
        transaction.update(sessionRef, {
          "activeTestData.performance.turn": {
            card: 0, cards: cardsPerTeam(kind, prompts.length, confirmed.teamIds.length),
            id: turnId, teamId: team.id, teamName: team.name,
            performerUid: performer.id, performerName: performer.displayName, endsAt,
          },
        });
      });
      if (action === "close") setSelected("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo actualizar el turno.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-[#DCE9DF] p-3 text-sm text-[#173F32]">
      {turn ? (
        <>
          <p className="font-bold">Turno {round.completed + 1}/{round.teamIds.length} · {turn.teamName} · {turn.performerName}</p>
          <TurnCountdown endsAt={turn.endsAt} />
          <p>Tarjeta {turn.card + 1} de {turn.cards}. La persona elegida juega desde su móvil.</p>
          {kind === "drawing" && !command && (
            <p>Para adivinar <strong>{prompts[round.completed + turn.card * round.teamIds.length]}</strong></p>
          )}
          <PerformanceMove key={turn.id} sessionId={sessionId} turnId={turn.id} action="correct" />
          {taboo && <PerformanceMove sessionId={sessionId} turnId={turn.id} action="invalid" />}
          {taboo && (card ? (
            <section aria-label="Tarjeta de Tabú" className="space-y-2 rounded-xl bg-[#F6EEDC] p-3">
              <p>Palabra que deben adivinar <strong className="block text-lg wrap-anywhere">{card.word}</strong></p>
              <p className="font-bold">Palabras prohibidas</p>
              <ul className="flex flex-wrap gap-2">
                {card.forbidden.map((word) => <li key={word} className="rounded-full bg-[#FBE5DF] px-2 py-1 font-black wrap-anywhere">{word}</li>)}
              </ul>
            </section>
          ) : <p role="status">{visiblePrompt ? "No se pudo cargar la tarjeta de Tabú." : "Cargando tarjeta de Tabú…"}</p>)}
          <button type="button" disabled={busy} onClick={() => void changeTurn("close")} className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Cerrar turno</button>
        </>
      ) : team ? (
        <>
          <p className="font-bold">Turno {round.completed + 1}/{round.teamIds.length} · {team.name}</p>
          <label className="block text-xs font-bold">
            Persona que actuará
            <select value={performer?.id || ""} onChange={(event) => setSelected(event.target.value)} className="mt-1 block w-full rounded-lg border bg-white p-2 text-sm">
              <option value="">Elige a un participante</option>
              {members.map((member) => <option key={member.id} value={member.id}>{member.displayName}</option>)}
            </select>
          </label>
          {!members.length && <p>Espera a que se conecte un participante del equipo.</p>}
          <button type="button" disabled={busy || !performer} onClick={() => void changeTurn("start")} className="rounded-lg bg-[#173F32] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Empezar turno</button>
        </>
      ) : <p className="font-bold">Turnos completados: {round.completed}/{round.teamIds.length}.</p>}
      {round.hits.length > 0 && <p>Aciertos · {round.teamIds.map((id, i) => (teams.find(team => team.id === id)?.name || "Equipo") + ": " + (round.hits[i] || 0)).join(" · ")}</p>}
      {error && <p role="alert" className="font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}
