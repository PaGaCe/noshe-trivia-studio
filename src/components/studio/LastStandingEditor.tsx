import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { LAST_STANDING_MAX_IMAGES, readStandingImages, standingImagesReady, type StandingImage } from "@/lib/last-standing";
import type { MediaAsset, UploadMedia } from "@/lib/studio-media";
import { MediaField } from "./MediaField";

export function LastStandingEditor({ value, onChange, assets, onUpload }: {
  value: string; onChange: (value: string) => void; assets: MediaAsset[]; onUpload: UploadMedia;
}) {
  const [cards, setCards] = useState(() => readStandingImages(value).map((image, id) => ({ id, ...image })));
  const latest = useRef(cards);
  const nextId = useRef(cards.length);
  function update(edit: (current: typeof cards) => typeof cards) {
    const next = edit(latest.current);
    latest.current = next;
    setCards(next);
    onChange(JSON.stringify(next.map(({ imageUrl, imageName, answer }) => ({ imageUrl, imageName, answer }))));
  }
  function patch(id: number, fields: Partial<StandingImage>) {
    update(current => current.map(card => card.id === id ? { ...card, ...fields } : card));
  }
  return <div className="space-y-3">
    <h3 className="font-black">Banco de imágenes</h3>
    <p className="text-sm">Se mostrarán en este orden. Añade al menos dos imágenes distintas y escribe la respuesta que verá el presentador.</p>
    {cards.map(({ id, imageUrl, imageName, answer }, index) => <div key={id}
      className="grid gap-3 rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] p-3 sm:grid-cols-[1fr_1fr_auto]">
      <MediaField label={`Imagen ${index + 1}`} value={imageUrl} savedName={imageName} kind="image" assets={assets} onUpload={onUpload}
        onChange={asset => patch(id, { imageUrl: asset?.url || "", imageName: asset?.name || "" })} />
      <label className="text-sm font-bold">Respuesta esperada
        <input value={answer} maxLength={250} onChange={event => patch(id, { answer: event.target.value })}
          className="mt-1 block w-full rounded-xl border bg-white p-2" />
      </label>
      <button type="button" aria-label={`Quitar imagen ${index + 1}`} className="self-start rounded-lg p-2 text-[#9B4E3D]"
        onClick={() => update(current => current.filter(card => card.id !== id))}><Trash2 size={18} /></button>
    </div>)}
    <button type="button" disabled={cards.length >= LAST_STANDING_MAX_IMAGES}
      onClick={() => { const id = nextId.current++; update(current => [...current, { id, imageUrl: "", imageName: "", answer: "" }]); }}
      className="rounded-xl bg-[#E8BE50] px-4 py-2 text-sm font-black disabled:opacity-40"><Plus size={16} className="mr-1 inline" /> Añadir imagen</button>
    <p className="text-xs">{standingImagesReady(cards) ? `${cards.length} imágenes preparadas` : "Completa las imágenes y sus respuestas antes de activar la prueba."}</p>
  </div>;
}
