/* eslint-disable @next/next/no-img-element -- Map tiles are requested directly by the browser. */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { writeMapPoint, type MapPoint } from "@/lib/advanced-rounds";

const TILE = 256;
const MAX_ZOOM = 19;
const MAX_LAT = 85.051128;
const TILE_SOURCE = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || "© OpenStreetMap contributors";
const TILE_CREDIT_URL = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION_URL || "https://www.openstreetmap.org/copyright";
const wrap = (value: number, cycle: number) => ((value % cycle) + cycle) % cycle;
const limit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const longitude = (value: number) => wrap(value + 180, 360) - 180;
const toWorld = ({ lat, lng }: MapPoint) => {
  const sine = Math.sin(limit(lat, -MAX_LAT, MAX_LAT) * Math.PI / 180);
  return { x: (lng + 180) / 360, y: (1 - Math.log((1 + sine) / (1 - sine)) / (2 * Math.PI)) / 2 };
};
const toPoint = (x: number, y: number): MapPoint => ({
  lng: longitude(x * 360 - 180),
  lat: limit(Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI, -MAX_LAT, MAX_LAT),
});

export type MapMarker = { point: MapPoint; label: string; caption: string; color: string };
type Camera = { x: number; y: number; zoom: number };
type Point = { x: number; y: number };
const defaultCamera = { ...toWorld({ lat: 25, lng: 0 }), zoom: 1 };

function fitMarkers(markers: MapMarker[], width: number, height: number) {
  if (!markers.length) return defaultCamera;
  const anchor = toWorld(markers[0].point);
  const projected = markers.map(({ point }) => {
    const value = toWorld(point);
    return { x: anchor.x + wrap(value.x - anchor.x + 0.5, 1) - 0.5, y: value.y };
  });
  const minX = Math.min(...projected.map(({ x }) => x)), maxX = Math.max(...projected.map(({ x }) => x));
  const minY = Math.min(...projected.map(({ y }) => y)), maxY = Math.max(...projected.map(({ y }) => y));
  const fit = Math.floor(Math.log2(Math.min(
    Math.max(100, width - 90) / Math.max(0.000001, (maxX - minX) * TILE),
    Math.max(75, height - 90) / Math.max(0.000001, (maxY - minY) * TILE),
  )));
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, zoom: limit(fit, 0, 16) };
}

export function TriviaMap({ value, markers = [], onPick, className = "" }: {
  value?: MapPoint | null;
  markers?: MapMarker[];
  onPick?: (point: MapPoint) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const grip = useRef({ x: 0, y: 0, moved: false, span: 0, zoom: 0 });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [cameraOverride, setCamera] = useState<Camera | null>(null);
  const [tileError, setTileError] = useState(false);
  const initialCamera = value ? { ...toWorld(value), zoom: 12 } : fitMarkers(markers, size.width, size.height);
  const camera = cameraOverride ?? initialCamera;
  const { zoom } = camera;
  const count = 2 ** zoom;
  const world = TILE * count;
  const left = camera.x * world - size.width / 2;
  const top = camera.y * world - size.height / 2;
  const tiles = [];
  if (size.width && size.height) {
    for (let x = Math.floor(left / TILE); x < Math.ceil((left + size.width) / TILE); x++) {
      for (let y = Math.max(0, Math.floor(top / TILE)); y < Math.min(count, Math.ceil((top + size.height) / TILE)); y++) {
        const url = TILE_SOURCE.replace("{z}", String(zoom)).replace("{x}", String(wrap(x, count))).replace("{y}", String(y));
        tiles.push(<img key={zoom + ":" + x + ":" + y} draggable={false} onError={() => setTileError(true)} alt="" src={url} referrerPolicy="strict-origin-when-cross-origin"
          className="pointer-events-none absolute max-w-none select-none" style={{ left: Math.round(x * TILE - left), top: Math.round(y * TILE - top), width: TILE, height: TILE }} />);
      }
    }
  }

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function pan(dx: number, dy: number) {
    setCamera((previous) => {
      const current = previous ?? camera;
      const scale = TILE * 2 ** current.zoom;
      return { ...current, x: wrap(current.x - dx / scale, 1), y: limit(current.y - dy / scale, 0, 1) };
    });
  }

  function changeZoom(next: number, x = size.width / 2, y = size.height / 2) {
    const level = limit(next, 0, MAX_ZOOM);
    if (level === zoom) return;
    const scale = TILE * 2 ** level;
    const dx = x - size.width / 2, dy = y - size.height / 2;
    setCamera({ x: camera.x + dx / world - dx / scale, y: limit(camera.y + dy / world - dy / scale, 0, 1), zoom: level });
  }

  function location(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button,a")) return;
    const point = location(event);
    pointers.current.set(event.pointerId, point);
    event.currentTarget.setPointerCapture(event.pointerId);
    const [first, second] = [...pointers.current.values()];
    grip.current = second
      ? { ...first, moved: true, zoom, span: Math.hypot(first.x - second.x, first.y - second.y) }
      : { ...point, moved: false, zoom, span: 0 };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const point = location(event);
    pointers.current.set(event.pointerId, point);
    const [first, second] = [...pointers.current.values()];
    if (second && grip.current.span > 0) {
      const span = Math.hypot(first.x - second.x, first.y - second.y);
      if (span > 0) changeZoom(grip.current.zoom + Math.round(Math.log2(span / grip.current.span)), (first.x + second.x) / 2, (first.y + second.y) / 2);
    } else {
      const dx = point.x - grip.current.x, dy = point.y - grip.current.y;
      if (!grip.current.moved && Math.hypot(dx, dy) < 5) return;
      pan(dx, dy);
      grip.current = { ...point, moved: true, zoom, span: 0 };
    }
  }

  function pointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    if (!grip.current.moved && event.type === "pointerup" && onPick) {
      const { x, y } = location(event);
      setCamera(camera);
      onPick(toPoint((left + x) / world, (top + y) / world));
    }
    const [remaining] = pointers.current.values();
    if (remaining) grip.current = { ...remaining, moved: true, zoom, span: 0 };
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    switch (event.key) {
      case "ArrowUp": pan(0, 65); break;
      case "ArrowDown": pan(0, -65); break;
      case "ArrowLeft": pan(65, 0); break;
      case "ArrowRight": pan(-65, 0); break;
      case "+": case "=": changeZoom(zoom + 1); break;
      case "-": changeZoom(zoom - 1); break;
      case "Enter": if (onPick) { setCamera(camera); onPick(toPoint(camera.x, camera.y)); } break;
      default: return;
    }
    event.preventDefault();
  }

  const pins: MapMarker[] = value ? [...markers, { point: value, label: "●", caption: "Punto seleccionado", color: "#b43945" }] : markers;
  const position = (point: MapPoint) => {
    const projected = toWorld(point);
    return { x: (camera.x + wrap(projected.x - camera.x + 0.5, 1) - 0.5) * world - left, y: projected.y * world - top };
  };
  const origin = markers[0] ? position(markers[0].point) : null;

  return (
    <div ref={containerRef}
      role="group" tabIndex={0} aria-label={onPick ? "Mapa interactivo. Usa las flechas y pulsa Intro para marcar el centro." : "Mapa de ubicaciones. Usa las flechas para desplazarte."}
      onKeyDown={handleKeys} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}
      className={"relative isolate touch-none overflow-hidden rounded-2xl bg-[#bfd9d9] text-[#173F32] outline-offset-2 " + className}>
      {tiles}
      {origin && <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        {markers.slice(1).map((mark) => {
          const finish = position(mark.point);
          return <line key={mark.label} x1={origin.x} y1={origin.y} x2={finish.x} y2={finish.y} stroke={mark.color} strokeWidth={3} strokeDasharray="7 5" />;
        })}
      </svg>}
      {pins.map((marker) => {
        const { x, y } = position(marker.point);
        return <span key={marker.label} title={marker.caption} className="pointer-events-none absolute grid min-h-7 min-w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white px-1 text-xs font-black text-white shadow-md"
          style={{ left: x, top: y, backgroundColor: marker.color }}>{marker.label}</span>;
      })}
      <div className="absolute left-2 top-2 grid gap-1">
        <button type="button" className="rounded-lg bg-white p-2 shadow disabled:opacity-50" onClick={() => changeZoom(zoom + 1)} disabled={zoom >= MAX_ZOOM} aria-label="Acercar"><Plus size={18} /></button>
        <button type="button" className="rounded-lg bg-white p-2 shadow disabled:opacity-50" onClick={() => changeZoom(zoom - 1)} disabled={zoom <= 0} aria-label="Alejar"><Minus size={18} /></button>
        <button type="button" className="rounded-lg bg-white p-2 shadow" onClick={() => { setCamera(null); setTileError(false); }} aria-label="Centrar mapa"><LocateFixed size={18} /></button>
      </div>
      {tileError && <p className="absolute bottom-6 left-2 rounded bg-white/95 px-2 py-1 text-xs">No se han cargado algunas zonas del mapa.</p>}
      {value && <output className="absolute bottom-0 left-0 bg-white/90 px-2 text-[10px]">{writeMapPoint(value)}</output>}
      <a href={TILE_CREDIT_URL} target="_blank" rel="noreferrer" className="absolute bottom-0 right-0 bg-white/90 px-2 text-[10px] underline">{TILE_ATTRIBUTION}</a>
    </div>
  );
}
