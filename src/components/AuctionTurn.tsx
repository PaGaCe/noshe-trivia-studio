import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { MAX_AUCTION_BID, type AdvancedState } from "@/lib/advanced-rounds";
import { surpriseCommand } from "@/lib/surprise-client";
import { db } from "@/lib/firebase";

const button = "rounded-xl bg-[#173F32] px-3 py-2 text-sm font-bold text-white disabled:opacity-40";

export function AuctionMoveForm({ minimum, onMove, busy }: {
  minimum: number;
  onMove: (value: number) => void;
  busy: boolean;
}) {
  const [bid, setBid] = useState("");
  const value = Number(bid);
  const valid = Number.isInteger(value) && value >= minimum && value <= MAX_AUCTION_BID;
  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      if (valid && !busy) onMove(value);
    }}>
      <label className="grid gap-1 text-sm font-bold">
        {minimum === 1 ? "¿Cuántas respuestas ofreces?" : `Total de respuestas (mínimo ${minimum})`}
        <input required type="number" min={minimum} max={MAX_AUCTION_BID} step={1} inputMode="numeric"
          value={bid} onChange={(event) => setBid(event.target.value)} disabled={busy}
          className="w-24 rounded-xl border border-[#173F32]/20 bg-white px-3 py-2 text-[#173F32]" />
      </label>
      <button type="submit" className={button} disabled={busy || !valid}>
        {minimum === 1 ? "Confirmar puja" : "Subir puja"}
      </button>
      <button type="button" disabled={busy} onClick={() => onMove(0)}
        className="rounded-xl border border-[#173F32]/30 bg-white px-3 py-2 text-sm font-bold text-[#173F32] disabled:opacity-40">
        Retirarse
      </button>
    </form>
  );
}

export function AuctionTurnPlayer({ sessionId, testId, state, ownerId, content, oral, surprise }:  {
  sessionId: string;
  testId: string;
  state: AdvancedState;
  ownerId: string | null;
  content: string;
  oral: boolean;
  surprise?: boolean;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = state.auction?.queue[0];
  const turnId = state.status === "bidding" ? state.auction?.turnId : undefined;
  const leader = state.bids?.[0];
  const yourTurn = Boolean(current && current.id === ownerId);
  const active = !oral && yourTurn && Boolean(turnId);

  useEffect(() => {
    if (surprise || !active || !turnId) return;
    return onSnapshot(doc(db, "sessions", sessionId, "auctionMoves", turnId), {
      includeMetadataChanges: true,
    }, (snapshot) => {
      if (snapshot.exists() && !snapshot.metadata.hasPendingWrites) {
        setSubmitted(true);
        setError("");
      }
    }, () => {
      // El turno puede haber avanzado desde que se abrió esta escucha.
    });
  }, [active, sessionId, turnId, surprise]);

  async function send(value: number) {
    if (!active || !turnId || submitted || busy) return;
    setBusy(true);
    setError("");
    try {
      if (surprise) await surpriseCommand({action:"auctionBid",sessionId,turnId,value});
      else await setDoc(doc(db, "sessions", sessionId, "auctionMoves", turnId), { testId, value });
      setSubmitted(true);
    } catch {
      setError("No se aceptó la decisión. Si alguien de tu equipo ya respondió, espera al siguiente turno.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-4 space-y-3 rounded-xl bg-white/90 p-3 text-[#173F32]">
      <p className="font-black">{content}</p>
      {leader && <p>Puja vigente: <strong>{leader.name} · {leader.bid}</strong></p>}
      {turnId && current ? (
        <>
          <p role="status" className={yourTurn
            ? "rounded-xl bg-[#F9D56D] px-3 py-2 text-lg font-black"
            : "font-bold"}>{yourTurn ? "¡Os toca pujar!" : `Turno de ${current.name}`}</p>
          {active && (submitted ? <p role="status">Decisión del turno enviada.</p>
            : <AuctionMoveForm minimum={(leader?.bid ?? 0) + 1} busy={busy} onMove={(value) => void send(value)} />)}
          {yourTurn && oral && <p>Dile tu decisión al presentador.</p>}
        </>
      ) : leader ? (
        <p>{state.status === "awarded" ? "El presentador dará comienzo al reto."
          : ownerId === leader.teamId && state.status === "challenge" ? "Responde en voz alta. Sigue el contador en la TV."
            : "Sigue el reto en la TV."}</p>
      ) : <p>La subasta ha quedado sin pujas.</p>}
      {error && !submitted && <p role="alert" className="text-sm font-bold text-[#9B4E3D]">{error}</p>}
    </section>
  );
}
