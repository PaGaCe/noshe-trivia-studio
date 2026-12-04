import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { db } from "@/lib/firebase";
import type { PerformanceTurn } from "@/lib/rounds";

const BOARD_WIDTH = 1000;
const BOARD_HEIGHT = 625;
const POINTS_PER_CHUNK = 48;
const STROKE_PATTERN = /^M\d{1,4} \d{1,3}(?:L\d{1,4} \d{1,3}){1,47}$/;
type Point = { x: number; y: number };

function useRemaining(endsAt: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const tick = window.setInterval(() => setNow(Date.now()), 200);
    return () => { window.clearTimeout(initial); window.clearInterval(tick); };
  }, [endsAt]);
  return now ? Math.min(60, Math.max(0, Math.ceil((endsAt - now) / 1000))) : 60;
}

export function TurnCountdown({ endsAt }: { endsAt: number }) {
  const seconds = useRemaining(endsAt);
  return <p role="timer" className="text-xl font-black tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>;
}

function strokePath(points: Point[]) {
  return points.map(({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`).join("");
}

export function DrawingBoard({ sessionId, turn, editable = false }: { sessionId: string; turn: PerformanceTurn; editable?: boolean }) {
  const [strokes, setStrokes] = useState<string[]>([]);
  const [livePath, setLivePath] = useState("");
  const [error, setError] = useState("");
  const remaining = useRemaining(turn.endsAt);
  const points = useRef<Point[]>([]);
  const pointer = useRef<number | null>(null);
  const timer = useRef<number | null>(null);
  const turnId = turn.id;

  useEffect(() => onSnapshot(collection(db, "sessions", sessionId, "performanceDrawings", turnId, "strokes"), (snapshot) => {
    setStrokes(snapshot.docs.map((stroke) => stroke.data().path as unknown).filter((path): path is string => typeof path === "string" && STROKE_PATTERN.test(path)));
  }, () => setError("No se pudo conectar con el dibujo.")), [sessionId, turnId]);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  function flush() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (points.current.length < 2) return;
    const path = strokePath(points.current);
    points.current = pointer.current === null ? [] : points.current.slice(-1);
    setLivePath("");
    if (Date.now() >= turn.endsAt) return;
    const chunk = doc(collection(db, "sessions", sessionId, "performanceDrawings", turnId, "strokes"));
    void setDoc(chunk, { path }).catch(() => {
      if (Date.now() < turn.endsAt) setError("No se pudo enviar un trazo. Comprueba la conexión.");
    });
  }

  function pointAt(event: PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * BOARD_WIDTH),
      y: Math.round(Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * BOARD_HEIGHT),
    };
  }

  return (
    <div>
      <svg
        role="img" aria-label={editable ? "Pizarra para dibujar con el dedo" : `Dibujo en directo de ${turn.teamName}`}
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        className={`mx-auto block w-full rounded-2xl bg-[#FFFDF4] ${editable ? "touch-none" : ""}`}
        onPointerDown={(event) => {
          if (!editable || Date.now() >= turn.endsAt || pointer.current !== null) return;
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          const point = pointAt(event);
          points.current = [point, point];
          setLivePath(strokePath(points.current));
        }}
        onPointerMove={(event) => {
          if (pointer.current !== event.pointerId || Date.now() >= turn.endsAt) return;
          points.current.push(pointAt(event));
          setLivePath(strokePath(points.current));
          if (points.current.length >= POINTS_PER_CHUNK) flush();
          else if (timer.current === null) timer.current = window.setTimeout(flush, 90);
        }}
        onLostPointerCapture={(event) => {
          if (pointer.current !== event.pointerId) return;
          pointer.current = null;
          flush();
        }}
      >
        <g fill="none" stroke="#173F32" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((path, index) => <path key={index} d={path} />)}
          {livePath && <path d={livePath} />}
        </g>
      </svg>
      {editable && <p className="mt-2 text-xs font-bold">{remaining ? "Dibuja con el dedo sobre la pizarra." : "Se acabó el tiempo."}</p>}
      {error && <p role="status" className="mt-2 text-sm font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}

export function PerformancePlayer({ sessionId, turn, userId, drawing }: { sessionId: string; turn: PerformanceTurn; userId: string; drawing: boolean }) {
  const [prompt, setPrompt] = useState("");
  const [failed, setFailed] = useState(false);
  const seconds = useRemaining(turn.endsAt);
  const performer = turn.performerUid === userId;
  const stillPlaying = seconds > 0;
  useEffect(() => {
    if (!performer || !stillPlaying) return;
    return onSnapshot(doc(db, "sessions", sessionId, "performancePrompts", turn.id), (snapshot) => {
      const text = snapshot.data()?.text;
      if (typeof text === "string") setPrompt(text);
    }, () => setFailed(true));
  }, [sessionId, turn.id, performer, stillPlaying]);
  return (
    <div className="mt-4 space-y-3 rounded-2xl bg-white/70 p-4 text-[#173F32]">
      <p className="font-black">Turno de {turn.teamName}</p>
      <TurnCountdown endsAt={turn.endsAt} />
      {!stillPlaying ? <p>Se acabó el turno.</p> : performer ? (
        <>
          <p className="font-black">{drawing ? "Dibuja" : "Representa con mímica"}: {prompt || (failed ? "No se pudo cargar la consigna." : "Cargando…")}</p>
          {drawing && prompt && <DrawingBoard sessionId={sessionId} turn={turn} editable />}
        </>
      ) : <p>{turn.performerName} {drawing ? "dibuja en la pantalla" : "hace la mímica"}. Su equipo responde en voz alta.</p>}
    </div>
  );
}
