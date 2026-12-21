import { collection, doc, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { CODE_ATTEMPTS, CODE_CLUE_COUNT, readConnectionBoard, readMapPoint, writeMapPoint, type AdvancedState, type MapPoint } from "@/lib/advanced-rounds";
import type { TestMechanicId } from "@/lib/domain";
import { saveSingleAnswer } from "@/lib/surprise-client";
import { auth, db } from "@/lib/firebase";
import { TriviaMap } from "./TriviaMap";
import { AuctionTurnPlayer } from "./AuctionTurn";
import { CodeClueList } from "./CodeClueList";
import { ConnectionGrouping } from "./ConnectionBoard";

const button = "rounded-xl bg-[var(--look-primary,#173F32)] px-4 py-3 text-sm font-black text-[color:var(--look-on-primary,white)] disabled:opacity-40";

type SubmittedAnswer = { value: string; attempt: string; correctDigits?: boolean[] };

export function AdvancedRoundPlayer({ surprise = false, sessionId, testId, kind, content, teamId, userId, displayName, captain, mode, expired, state }: {
  surprise?: boolean; sessionId: string; testId: string; kind: TestMechanicId; content: string; teamId: string | null; userId: string;
  displayName: string; captain: boolean; mode: string; expired: boolean; state: AdvancedState;
}) {
  const [submitted, setSubmitted] = useState<SubmittedAnswer[]>([]);
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState("");
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const code = kind === "secret_code";
  const auction = kind === "auction";
  const map = kind === "geo_pin";
  const connections = kind === "connections";
  const individual = mode === "individual";
  const oral = mode === "oral";
  const canAnswer = !oral && (individual ? Boolean(userId) : Boolean(captain && teamId));
  const responseId = individual ? userId : teamId;
  const active = kind !== "hot_potato" && (!auction || (!surprise && state.status === "ready" && !state.auction));
  const nextAttempt = CODE_ATTEMPTS.find((slot) => !submitted.some(({ attempt }) => attempt === slot));
  const finished = code ? nextAttempt === undefined : submitted.length > 0;
  const disabled = !canAnswer || !ready || !active || expired || finished || busy;
  const finalPoint = submitted[0] && map ? readMapPoint(submitted[0].value) : null;

  useEffect(() => {
    if (!canAnswer || !responseId || !active) return;
    return onSnapshot(query(collection(db, "sessions", sessionId, "answers"),
      where("testId", "==", testId), where(individual ? "authUid" : "teamId", "==", responseId), where("roundKind", "==", kind)),
    (snapshot) => {
      setSubmitted(snapshot.docs.map((response) => {
        const { value, attempt, correctDigits } = response.data();
        return {
          value: String(value ?? ""), attempt: String(attempt ?? ""),
          correctDigits: code && Array.isArray(correctDigits) && correctDigits.length === CODE_CLUE_COUNT &&
            correctDigits.every(digit => typeof digit === "boolean") ? correctDigits : undefined,
        };
      }));
      setReady(true);
    }, () => setError("No se pudieron cargar las respuestas."));
  }, [active, canAnswer, code, individual, kind, responseId, sessionId, testId]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (disabled) return;
    const value = map && point ? writeMapPoint(point) : answer.trim();
    if (!value || (code && !/^\d{4}$/.test(value))) return;
    setBusy(true);
    setError("");
    try {
      if (code) {
        const token = await auth.currentUser?.getIdToken();
        if (!token) {
          setError("Vuelve a entrar en la sesión.");
          return;
        }
        const response = await fetch("/api/secret-code", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, testId, attempt: nextAttempt, value }),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          setError(result?.error || "No se pudo comprobar el código.");
        }
      } else {
        await saveSingleAnswer(doc(db, "sessions", sessionId, "answers", testId + "_" + responseId), {
          testId, teamId, authUid: userId, participantName: displayName,
          roundKind: kind, value, submittedAt: serverTimestamp(), reviewed: false,
        }, surprise);
        setAnswer("");
      }
    } catch {
      setError("No se pudo enviar. Comprueba si la ronda sigue abierta.");
    } finally { setBusy(false); }
  }

  if (auction && state.auction && mode === "team" && !captain) return <p className="mt-4 font-bold">El anfitrión de tu equipo envía la puja o se retira desde su móvil.</p>;
  if (auction && state.auction) return (
    <AuctionTurnPlayer key={state.auction.turnId} sessionId={sessionId} testId={testId}
      state={state} ownerId={responseId} content={content} oral={oral} surprise={surprise} />
  );
  if (auction && surprise && state.status === "ready") return (
    <p role="status" className="mt-4 rounded-xl bg-white/70 p-3 text-sm font-bold">
      Esperando a que el presentador sortee el primer turno.
    </p>
  );

  if (kind === "hot_potato") return <div className="mt-4 rounded-2xl bg-[#F6EEDC] p-4 text-center">
    <strong>{content}</strong>
    <p className="mt-2 text-sm">{state.status === "done" ? state.teamId === teamId ? "¡Os ha explotado la patata!" : "La patata ha explotado." :
      state.status === "running" && state.teamId === teamId ? "¡Tenéis la patata!" : "Mira la TV para seguir el turno."}</p>
  </div>;
  if (oral) return <div className="mt-4 space-y-3">
    {code && <CodeClueList content={content} />}
    <p className="rounded-xl bg-white/70 p-3 text-sm font-bold">
      {auction && active ? "Dile tu puja al presentador." : "Responded en voz alta. El presentador dirige la prueba."}
    </p>
  </div>;

  const board = connections ? readConnectionBoard(content) : [];
  const checkedAttempts = code
    ? CODE_ATTEMPTS.flatMap(slot => submitted.filter(item => item.attempt === slot && item.correctDigits))
    : [];
  const lastCheckedAttempt = checkedAttempts.at(-1);
  const confirmedDigits = lastCheckedAttempt && Array.from(lastCheckedAttempt.value, (lastDigit, index) => {
    const confirmed = checkedAttempts.find(item => item.correctDigits?.[index]);
    return { value: confirmed?.value[index] ?? lastDigit, correct: Boolean(confirmed) };
  });
  return <form onSubmit={send} className="mt-4 space-y-3">
    {auction && <>
      <p className="rounded-xl bg-white/70 p-3 text-sm font-bold">{content}</p>
      {active ? <label className="block text-sm font-bold">¿Cuántas respuestas puedes dar durante el reto?
        <input type="number" min={1} max={30} step={1} inputMode="numeric" disabled={disabled} value={answer}
          onChange={(event) => setAnswer(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3" />
      </label> : <p className="font-bold">{state.teamId === responseId ? "¡Puja adjudicada! Responde en voz alta durante el reto." : "Pujas cerradas. Sigue la ronda en la TV."}</p>}
    </>}
    {map && <>
      <p className="text-sm font-bold">Mira la foto en la TV. Acerca el mapa y marca el lugar.</p>
      <TriviaMap value={finalPoint ?? point} onPick={disabled ? undefined : setPoint} className="h-[min(50vh,420px)]" />
    </>}
    {connections && <ConnectionGrouping board={board} disabled={disabled} buttonClass={button} onChange={setAnswer} />}
    {code && <>
      <CodeClueList content={content} />
      {confirmedDigits && <section aria-label="Cifras comprobadas" aria-live="polite">
        <p className="mb-2 text-sm font-bold">Las cifras en verde están en su posición.</p>
        <ol className="grid grid-cols-4 gap-2 text-center">
          {confirmedDigits.map(({ value, correct }, index) => <li key={index} data-correct={correct}
            className={`rounded-xl border px-1 py-2 ${correct
              ? "border-[#2D7554] bg-[#DCEFE1] text-[#185136]" : "border-[#173F32]/20 bg-white text-[#173F32]"}`}>
            <span className="block text-xs font-bold">Pregunta {index + 1}</span>
            <strong className="text-xl">{value}</strong>
            <span className="sr-only">{correct ? " correcta" : " por acertar"}</span>
          </li>)}
        </ol>
      </section>}
      {canAnswer && <label className="block text-sm font-bold">Código de cuatro dígitos
        <input disabled={disabled} inputMode="numeric" maxLength={4} value={answer} onChange={(event) => setAnswer(event.target.value.replace(/\D/g, ""))}
          className="mt-2 w-full rounded-xl border bg-white p-3 text-center font-mono text-2xl tracking-[.5em]" />
      </label>}
    </>}
    {kind === "hidden_ad" && <label className="block text-sm font-bold">¿Qué se anunciaba en el vídeo de la TV?
      <input disabled={disabled} maxLength={160} value={answer} onChange={(event) => setAnswer(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3" />
    </label>}
    {!canAnswer ? <p className="text-sm">El anfitrión de tu equipo envía la respuesta.</p> : active && <>
      <button type="submit" className={button + " flex w-full items-center justify-center gap-2"} disabled={disabled || (map ? !point : code ? answer.length !== 4 : !answer.trim())}>
        {map && <MapPin size={16} />}{finished ? code ? "Intentos agotados" : "Respuesta enviada" : expired ? "Tiempo terminado" : busy ? "Enviando…" : map ? "Confirmar ubicación" : auction ? "Confirmar puja" : code ? "Probar código" : "Enviar respuesta"}
      </button>
      {code && <p role="status" className="text-center text-xs font-bold">{submitted.length} de {CODE_ATTEMPTS.length} intentos enviados</p>}
    </>}
    {error && <p role="alert" className="text-sm font-bold text-[#9B4E3D]">{error}</p>}
  </form>;
}
