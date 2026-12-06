import { PASITO_CLUE_LIMIT, readPasitoClues, writePasitoClues, type PasitoClue } from "@/lib/domain";
import { MediaField } from "./MediaField";
import type { MediaAsset, UploadMedia } from "./types";

type Props = {
  content: string;
  onChange: (value: string) => void;
  mediaAssets: MediaAsset[];
  onUploadMedia: UploadMedia;
  uploadingMedia: boolean;
};

export function PasitoCluesEditor({ content, onChange, mediaAssets, onUploadMedia, uploadingMedia }: Props) {
  const clues = readPasitoClues(content);
  const slots = Array.from({ length: Math.max(PASITO_CLUE_LIMIT, clues.length) },
    (_, index): PasitoClue => clues[index] ?? { kind: "text", text: "" });

  function updateClue(index: number, clue: PasitoClue) {
    onChange(writePasitoClues(slots.map((current, position) => position === index ? clue : current)));
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold">Pistas</h3>
      <p className="text-sm text-[#536859]">
        Añade hasta cuatro pistas, de la más difícil a la más reveladora. Se omiten las que queden vacías.
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        {slots.map((clue, index) => {
          const number = index + 1;
          return (
            <fieldset key={number} disabled={uploadingMedia} className="min-w-0 space-y-3 rounded-xl border border-[#173F32]/15 p-4">
              <legend className="px-1 text-sm font-black">Pista {number}</legend>
              <label className="block text-sm font-bold">
                Formato
                <select aria-label={`Formato de la pista ${number}`} value={clue.kind}
                  onChange={(event) => updateClue(index, event.target.value === "image"
                    ? { kind: "image", imageUrl: "", imageName: "", imageAlt: "" }
                    : { kind: "text", text: "" })}
                  className="mt-1 w-full rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm">
                  <option value="text">Texto</option>
                  <option value="image">Imagen</option>
                </select>
              </label>
              {clue.kind === "text" ? (
                <label className="block text-sm font-bold">
                  Texto de la pista {number}
                  <textarea value={clue.text} onChange={(event) => updateClue(index, { ...clue, text: event.target.value })}
                    className="mt-1 min-h-20 w-full rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm font-normal" />
                </label>
              ) : (
                <>
                  <MediaField label={`Imagen de la pista ${number}`} value={clue.imageUrl} savedName={clue.imageName}
                    emptyLabel="Sin imagen" kind="image" assets={mediaAssets} onUpload={onUploadMedia}
                    onChange={(asset) => updateClue(index, { ...clue, imageUrl: asset?.url || "", imageName: asset?.name || "" })} />
                  {clue.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={clue.imageUrl} alt={clue.imageAlt || `Vista previa de la pista ${number}`} className="max-h-48 w-full rounded-xl object-contain" />
                  )}
                  <label className="block text-sm font-bold">
                    Texto alternativo (opcional)
                    <input type="text" aria-label={`Texto alternativo de la pista ${number}`} value={clue.imageAlt}
                      placeholder="Describe la imagen sin revelar la solución"
                      onChange={(event) => updateClue(index, { ...clue, imageAlt: event.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm font-normal" />
                  </label>
                </>
              )}
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
