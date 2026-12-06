import { doc, runTransaction, Timestamp } from "firebase/firestore";
import { useState } from "react";
import { db } from "@/lib/firebase";
import { readPerformanceRound, type PerformanceRound } from "@/lib/rounds";
import { TurnCountdown } from "./PerformanceStage";

type Props = {
  sessionId: string;
  testId: string;
  round: PerformanceRound;
  duration: number;
  prompts: string[];
  teams: { id: string; name: string }[];
  participants: { id: string; teamId: string | null; displayName: string; connected: boolean }[];
};

export function PerformanceControls({ sessionId, testId, round, duration, prompts, teams, participants }: Props) {
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const teamId = round.teamIds[round.completed];
  const team = teams.find((item) => item.id === teamId);
  const members = participants.filter((member) => member.teamId === teamId && member.connected);
  const performer = members.find((member) => member.id === selected);
  const turn = round.turn;

  async function changeTurn(action: "start" | "close") {
    if (busy) return;
    const sessionRef = doc(db, "sessions", sessionId);
    const turnId = crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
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
      {error && <p role="alert" className="font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}
