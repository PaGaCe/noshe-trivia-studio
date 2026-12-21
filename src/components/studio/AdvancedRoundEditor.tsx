import { OwnerImage } from "./OwnerImage";
import { TriviaMap } from "@/components/TriviaMap";
import { CODE_CLUE_COUNT, readCodeClues, readMapPoint, writeMapPoint, type CodeClue } from "@/lib/advanced-rounds";
import type { TestMechanicId } from "@/lib/domain";
import { MediaField } from "./MediaField";
import type { MediaAsset, UploadMedia } from "./types";

const field = "mt-1 w-full rounded-xl border bg-white p-3 text-sm text-[#173F32]";

export function AdvancedRoundEditor({ kind, content, solution, setContent, setSolution, mediaAssets, onUploadMedia, uploadingMedia }: {
  kind: TestMechanicId;
  content: string;
  solution: string;
  setContent: (value: string) => void;
  setSolution: (value: string) => void;
  mediaAssets: MediaAsset[];
  onUploadMedia: UploadMedia;
  uploadingMedia: boolean;
}) {
  if (kind === "connections") {
    const groupCount = solution.split("\n").length >= 4 ? 4 : 3;
    const groups = Array.from({ length: groupCount }, (_, index) => {
      const row = solution.split("\n")[index]?.split("|") ?? [];
      return Array.from({ length: 5 }, (_, column) => row[column] ?? "");
    });
    function update(row: number, column: number, value: string) {
      groups[row][column] = value.replace(/[|\r\n]/g, "");
      setSolution(groups.map((group) => group.join("|")).join("\n"));
    }
    return <div className="space-y-3">
      <p className="text-sm font-bold">Introduce {groupCount} grupos de cuatro palabras. En la partida aparecerán mezcladas.</p>
      {groups.map((group, row) => <fieldset key={row} className="rounded-xl border bg-[#F6EEDC] p-3">
        <legend className="px-2 text-sm font-bold">Grupo {row + 1}</legend>
        <input aria-label={"Conexión del grupo " + (row + 1)} placeholder="Qué tienen en común" value={group[0]} onChange={(event) => update(row, 0, event.target.value)} className={field} />
        <div className="grid gap-2 sm:grid-cols-2">{group.slice(1).map((word, index) => <input key={index} aria-label={"Palabra " + (index + 1) + " del grupo " + (row + 1)} placeholder={"Palabra " + (index + 1)} value={word} onChange={(event) => update(row, index + 1, event.target.value)} className={field} />)}</div>
      </fieldset>)}
    </div>;
  }
  if (kind === "secret_code") {
    const saved = readCodeClues(content);
    const clues = Array.from({ length: CODE_CLUE_COUNT }, (_, index): CodeClue =>
      saved[index] ?? { text: "", imageUrl: "", imageName: "", imageAlt: "" });
    function updateClue(index: number, patch: Partial<CodeClue>) {
      setContent(JSON.stringify({ clues: clues.map((clue, position) => position === index ? { ...clue, ...patch } : clue) }));
    }
    return <div className="grid gap-3">
      <p className="text-sm">Añade una pregunta, una imagen o ambas para cada dígito.</p>
      <div className="grid gap-3 lg:grid-cols-2">
        {clues.map((clue, index) => <fieldset key={index} disabled={uploadingMedia} className="min-w-0 space-y-3 rounded-xl border border-[#173F32]/15 p-4">
          <legend className="px-1 text-sm font-black">Acertijo {index + 1}</legend>
          <label className="block text-sm font-bold">Pregunta del acertijo {index + 1}
            <textarea value={clue.text} onChange={(event) => updateClue(index, { text: event.target.value })} className={field} />
          </label>
          <MediaField label={`Imagen del acertijo ${index + 1}`} value={clue.imageUrl} savedName={clue.imageName}
            emptyLabel="Sin imagen" kind="image" assets={mediaAssets} onUpload={onUploadMedia}
            onChange={(asset) => updateClue(index, asset ? { imageUrl: asset.url, imageName: asset.name, imageAlt: "" }
              : { imageUrl: "", imageName: "", imageAlt: "" })} />
          {clue.imageUrl && <>
            <OwnerImage src={clue.imageUrl} alt={clue.imageAlt || `Vista previa del acertijo ${index + 1}`} className="max-h-44 w-full rounded-xl object-contain" />
            <label className="block text-sm font-bold">Texto alternativo (opcional)
              <input value={clue.imageAlt} onChange={(event) => updateClue(index, { imageAlt: event.target.value })} className={field} />
            </label>
          </>}
        </fieldset>)}
      </div>
      <label className="block text-sm font-bold">Código correcto en orden
        <input inputMode="numeric" maxLength={CODE_CLUE_COUNT} value={solution} onChange={(event) => setSolution(event.target.value.replace(/\D/g, ""))} placeholder="0042" className={field} />
      </label>
      <p className="text-xs">Hay cinco intentos. El tiempo y la modalidad se configuran en General.</p>
    </div>;
  }
  if (kind === "geo_pin") return <div className="space-y-3">
    <label className="block text-sm font-bold">Nombre del lugar (opcional, se muestra al resolver)
      <input value={content} onChange={(event) => setContent(event.target.value)} className={field} />
    </label>
    <label className="block text-sm font-bold">Coordenadas del lugar
      <input value={solution} onChange={(event) => setSolution(event.target.value)} placeholder="37.389100, -5.984500" className={field} />
    </label>
    <p className="text-xs">Toca el mapa o pega las coordenadas en formato latitud, longitud.</p>
    <TriviaMap value={readMapPoint(solution)} onPick={(point) => setSolution(writeMapPoint(point))} className="h-72" />
  </div>;
  if (kind === "hidden_ad") return <div className="space-y-3">
    <label className="block text-sm font-bold">Marca, producto o empresa que hay que identificar
      <textarea value={solution} onChange={(event) => setSolution(event.target.value)} placeholder="Una respuesta válida por línea" className={field} />
    </label>
    <p className="text-xs">Sube aquí el anuncio preparado, con los logos tapados y las menciones a la marca silenciadas. Usa un vídeo propio o con licencia y ponle un nombre neutro.</p>
  </div>;
  return <div className="space-y-3">
    <label className="block text-sm font-bold">{kind === "taboo" ? "Tarjetas de Tabú" : "Categoría"}
      <textarea value={content} onChange={(event) => setContent(event.target.value)} className={field}
        placeholder={kind === "taboo" ? "Paraguas | lluvia | mojarse | tormenta" : "Países que empiezan por M"} />
    </label>
    <p className="text-xs">{kind === "taboo" ? "Escribe una tarjeta por línea con la palabra que se debe adivinar y las palabras prohibidas, separadas por |. Se reparte una por equipo en cada vuelta, hasta tres por equipo. Los rivales ven la tarjeta y pueden marcar una infracción."
      : kind === "auction" ? "Quien gane la puja debe cumplirla en el tiempo configurado. Si falla, pierde los puntos de la prueba."
        : "El presentador valida cada respuesta y pasa la patata. La duración del temporizador oculto se configura en General."}</p>
  </div>;
}
