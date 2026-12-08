import { collection, doc, onSnapshot, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { MapPin, RotateCcw } from "lucide-react";
import { CODE_ATTEMPTS, lines, readConnectionBoard, readMapPoint, writeMapPoint, type AdvancedState, type MapPoint } from "@/lib/advanced-rounds";
import type { TestMechanicId } from "@/lib/domain";
import { db } from "@/lib/firebase";
import { TriviaMap } from "./TriviaMap";
import { AuctionTurnPlayer } from "./AuctionTurn";

const button = "rounded-xl bg-[var(--look-primary,#173F32)] px-4 py-3 text-sm font-black text-[color:var(--look-on-primary,white)] disabled:opacity-40";

export function AdvancedRoundPlayer({ sessionId, testId, kind, content, teamId, userId, displayName, captain, mode, expired, state }: {
  sessionId: string; testId: string; kind: TestMechanicId; content: string; teamId: string | null; userId: string;
  displayName: string; captain: boolean; mode: string; expired: boolean; state: AdvancedState;
}) {
  const [submitted, setSubmitted] = useState<{ value: string; attempt: string }[]>([]);
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState("");
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [groups, setGroups] = useState<number[][]>([]);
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
  const active = kind !== "hot_potato" && (!auction || (state.status === "ready" && !state.auction));
  const nextAttempt = CODE_ATTEMPTS.find((slot) => !submitted.some(({ attempt }) => attempt === slot));
  const finished = code ? nextAttempt === undefined : submitted.length > 0;
  const disabled = !canAnswer || !ready || !active || expired || finished || busy;
  const finalPoint = submitted[0] && map ? readMapPoint(submitted[0].value) : null;

  useEffect(() => {
    if (!canAnswer || !responseId || !active) return;
    return onSnapshot(query(collection(db, "sessions", sessionId, "answers"),
      where("testId", "==", testId), where(individual ? "authUid" : "teamId", "==", responseId), where("roundKind", "==", kind)),
    (snapshot) => {
      setSubmitted(snapshot.docs.map((response) => ({ value: String(response.data().value ?? ""), attempt: String(response.data().attempt ?? "") })));
      setReady(true);
    }, () => setError("No se pudieron cargar las respuestas."));
  }, [active, canAnswer, individual, kind, responseId, sessionId, testId]);

  function select(index: number) {
    setSelected((previous) => previous.includes(index) ? previous.filter((item) => item !== index) : previous.length < 4 ? [...previous, index] : previous);
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (disabled) return;
    const value = map && point ? writeMapPoint(point) : connections && groups.length === 4
      ? groups.map((group) => group.map((index) => index.toString(16)).join("")).join("-") : answer.trim();
    if (!value || (code && !/^\d{4}$/.test(value))) return;
    setBusy(true);
    setError("");
    try {
      const key = testId + "_" + responseId + (code ? "_code_" + nextAttempt : "");
      await setDoc(doc(db, "sessions", sessionId, "answers", key), {
        testId, teamId, authUid: userId, participantName: displayName,
        roundKind: kind, value, submittedAt: serverTimestamp(), reviewed: false,
        ...(code ? { attempt: nextAttempt } : {}),
      });
      setAnswer("");
    } catch {
      setError("No se pudo enviar. Comprueba si la ronda sigue abierta.");
    } finally { setBusy(false); }
  }

  if (auction && state.auction) return (
    <AuctionTurnPlayer key={state.auction.turnId} sessionId={sessionId} testId={testId}
      state={state} ownerId={responseId} canAnswer={canAnswer} content={content} oral={oral} />
  );

  if (kind === "hot_potato") return <div className="mt-4 rounded-2xl bg-[#F6EEDC] p-4 text-center">
    <strong>{content}</strong>
    <p className="mt-2 text-sm">{state.status === "done" ? state.teamId === teamId ? "¡Os ha explotado la patata!" : "La patata ha explotado." :
      state.status === "running" && state.teamId === teamId ? "¡Tenéis la patata!" : "Mira la TV para seguir el turno."}</p>
  </div>;
  if (oral) return <p className="mt-4 rounded-xl bg-white/70 p-3 text-sm font-bold">
    {auction && active ? "Dile tu puja al presentador." : "Responded en voz alta. El presentador dirige la prueba."}
  </p>;

  const board = connections ? readConnectionBoard(content) : [];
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
    {connections && <>
      <p className="text-sm font-bold">Selecciona cuatro palabras que tengan algo en común y forma un grupo.</p>
      <div className="grid grid-cols-4 gap-1.5">
        {board.map((word, index) => {
          const grouped = groups.findIndex((group) => group.includes(index));
          const picked = selected.includes(index);
          return <button type="button" key={word} aria-pressed={picked} disabled={disabled || grouped >= 0} onClick={() => select(index)}
            className={"min-h-12 break-words rounded-lg border px-1 py-2 text-xs font-black " + (grouped >= 0 ? ["bg-[#E8BE50]", "bg-[#B9D2AC]", "bg-[#BFD9E9]", "bg-[#E3CBE1]"][grouped] : picked ? "bg-[#173F32] text-white" : "bg-white")}>{word}</button>;
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={disabled || selected.length !== 4} onClick={() => { setGroups([...groups, selected]); setSelected([]); }}>Formar grupo ({groups.length}/4)</button>
        {groups.length > 0 && <button type="button" aria-label="Deshacer último grupo" className={button} disabled={disabled} onClick={() => { setGroups(groups.slice(0, -1)); setSelected([]); }}><RotateCcw size={16} /></button>}
      </div>
    </>}
    {code && <>
      <ol className="grid list-decimal gap-2 rounded-xl bg-[#F6EEDC] py-3 pl-9 pr-3 text-sm font-bold">{lines(content).map((clue, index) => <li key={index}>{clue}</li>)}</ol>
      <label className="block text-sm font-bold">Código de cuatro dígitos
        <input disabled={disabled} inputMode="numeric" maxLength={4} value={answer} onChange={(event) => setAnswer(event.target.value.replace(/\D/g, ""))}
          className="mt-2 w-full rounded-xl border bg-white p-3 text-center font-mono text-2xl tracking-[.5em]" />
      </label>
    </>}
    {kind === "hidden_ad" && <label className="block text-sm font-bold">¿Qué se anunciaba en el vídeo de la TV?
      <input disabled={disabled} maxLength={160} value={answer} onChange={(event) => setAnswer(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3" />
    </label>}
    {!canAnswer ? <p className="text-sm">El anfitrión de tu equipo envía la respuesta.</p> : active && <>
      <button type="submit" className={button + " flex w-full items-center justify-center gap-2"} disabled={disabled || (map ? !point : connections ? groups.length !== 4 : code ? answer.length !== 4 : !answer.trim())}>
        {map && <MapPin size={16} />}{finished ? code ? "Intentos agotados" : "Respuesta enviada" : expired ? "Tiempo terminado" : busy ? "Enviando…" : map ? "Confirmar ubicación" : auction ? "Confirmar puja" : code ? "Probar código" : "Enviar respuesta"}
      </button>
      {code && <p role="status" className="text-center text-xs font-bold">{submitted.length} de {CODE_ATTEMPTS.length} intentos enviados</p>}
    </>}
    {error && <p role="alert" className="text-sm font-bold text-[#9B4E3D]">{error}</p>}
  </form>;
}
