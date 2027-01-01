import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { Eraser, Maximize, Minimize, Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { PerformanceMove } from "./PerformanceMove";
import { db } from "@/lib/firebase";
import { readTimestampMillis } from "@/lib/domain";
import { readTabooCard, type PerformanceTurn } from "@/lib/rounds";

const BOARD_WIDTH = 1000;
const BOARD_HEIGHT = 625;
const POINTS_PER_CHUNK = 48;
const STROKE_PATTERN = /^M\d{1,4} \d{1,3}(?:L\d{1,4} \d{1,3}){1,47}$/;
const BOARD_COLOR = "#FFFDF4";
type Point = { x: number; y: number };
type DrawingTool = "pen" | "eraser";
type DrawingStroke = { path: string; tool: DrawingTool };

function useRemaining(endsAt: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const tick = window.setInterval(() => setNow(Date.now()), 200);
    return () => { window.clearTimeout(initial); window.clearInterval(tick); };
  }, [endsAt]);
  return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : Infinity;
}

export function TurnCountdown({ endsAt }: { endsAt: number }) {
  const seconds = useRemaining(endsAt);
  if (!endsAt) return null;
  return <p role="timer" className="text-xl font-black tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>;
}

function strokePath(points: Point[]) {
  return points.map(({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`).join("");
}

export function DrawingBoard({ sessionId, turn, tool, firestore=db }: { sessionId: string; turn: PerformanceTurn; tool?: DrawingTool; firestore?: typeof db }) {
  const [strokes, setStrokes] = useState<(DrawingStroke & { id: string })[]>([]);
  const [liveStroke, setLiveStroke] = useState<DrawingStroke | null>(null);
  const [error, setError] = useState("");
  const points = useRef<Point[]>([]);
  const pointer = useRef<number | null>(null);
  const currentTool = useRef<DrawingTool>("pen");
  const timer = useRef<number | null>(null);
  const turnId = turn.id;

  useEffect(() => onSnapshot(collection(firestore, "sessions", sessionId, "performanceDrawings", turnId, "strokes"), { includeMetadataChanges: true }, (snapshot) => {
    const ordered = snapshot.docs.flatMap((stroke) => {
      const { path, tool, createdAt } = stroke.data({ serverTimestamps: "estimate" });
      if (typeof path !== "string" || !STROKE_PATTERN.test(path)) return [];
      return [{
        id: stroke.id,
        path,
        tool: tool === "eraser" ? "eraser" as const : "pen" as const,
        createdAt: readTimestampMillis(createdAt),
        pending: Number(stroke.metadata.hasPendingWrites),
      }];
    });
    ordered.sort((first, second) => first.pending - second.pending || first.createdAt - second.createdAt || first.id.localeCompare(second.id));
    setStrokes(ordered);
  }, () => setError("No se pudo conectar con el dibujo.")), [firestore, sessionId, turnId]);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  function flush() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (points.current.length < 2) return;
    const path = strokePath(points.current);
    points.current = pointer.current === null ? [] : points.current.slice(-1);
    setLiveStroke(null);
    if (turn.endsAt && Date.now() >= turn.endsAt) return;
    const chunk = doc(collection(db, "sessions", sessionId, "performanceDrawings", turnId, "strokes"));
    void setDoc(chunk, { path, tool: currentTool.current, createdAt: serverTimestamp() }).catch(() => {
      if (!turn.endsAt || Date.now() < turn.endsAt) setError("No se pudo enviar un trazo. Comprueba la conexión.");
    });
  }

  function pointAt(event: PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * BOARD_WIDTH),
      y: Math.round(Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * BOARD_HEIGHT),
    };
  }

  function finishStroke(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    flush();
  }

  function renderStroke(stroke: DrawingStroke, key: string) {
    const erase = stroke.tool === "eraser";
    return <path key={key} d={stroke.path} stroke={erase ? BOARD_COLOR : "#173F32"} strokeWidth={erase ? 36 : 6} />;
  }

  return (
    <div className="noshe-drawing-board">
      <div className="noshe-drawing-surface">
        <svg
          role="img"
          aria-label={tool ? "Pizarra para dibujar con el dedo" : `Dibujo en directo de ${turn.teamName}`}
          viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
          className={`mx-auto block w-full rounded-2xl ${tool ? "touch-none select-none" : ""}`}
          style={{ backgroundColor: BOARD_COLOR }}
          onPointerDown={(event) => {
            if (!tool || event.button !== 0 || (turn.endsAt && Date.now() >= turn.endsAt) || pointer.current !== null) return;
            pointer.current = event.pointerId;
            currentTool.current = tool;
            event.currentTarget.setPointerCapture(event.pointerId);
            const point = pointAt(event);
            points.current = [point, point];
            setLiveStroke({ path: strokePath(points.current), tool });
          }}
          onPointerMove={(event) => {
            if (pointer.current !== event.pointerId || (turn.endsAt && Date.now() >= turn.endsAt)) return;
            points.current.push(pointAt(event));
            setLiveStroke({ path: strokePath(points.current), tool: currentTool.current });
            if (points.current.length >= POINTS_PER_CHUNK) flush();
            else if (timer.current === null) timer.current = window.setTimeout(flush, 90);
          }}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onLostPointerCapture={finishStroke}
        >
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {strokes.map((stroke) => renderStroke(stroke, stroke.id))}
            {liveStroke && renderStroke(liveStroke, "live")}
          </g>
        </svg>
      </div>
      {error && <p role="status" className="mt-2 text-sm font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}

function DrawingWorkspace({ sessionId, turn, prompt }: { sessionId: string; turn: PerformanceTurn; prompt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  const promptId = useId();
  const [tool, setTool] = useState<DrawingTool>("pen");
  const [expanded, setExpanded] = useState(false);

  function setFullscreen(next: boolean) {
    const panel = dialog.current;
    if (!panel) return;
    panel.close();
    if (next) panel.showModal();
    else panel.show();
    setExpanded(next);
    fullscreenButton.current?.focus({ preventScroll: true });
  }

  const active = "flex min-h-10 items-center gap-1.5 rounded-xl bg-[#173F32] px-3 text-xs font-bold text-white";
  const inactive = "flex min-h-10 items-center gap-1.5 rounded-xl border border-[#173F32]/20 bg-white/70 px-3 text-xs font-bold";

  return (
    <dialog
      ref={dialog}
      open
      aria-labelledby={promptId}
      className="noshe-drawing-workspace"
      onCancel={(event) => {
        event.preventDefault();
        setFullscreen(false);
      }}
    >
      <div className="flex items-start justify-between gap-2 px-1">
        <p id={promptId} aria-live="polite" className="max-h-24 overflow-auto break-words font-black">
          Dibujo {turn.card + 1} de {turn.cards} · {prompt}
        </p>
        <TurnCountdown endsAt={turn.endsAt} />
      </div>
      <DrawingBoard key={turn.id} sessionId={sessionId} turn={turn} tool={tool} />
      <div className="flex flex-wrap justify-between gap-1.5">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setTool("pen")} aria-pressed={tool === "pen"} className={tool === "pen" ? active : inactive}>
            <Pencil size={16} aria-hidden="true" /> Lápiz
          </button>
          <button type="button" onClick={() => setTool("eraser")} aria-pressed={tool === "eraser"} className={tool === "eraser" ? active : inactive}>
            <Eraser size={16} aria-hidden="true" /> Goma
          </button>
        </div>
        <PerformanceMove key={turn.id} sessionId={sessionId} turnId={turn.id} action="skip" />
        <button ref={fullscreenButton} type="button" onClick={() => setFullscreen(!expanded)} aria-expanded={expanded} className={inactive}>
          {expanded ? <><Minimize size={16} aria-hidden="true" /> Salir de pantalla completa</> : <><Maximize size={16} aria-hidden="true" /> Pantalla completa</>}
        </button>
      </div>
    </dialog>
  );
}

export function PerformancePlayer({ sessionId, turn, userId, teamId, drawing, taboo, oral }: { teamId: string | null; sessionId: string; turn: PerformanceTurn; userId: string; drawing: boolean; taboo?: boolean; oral: boolean }) {
  const [loaded, setLoaded] = useState<{ id: string; text: string } | null>(null);
  const prompt = loaded?.id === turn.id ? loaded.text : "";
  const failed = loaded?.id === turn.id && !prompt;
  const seconds = useRemaining(turn.endsAt);
  const performer = turn.performerUid === userId;
  const judge = Boolean(taboo && teamId && teamId !== turn.teamId);
  const stillPlaying = seconds > 0;
  const card = taboo && prompt ? readTabooCard(prompt) : null;
  useEffect(() => {
    if ((!performer && !judge) || !stillPlaying) return;
    return onSnapshot(doc(db, "sessions", sessionId, "performancePrompts", turn.id), {includeMetadataChanges:true}, (snapshot) => {
      const text = snapshot.data()?.text;
      if (snapshot.metadata.fromCache) return;
      setLoaded({ id: turn.id, text: typeof text === "string" ? text : "" });
    }, () => {
      setLoaded({ id: turn.id, text: "" });
    });
  }, [sessionId, turn.id, performer, judge, stillPlaying]);
  if (performer && stillPlaying && drawing) {
    return (
      <div className="mt-4 rounded-2xl bg-white/70 p-2 text-[#173F32]">
        <DrawingWorkspace sessionId={sessionId} turn={turn} prompt={prompt || (failed ? "No se pudo cargar la palabra." : "Cargando…")} />
      </div>
    );
  }
  return (
    <div className="mt-4 space-y-3 rounded-2xl bg-white/70 p-4 text-[#173F32]">
      <p className="font-black">Turno de {turn.teamName}</p>
      <TurnCountdown endsAt={turn.endsAt} />
      {!stillPlaying ? <p>Se acabó el turno.</p> : performer || judge ? (
        <>
          {card ? (
            <div className="rounded-2xl bg-[#F6EEDC] p-4 text-[#173F32]">
              <p className="text-sm font-bold">{judge ? "Palabra del equipo rival" : "Describe esta palabra"}</p>
              <p className="mt-1 text-2xl font-black">{card.word}</p>
              <p className="mt-3 text-sm font-bold">Palabras prohibidas</p>
              <ul className="mt-1 flex flex-wrap gap-2">{card.forbidden.map((word) => <li key={word} className="rounded-full bg-[#FBE5DF] px-2 py-1 font-black">{word}</li>)}</ul>
            </div>
          ) : <p className="font-black">{drawing ? "Dibuja" : taboo ? "Describe" : "Representa con mímica"}: {prompt || (failed ? "No se pudo cargar la consigna." : "Cargando…")}</p>}
          {!drawing && prompt && <PerformanceMove sessionId={sessionId} turnId={turn.id} action={judge ? "invalid" : "skip"} />}
        </>
      ) : <p>{turn.performerName} {drawing ? "dibuja en la pantalla" : taboo ? "explica una palabra" : "hace la mímica"}. {oral ? "Su equipo responde en voz alta." : "Su equipo puede responder desde el móvil."}</p>}
    </div>
  );
}
