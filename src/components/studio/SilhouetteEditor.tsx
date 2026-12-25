import { OwnerImage } from "./OwnerImage";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useEffect, useRef, useState } from "react";
import { auth, storage } from "@/lib/firebase";
import { readSilhouette } from "@/lib/rounds";

type Point = { x: number; y: number };

function canvasAt(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    (blob) => blob ? resolve(blob) : reject(new Error("No se pudo preparar la imagen.")),
    "image/webp", .86,
  ));
}

  async function upload(userId: string, group: string, uploaded: ReturnType<typeof ref>[], canvas: HTMLCanvasElement, label: string) {
    const file = await toBlob(canvas);
    const extension = file.type === "image/webp" ? "webp" : "png";
    const location = ref(storage, `users/${userId}/media/${group}-${label}.${extension}`);
    await uploadBytes(location, file, { contentType: file.type });
    uploaded.push(location);
    return getDownloadURL(location);
  }

export function SilhouetteEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [preview, setPreview] = useState("");
  const [hasTransparency, setHasTransparency] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const source = useRef<HTMLCanvasElement | null>(null);
  const mounted = useRef(false);
  const images = readSilhouette(value);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function loadImage(file: File, field?: keyof typeof images) {
    setBusy(true);
    setError("");
    try {
      if (!file.type.startsWith("image/") || file.size > 50 * 1024 * 1024) throw new Error("Elige una imagen de hasta 50 MB.");
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
      const canvas = canvasAt(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("El navegador no pudo abrir el editor de imagen.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      if (field) {
        const user = auth.currentUser;
        if (!user) throw new Error("Inicia sesión para subir imágenes.");
        const uploaded: ReturnType<typeof ref>[] = [];
        try {
          const url = await upload(user.uid, crypto.randomUUID(), uploaded, canvas, field);
          if (!mounted.current) throw new Error("Se cerr? el editor.");
          onChange(JSON.stringify({ ...images, [field]: url }));
        } catch {
          await Promise.allSettled(uploaded.map(object => deleteObject(object)));
          throw new Error("No se pudo guardar la imagen. Inténtalo de nuevo.");
        }
        return;
      }
      const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const blob = await toBlob(canvas);
      if (!mounted.current) return;
      source.current = canvas;
      setPreview(URL.createObjectURL(blob));
      setPoints([]);
      const corners = [3, canvas.width * 4 - 1, (canvas.height - 1) * canvas.width * 4 + 3, rgba.length - 1];
      setHasTransparency(corners.filter((index) => rgba[index] < 32).length >= 2);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo abrir la imagen.");
    } finally {
      setBusy(false);
    }
  }

  async function prepareClues() {
    const original = source.current;
    const user = auth.currentUser;
    if (!original || !user || busy || (points.length < 3 && !hasTransparency)) return;
    const userId = user.uid;
    setBusy(true);
    setError("");
    const uploaded: ReturnType<typeof ref>[] = [];
    try {
      const { width, height } = original;
      const silhouette = canvasAt(width, height);
      const blurred = canvasAt(width, height);
      const mask = silhouette.getContext("2d");
      const blur = blurred.getContext("2d");
      const scale = 17 / Math.max(width, height);
      const pixels = canvasAt(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
      const tiny = pixels.getContext("2d");
      if (!mask || !blur || !tiny) throw new Error("No se pudieron generar las pistas.");

      mask.fillStyle = "#173F32";
      if (points.length >= 3) {
        mask.beginPath();
        points.forEach(({ x, y }, index) => {
          if (index === 0) mask.moveTo(x * width, y * height);
          else mask.lineTo(x * width, y * height);
        });
        mask.closePath();
        mask.fill();
      } else {
        mask.drawImage(original, 0, 0);
        mask.globalCompositeOperation = "source-in";
        mask.fillRect(0, 0, width, height);
      }

      tiny.drawImage(original, 0, 0, pixels.width, pixels.height);
      blur.imageSmoothingQuality = "high";
      blur.filter = `blur(${Math.max(width, height) * .014}px)`;
      blur.drawImage(pixels, -.015 * width, -.015 * height, width * 1.03, height * 1.03);

      const group = crypto.randomUUID();
      const silhouetteUrl = await upload(userId, group, uploaded, silhouette, "silueta");
      const blurredUrl = await upload(userId, group, uploaded, blurred, "borrosa");
      const solutionUrl = await upload(userId, group, uploaded, original, "solucion");
      if (!mounted.current) throw new Error("Se cerró el editor.");
      onChange(JSON.stringify({ silhouetteUrl, blurredUrl, solutionUrl }));
    } catch {
      await Promise.allSettled(uploaded.map((object) => deleteObject(object)));
      if (mounted.current) setError("No se pudieron guardar las pistas. Comprueba la conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        {([
          ["silhouetteUrl", "Pista 1 · Silueta tapada"],
          ["blurredUrl", "Pista 2 · Imagen borrosa"],
          ["solutionUrl", "Solución · Imagen original"],
        ] as const).map(([field, title]) => (
          <label key={field} className="min-w-0 space-y-2 rounded-xl border p-3 text-sm font-bold">
            <span className="block">{title}</span>
            {images[field] && <OwnerImage src={images[field]} alt={title} className="h-36 w-full rounded-lg object-contain" />}
            <input type="file" accept="image/*" disabled={busy} className="block w-full text-xs" onChange={event => {
              const file = event.target.files?.[0];
              if (file) void loadImage(file, field);
              event.target.value = "";
            }} />
          </label>
        ))}
      </div>
      {busy && <p role="status">Preparando imágenes…</p>}
      {error && <p role="alert" className="text-sm font-bold text-[#9B4E3D]">{error}</p>}
      <details className="space-y-3">
        <summary className="cursor-pointer text-sm font-bold">Generar las tres imágenes a partir de una foto</summary>
      <label className="block text-sm font-bold">
        Foto para generar las pistas (sustituye las tres imágenes al guardar)
        <input type="file" accept="image/*" disabled={busy} onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void loadImage(file);
          event.target.value = "";
        }} className="mt-2 block w-full rounded-xl border p-3 text-sm" />
      </label>
      {preview && (
        <>
          <p className="text-xs text-[#37664B]">{hasTransparency
            ? "Puedes usar la silueta de la imagen transparente o marcar otro contorno."
            : "Pulsa varios puntos alrededor de la persona u objeto para marcar su contorno."}</p>
          <div className="relative inline-block max-w-full overflow-hidden rounded-xl bg-[#DCE9DF] align-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Imagen para marcar la silueta" className="block max-h-80 max-w-full" />
            <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Contorno de la silueta" className="absolute inset-0 h-full w-full cursor-crosshair" onClick={(event) => {
              if (busy || points.length >= 150) return;
              const rect = event.currentTarget.getBoundingClientRect();
              setPoints((previous) => [...previous, { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }]);
            }}>
              <polygon points={points.map(({ x, y }) => `${x * 1000},${y * 1000}`).join(" ")} fill="#173f3266" stroke="#E8BE50" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              {points.map(({ x, y }, index) => <circle key={index} cx={x * 1000} cy={y * 1000} r="5" fill="#E8BE50" />)}
            </svg>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy || !points.length} onClick={() => setPoints([])} className="text-xs font-bold underline disabled:opacity-40">Borrar contorno</button>
            <button type="button" disabled={busy || (!hasTransparency && points.length < 3)} onClick={() => void prepareClues()} className="rounded-xl bg-[#173F32] px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{busy ? "Preparando…" : "Generar y guardar pistas"}</button>
          </div>
        </>
      )}
      </details>
    </div>
  );
}
