import { TriviaMap } from "@/components/TriviaMap";
import { readMapPoint, writeMapPoint } from "@/lib/advanced-rounds";
import type { TestMechanicId } from "@/lib/domain";

const field = "mt-1 w-full rounded-xl border bg-white p-3 text-sm text-[#173F32]";

export function AdvancedRoundEditor({ kind, content, solution, setContent, setSolution }: {
  kind: TestMechanicId;
  content: string;
  solution: string;
  setContent: (value: string) => void;
  setSolution: (value: string) => void;
}) {
  if (kind === "connections") {
    const groups = Array.from({ length: 4 }, (_, index) => {
      const row = solution.split("\n")[index]?.split("|") ?? [];
      return Array.from({ length: 5 }, (_, column) => row[column] ?? "");
    });
    function update(row: number, column: number, value: string) {
      groups[row][column] = value.replace(/[|\r\n]/g, "");
      setSolution(groups.map((group) => group.join("|")).join("\n"));
    }
    return <div className="space-y-3">
      <p className="text-sm font-bold">Introduce cuatro grupos de cuatro palabras. En la partida aparecerán mezcladas.</p>
      {groups.map((group, row) => <fieldset key={row} className="rounded-xl border bg-[#F6EEDC] p-3">
        <legend className="px-2 text-sm font-bold">Grupo {row + 1}</legend>
        <input aria-label={"Conexión del grupo " + (row + 1)} placeholder="Qué tienen en común" value={group[0]} onChange={(event) => update(row, 0, event.target.value)} className={field} />
        <div className="grid gap-2 sm:grid-cols-2">{group.slice(1).map((word, index) => <input key={index} aria-label={"Palabra " + (index + 1) + " del grupo " + (row + 1)} placeholder={"Palabra " + (index + 1)} value={word} onChange={(event) => update(row, index + 1, event.target.value)} className={field} />)}</div>
      </fieldset>)}
    </div>;
  }
  if (kind === "secret_code") return <div className="grid gap-3">
    {Array.from({ length: 4 }, (_, index) => <label key={index} className="text-sm font-bold">
      Acertijo {index + 1}
      <input value={content.split("\n")[index] ?? ""} onChange={(event) => {
        const clues = Array.from({ length: 4 }, (_, i) => content.split("\n")[i] ?? "");
        clues[index] = event.target.value;
        setContent(clues.join("\n"));
      }} className={field} />
    </label>)}
    <label className="block text-sm font-bold">Código correcto en orden
      <input inputMode="numeric" maxLength={4} value={solution} onChange={(event) => setSolution(event.target.value.replace(/\D/g, ""))} placeholder="0042" className={field} />
    </label>
    <p className="text-xs">Los equipos tienen 90 segundos y cinco intentos.</p>
  </div>;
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
    <p className="text-xs">Sube a Multimedia el anuncio preparado, con los logos tapados y las menciones a la marca silenciadas. Ponle un nombre neutro al archivo y usa un vídeo propio o con licencia.</p>
  </div>;
  return <div className="space-y-3">
    <label className="block text-sm font-bold">{kind === "taboo" ? "Tarjetas de Tabú" : "Categoría"}
      <textarea value={content} onChange={(event) => setContent(event.target.value)} className={field}
        placeholder={kind === "taboo" ? "Paraguas | lluvia | mojarse | tormenta" : "Países que empiezan por M"} />
    </label>
    <p className="text-xs">{kind === "taboo" ? "Una tarjeta por equipo. Escribe la palabra que se debe adivinar y las palabras prohibidas, separadas por |."
      : kind === "auction" ? "Los equipos pujan desde el móvil. El que gane tendrá 30 segundos para cumplir su puja. Si falla, pierde los puntos de la prueba."
        : "Las respuestas se dan en voz alta. El presentador valida y pasa la patata. El temporizador oculto dura entre 25 y 50 segundos."}</p>
  </div>;
}
