"use client";

import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { MediaAsset, MediaKind, UploadMedia } from "@/lib/studio-media";

type Props = {
  label: string;
  value: string;
  savedName?: string;
  emptyLabel?: string;
  kind?: MediaKind;
  assets: MediaAsset[];
  onChange: (asset: MediaAsset | null) => void;
  onUpload: UploadMedia;
};

const uploadLabels = { image: "Subir imagen", audio: "Subir audio", video: "Subir vídeo" };

export function MediaField({ label, value, savedName, emptyLabel = "Sin archivo", kind, assets, onChange, onUpload }: Props) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const latestChange = useRef(onChange);
  const mounted = useRef(false);
  const pending = useRef(false);
  useEffect(() => { latestChange.current = onChange; }, [onChange]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const options = kind ? assets.filter((asset) => asset.contentType.startsWith(kind + "/")) : assets;
  const savedOption = value && !options.some((asset) => asset.url === value);
  const uploadLabel = kind ? uploadLabels[kind] : "Subir archivo";
  const accept = kind ? kind + "/*" : "image/*,audio/*,video/*";

  async function upload(file: File) {
    if (pending.current) return;
    pending.current = true;
    setProgress(0);
    setError("");
    try {
      const asset = await onUpload(file, kind, (next) => {
        if (mounted.current) setProgress(next);
      });
      if (mounted.current) latestChange.current(asset);
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message : "No se pudo subir el archivo.");
    } finally {
      pending.current = false;
      if (mounted.current) setProgress(null);
    }
  }

  return (
    <div className="min-w-0 space-y-2">
      <label className="block text-sm font-bold">
        {label}
        <select value={value} disabled={progress !== null}
          onChange={(event) => {
            setError("");
            onChange(options.find((asset) => asset.url === event.target.value) || null);
          }}
          className="mt-1 block w-full min-w-0 rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm font-normal text-[#173F32] disabled:opacity-50">
          <option value="">{emptyLabel}</option>
          {savedOption && <option value={value}>{savedName || "Archivo guardado"}</option>}
          {options.map((asset) => <option key={asset.url} value={asset.url}>{asset.name}</option>)}
        </select>
      </label>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#173F32]/20 bg-white px-3 py-2 text-xs font-bold focus-within:ring-2 focus-within:ring-[#173F32] has-disabled:cursor-wait has-disabled:opacity-50">
        <Upload size={15} aria-hidden="true" />
        {uploadLabel}
        <input type="file" accept={accept} aria-label={`${uploadLabel} · ${label}`} className="sr-only" disabled={progress !== null}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }} />
      </label>
      {progress !== null && <p role="status" className="text-xs font-bold text-[#50665A]">Subiendo… {progress}%</p>}
      {error && <p role="alert" className="text-xs font-bold text-[#9B4E3D]">{error}</p>}
    </div>
  );
}
