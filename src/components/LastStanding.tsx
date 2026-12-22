import { useEffect, useState } from "react";
import { Check, Timer, Trophy, X } from "lucide-react";
import { auth } from "@/lib/firebase";
import type { StandingView } from "@/lib/last-standing";

type Scope = { sessionId: string; testId: string; progress: StandingView | null };
type Action = "start" | "answer" | "correct" | "incorrect" | "timeout" | "draw" | "resume";
const button = "rounded-xl bg-[#E8BE50] px-4 py-2 font-black text-[#173F32] disabled:opacity-40";

async function command(sessionId: string, testId: string, action: Action, id?: string, turn?: number) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Vuelve a iniciar sesión.");
  const response = await fetch("/api/last-standing", { method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ sessionId, testId, action, id, turn }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "No se pudo actualizar el turno.");
  return result as { answer?: string };
}

function useTeamClock(endsAt: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!endsAt) return;
    const interval = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(interval);
  }, [endsAt]);
  return Math.max(0, endsAt - now);
}

function formatTime(ms: number) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function LastStandingScore({ progress, mobile = false }: { progress: StandingView | null; mobile?: boolean }) {
  const remaining = useTeamClock(progress?.endsAt || 0);
  if (!progress) return <p role="status" className="font-bold">Esperando a que el presentador ponga en marcha los relojes.</p>;
  const active = progress.teams.find(team => team.id === progress.teamId);
  const ownTurn = mobile && progress.actorId === auth.currentUser?.uid;
  return <section className="mx-auto w-full max-w-5xl space-y-3 rounded-2xl bg-[#F6EEDC] p-4 text-[#173F32]">
    {progress.status === "winner" ? <div className="flex items-center justify-center gap-3 text-2xl font-black md:text-4xl"><Trophy aria-hidden="true" /> Gana {active?.name}</div>
      : progress.status === "draw" ? <p className="text-2xl font-black">Empate</p>
      : progress.status === "exhausted" ? <p className="text-xl font-black">Pausa · se han agotado las imágenes</p>
      : <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <p className="text-lg font-black md:text-3xl">{active?.name} · {progress.actorName}</p>
        <span aria-label="Tiempo del equipo en turno" className="flex items-center gap-2 rounded-xl bg-[#E8BE50] px-3 py-1 text-xl font-black tabular-nums md:text-3xl"><Timer size={22} /> {formatTime(remaining)}</span>
        {ownTurn && <p className="w-full font-black">¡Te toca! Mira la TV y responde en voz alta.</p>}
      </div>}
    <ul className="flex flex-wrap justify-center gap-2" aria-label="Relojes de los equipos">
      {progress.teams.map(team => {
        const playing = progress.status === "running" && team.id === progress.teamId;
        const eliminated = !team.players || !team.ms;
        return <li key={team.id} className={`rounded-xl border px-3 py-2 text-sm font-bold ${playing ? "border-[#173F32] bg-[#DCE9DF]" : "border-[#173F32]/15 bg-white"}`}>
          {team.name} · <span className="tabular-nums">{formatTime(playing ? remaining : team.ms)}</span>
          {" · "}{eliminated ? "Eliminado" : `${team.players} en pie`}
        </li>;
      })}
    </ul>
  </section>;
}

export function LastStandingHost({ sessionId, testId, progress, extendable }: Scope & { extendable: boolean }) {
  const turn = progress?.turn;
  const id = progress?.id;
  const endsAt = progress?.endsAt;
  const status = progress?.status;
  const [response, setResponse] = useState<{ id?: string; turn?: number; answer?: string; error?: string }>();
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (status !== "running" || !id) return;
    let live = true;
    void command(sessionId, testId, "answer", id, turn).then(({ answer }) => {
      if (live) setResponse({ id, turn, answer });
    }).catch(error => { if (live) setResponse({ id, turn, error: error.message }); });
    return () => { live = false; };
  }, [sessionId, testId, id, turn, status, attempt]);

  useEffect(() => {
    if (!endsAt || status !== "running") return;
    let live = true;
    let timer: number;
    const expire = () => {
      void command(sessionId, testId, "timeout", id, turn).catch(() => {
        if (live) timer = window.setTimeout(expire, 1000);
      });
    };
    timer = window.setTimeout(expire, Math.max(0, endsAt - Date.now()) + 100);
    return () => { live = false; window.clearTimeout(timer); };
  }, [sessionId, testId, id, turn, endsAt, status]);

  async function send(action: Action) {
    setBusy(true);
    setError("");
    try { await command(sessionId, testId, action, id, turn); }
    catch (error) { setError(error instanceof Error ? error.message : "No se pudo actualizar."); }
    finally { setBusy(false); }
  }
  const current = response?.turn === turn && response?.id === id ? response : undefined;
  return <div className="mt-4 space-y-3 rounded-2xl bg-[#DCE9DF] p-4">
    <LastStandingScore progress={progress} />
    {!progress && <><p className="text-sm">Los equipos juegan por orden alfabético. En cada equipo empieza quien se unió antes.</p>
      <button type="button" className={button} disabled={busy} onClick={() => void send("start")}>Empezar ronda</button></>}
    {status === "running" && <>
      {current?.error ? <p role="alert">{current.error} <button type="button" onClick={() => setAttempt(attempt + 1)}>Reintentar</button></p>
        : <p className="font-black">{current?.answer ? `Respuesta esperada · ${current.answer}` : "Cargando respuesta esperada…"}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={busy} onClick={() => void send("correct")}><Check className="mr-1 inline" size={18} /> Correcta</button>
        <button type="button" className="rounded-xl bg-[#A13829] px-4 py-2 font-black text-white disabled:opacity-40" disabled={busy}
          onClick={() => void send("incorrect")}><X className="mr-1 inline" size={18} /> Incorrecta · −2 s</button>
      </div>
    </>}
    {status === "exhausted" && <>
      <p className="text-sm">{extendable ? "Los relojes están parados. Añade imágenes al final del banco en Studio o cierra la ronda en empate." : "Se han mostrado todas las imágenes de esta ronda. Puedes cerrarla en empate."}</p>
      <div className="flex flex-wrap gap-2">
        {extendable && <button type="button" className={button} disabled={busy} onClick={() => void send("resume")}>Continuar con más imágenes</button>}
        <button type="button" className={button} disabled={busy} onClick={() => void send("draw")}>Cerrar en empate</button>
      </div>
    </>}
    {error && <p role="alert" className="font-bold text-[#9B4E3D]">{error}</p>}
  </div>;
}
