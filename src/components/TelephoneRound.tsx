import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import type { Auth } from "firebase/auth";
import { ArrowDown, Eraser, Send } from "lucide-react";
import { auth } from "@/lib/firebase";
import { TurnCountdown } from "./PerformanceStage";
import { TELEPHONE_BOARD, TELEPHONE_MAX_PLAYERS, TELEPHONE_MAX_STROKES, TELEPHONE_MAX_WORD, TELEPHONE_MIN_PLAYERS,
  telephoneTurnCount, type TelephoneContribution, type TelephoneEntry, type TelephonePlayer, type TelephoneProgress } from "@/lib/telephone";

const button = "rounded-xl bg-[#E8BE50] px-4 py-2 font-black text-[#173F32] disabled:opacity-40";
type Scope = { sessionId: string; testId: string; progress?: TelephoneProgress | null };

function useTelephoneExpiry(sessionId: string, testId: string, progress: TelephoneProgress | null | undefined, enabled: boolean) {
  useEffect(() => {
    if (!enabled || !progress?.endsAt || progress.kind === "done") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const expire = () => {
      void telephone(auth, { sessionId, testId, progress }, "expire").catch(() => {
        if (!stopped) timer = setTimeout(expire, 3000);
      });
    };
    timer = setTimeout(expire, Math.max(0, progress.endsAt - Date.now()) + 250);
    return () => { stopped = true; clearTimeout(timer); };
  }, [sessionId, testId, progress, enabled]);
}

async function telephone<T>(identity: Auth, { sessionId, testId, progress }: Scope, action: string, fields: Record<string, unknown> = {}) {
  const token = await identity.currentUser?.getIdToken();
  if (!token) throw new Error("Vuelve a entrar en la sesión.");
  const response = await fetch("/api/telephone", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ sessionId, testId, id: progress?.id, cursor: progress?.cursor, action, ...fields }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "No se pudo completar la acción.");
  return result as T;
}

function TelephoneDrawing({ paths, onDown, onMove, onUp }: {
  paths: string[];
  onDown?: (event: PointerEvent<SVGSVGElement>) => void;
  onMove?: (event: PointerEvent<SVGSVGElement>) => void;
  onUp?: (event: PointerEvent<SVGSVGElement>) => void;
}) {
  return <svg role="img" aria-label={onDown ? "Pizarra para el teléfono roto" : "Dibujo de la cadena"}
    viewBox={`0 0 ${TELEPHONE_BOARD.width} ${TELEPHONE_BOARD.height}`}
    className={`block w-full rounded-xl bg-[#FFFDF4] ${onDown ? "touch-none select-none" : ""}`}
    onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={onUp}>
    <g fill="none" stroke="#173F32" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
      {paths.map((path, index) => <path key={index} d={path} />)}
    </g>
  </svg>;
}

type Point = { x: number; y: number };
function pathFor(points: Point[]) {
  return points.map(({ x, y }, i) => (i ? "L" : "M") + x + " " + y).join("");
}

function TelephoneDraft({ send, busy }: { send: (paths: string[]) => void; busy: boolean }) {
  const [paths, setPaths] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const pointer = useRef<number | null>(null);
  const points = useRef<Point[]>([]);
  function point(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = (value: number, min: number, range: number, size: number) => Math.round(size * Math.max(0, Math.min(1, (value - min) / range)));
    return { x: scale(event.clientX, rect.left, rect.width, TELEPHONE_BOARD.width), y: scale(event.clientY, rect.top, rect.height, TELEPHONE_BOARD.height) };
  }
  return <div className="space-y-3">
    <TelephoneDrawing paths={draft ? [...paths, draft] : paths}
      onDown={event => {
        if (busy || pointer.current !== null || event.button !== 0 || paths.length >= TELEPHONE_MAX_STROKES) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        const first = point(event);
        points.current = [first, first];
        setDraft(pathFor(points.current));
      }}
      onMove={event => {
        if (pointer.current !== event.pointerId) return;
        const next = point(event);
        const previous = points.current.at(-1)!;
        if (Math.hypot(next.x - previous.x, next.y - previous.y) < 3) return;
        if (points.current.length === 40) points.current = points.current.filter((_, i) => i % 2 === 0);
        points.current.push(next);
        setDraft(pathFor(points.current));
      }}
      onUp={event => {
        if (pointer.current !== event.pointerId) return;
        pointer.current = null;
        const path = pathFor(points.current);
        setPaths(previous => [...previous, path]);
        setDraft("");
      }} />
    <div className="flex flex-wrap justify-between gap-2">
      <button type="button" className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 font-bold"
        disabled={busy || !paths.length || Boolean(draft)} onClick={() => setPaths(paths.slice(0, -1))}><Eraser size={16} /> Deshacer trazo</button>
      <button type="button" className={button} disabled={busy || !paths.length || Boolean(draft)}
        onClick={() => send(paths)}><Send size={16} className="mr-2 inline" /> Enviar dibujo</button>
    </div>
    {paths.length >= TELEPHONE_MAX_STROKES && <p className="text-sm">Has llenado la pizarra. Envía el dibujo o deshaz un trazo.</p>}
  </div>;
}

export function TelephoneHost({ sessionId, testId, progress, people, teams }: Scope & { people: TelephonePlayer[]; teams: { id: string; name: string }[] }) {
  useTelephoneExpiry(sessionId, testId, progress, true);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const order = selected.filter(id => people.some(person => person.id === id));
  const groups = [...new Set(people.map(person => person.teamId || ""))];
  const playingTeams = [...new Set(order.map(id => people.find(person => person.id === id)?.teamId || ""))];
  const teamOrder = (teamId: string) => order.filter(id => people.some(person => person.id === id && (person.teamId || "") === teamId));
  async function send(action: string) {
    setBusy(true);
    setError("");
    try { await telephone(auth, { sessionId, testId, progress }, action, { players: order }); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo actualizar el turno."); }
    finally { setBusy(false); }
  }
  return <section className="mt-4 space-y-3 rounded-2xl bg-[#DCE9DF] p-4 text-[#173F32]">
    {progress ? <>
      <TelephoneStatus progress={progress} />
      {progress.kind === "done"
        ? <button className={button} disabled={busy} onClick={() => void send("reveal")}>Revelar cadena en TV</button>
        : <button className="rounded-xl border px-3 py-2 font-bold" disabled={busy}
          onClick={() => void send("skip")}>Saltar turno</button>}
    </> : <>
      <h4 className="font-black">Orden de participación</h4>
      <p className="text-sm">Selecciona de 2 a 10 personas por equipo, en su orden de turno. Si hacen falta más turnos, repetirán. La definición final la hará alguien que no vio la frase original.</p>
      {playingTeams.length > 0 && <p className="text-sm font-bold">Cada equipo jugará {telephoneTurnCount(playingTeams.map(teamId => teamOrder(teamId).length))} turnos, terminando con una definición.</p>}
      {groups.map(teamId => {
        const selectedTeam = teamOrder(teamId);
        const position = playingTeams.indexOf(teamId);
        return <fieldset key={teamId} className="rounded-xl border p-3">
          <legend className="px-1 font-bold">{position >= 0 ? (position + 1) + ". " : ""}{teams.find(team => team.id === teamId)?.name || "Sin equipo"}</legend>
          <div className="flex flex-wrap gap-2">
            {people.filter(person => (person.teamId || "") === teamId).map(person => <button key={person.id} type="button" aria-pressed={order.includes(person.id)}
              disabled={busy || (!order.includes(person.id) && (selectedTeam.length >= TELEPHONE_MAX_PLAYERS || order.length >= 200))}
              className={`rounded-lg border px-3 py-2 text-sm font-bold ${order.includes(person.id) ? "bg-[#173F32] text-white" : "bg-white"}`}
              onClick={() => setSelected(order.includes(person.id) ? order.filter(id => id !== person.id) : [...order, person.id])}>
              {order.includes(person.id) && (selectedTeam.indexOf(person.id) + 1) + ". "}{person.name}
            </button>)}
          </div>
        </fieldset>;
      })}
      {!people.length && <p>Esperando a que se conecten los participantes.</p>}
      <button className={button} disabled={busy || !playingTeams.length || playingTeams.some(teamId => teamOrder(teamId).length < TELEPHONE_MIN_PLAYERS)}
        onClick={() => void send("start")}>Empezar cadena</button>
    </>}
    {error && <p role="alert" className="font-bold text-[#9B4E3D]">{error}</p>}
  </section>;
}

export function TelephoneStatus({ progress }: { progress?: TelephoneProgress | null }) {
  return <div role="status" className="space-y-1">
    {progress?.teamName && <p className="font-bold">{progress.teamName}</p>}
    <p className="text-xl font-black">{!progress ? "Preparando la cadena…" : progress.kind === "done" ? "¡Cadena completa!" : `Turno ${progress.cursor + 1} de ${progress.count} · ${progress.name}`}</p>
    {progress && progress.kind !== "done" && <p className="font-bold">{progress.kind === "drawing" ? "Está dibujando" : "Está interpretando un dibujo"}</p>}
    {progress?.kind !== "done" && progress?.endsAt && <TurnCountdown endsAt={progress.endsAt} />}
  </div>;
}

export function TelephoneMobile({ sessionId, testId, progress }: Scope) {
  const [entry, setEntry] = useState<TelephoneEntry>();
  const [word, setWord] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const acting = !!progress?.actorId && progress.actorId === auth.currentUser?.uid;
  useTelephoneExpiry(sessionId, testId, progress, acting);
  useEffect(() => {
    if (!acting) return;
    let live = true;
    void telephone<{ entry: TelephoneEntry }>(auth, { sessionId, testId, progress }, "read").then(result => {
      if (live) setEntry(result.entry);
    }).catch(failure => { if (live) setLoadError(failure.message); });
    return () => { live = false; };
  }, [acting, sessionId, testId, progress, retry]);
  async function submit(value: string | string[]) {
    setBusy(true);
    setError("");
    try { await telephone(auth, { sessionId, testId, progress }, "submit", { value }); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo enviar."); setBusy(false); }
  }
  return <section className="mt-4 space-y-3 rounded-2xl bg-[#DCE9DF] p-4 text-[#173F32]">
    <TelephoneStatus progress={progress} />
    {acting && !entry && (loadError ? <p role="alert">{loadError} <button type="button" className={button}
      onClick={() => { setLoadError(""); setRetry(retry + 1); }}>Reintentar</button></p> : <p>Cargando tu turno…</p>)}
    {acting && entry?.kind === "word" && <>
      <p className="text-xl font-black">Dibuja: {entry.text}</p>
      <TelephoneDraft busy={busy} send={value => void submit(value)} />
    </>}
    {acting && entry?.kind === "drawing" && <form className="space-y-3" onSubmit={(event: FormEvent) => { event.preventDefault(); void submit(word.trim()); }}>
      <TelephoneDrawing paths={entry.paths} />
      <label className="block font-bold">¿Qué ves en el dibujo?
        <input value={word} onChange={event => setWord(event.target.value)} maxLength={TELEPHONE_MAX_WORD} required
          className="mt-1 block w-full rounded-xl bg-white px-3 py-2" />
      </label>
      <button className={button} disabled={busy || !word.trim()}>Enviar interpretación</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function TelephoneHistory({ sessionId, testId, progress, identity = auth }: Scope & { identity?: Auth }) {
  const [frame, setFrame] = useState<TelephoneRevealFrame>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    async function readFrame() {
      try {
        const result = await telephone<TelephoneRevealFrame>(identity, { sessionId, testId, progress }, "history");
        if (!live) return;
        setFrame(result);
        if (result.nextIn) timer = setTimeout(readFrame, result.nextIn);
      } catch (failure) {
        if (live) setError(failure instanceof Error ? failure.message : "No se pudo cargar la cadena.");
      }
    }
    void readFrame();
    return () => { live = false; clearTimeout(timer); };
  }, [identity, sessionId, testId, progress, retry]);
  if (error) return <p role="alert">{error} <button type="button" className={button}
    onClick={() => { setError(""); setRetry(retry + 1); }}>Reintentar</button></p>;
  if (!frame) return <p role="status">Cargando la cadena…</p>;
  const entries = frame.entries;
  if (!entries) return <section aria-label="Revelación de Teléfono roto" className="mx-auto mt-4 w-full max-w-5xl space-y-4 rounded-3xl bg-[#DCE9DF] p-4 text-center text-[#173F32] md:p-6">
    {frame.original?.kind === "word" ? <>
      <h2 className="text-xl font-black">La frase original</h2>
      <p className="wrap-anywhere text-3xl font-black md:text-5xl">{frame.original.text}</p>
    </> : <>
      <h2 className="text-2xl font-black">{frame.team}</h2>
      {frame.contribution ? <>
        <p className="font-bold">{frame.contribution.entry.kind === "drawing" ? "Dibujo" : "Interpretación"} de {frame.contribution.author}</p>
        {frame.contribution.entry.kind === "drawing"
          ? <div className="mx-auto max-w-xl"><TelephoneDrawing paths={frame.contribution.entry.paths} /></div>
          : <p className="wrap-anywhere text-3xl font-black md:text-5xl">{frame.contribution.entry.text}</p>}
      </> : <p>Este equipo no envió aportaciones.</p>}
    </>}
  </section>;
  const seed = entries[0]?.entry;
  const last = entries.at(-1)?.entry;
  return <section aria-label="Cadena revelada" className="mx-auto mt-4 w-full max-w-5xl space-y-4 rounded-3xl bg-[#DCE9DF] p-4 text-[#173F32] md:p-6">
    {seed?.kind === "word" && <div className="grid gap-3 text-center sm:grid-cols-2">
      <div className="rounded-2xl bg-[#FFFDF4] p-4"><p className="font-bold">Palabra inicial</p><p className="break-words text-2xl font-black">{seed.text}</p></div>
      <div className="rounded-2xl bg-[#F7DC88] p-4"><p className="font-bold">Resultado final</p>
        {entries.length <= 1 ? <p>No se enviaron dibujos ni palabras.</p> : last?.kind === "word" ? <p className="break-words text-2xl font-black">{last.text}</p>
          : last && <div className="mx-auto max-w-52"><TelephoneDrawing paths={last.paths} /></div>}
      </div>
    </div>}
    {entries.length > 1 && <ol className="grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
      {entries.slice(1).map(({ author, entry }, i) => <li key={i} className="rounded-xl bg-white/80 p-3">
        <p className="mb-2 flex items-center gap-2 text-sm font-bold"><ArrowDown size={16} /> {i + 1}. {author}</p>
        {entry.kind === "word" ? <p className="break-words text-lg font-black">{entry.text}</p> : <TelephoneDrawing paths={entry.paths} />}
      </li>)}
    </ol>}
  </section>;
}

type TelephoneRevealFrame = { entries?: TelephoneContribution[]; team?: string; contribution?: TelephoneContribution | null; original?: TelephoneEntry; nextIn?: number };
