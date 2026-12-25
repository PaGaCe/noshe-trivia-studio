import type { CSSProperties } from "react";
import { Flame, Gavel, LockKeyhole, MapPin, Puzzle, Tv, UnlockKeyhole } from "lucide-react";
import { connectionGroups, lines, readConnectionBoard, readMapPoint, type AdvancedState, type RoundTeam } from "@/lib/advanced-rounds";
import type { TestMechanicId } from "@/lib/domain";
import { TurnCountdown } from "./PerformanceStage";
import { TriviaMap, type MapMarker } from "./TriviaMap";
import { CodeClueList } from "./CodeClueList";
import { ConnectionBoard } from "./ConnectionBoard";

const markerColors = ["#ae3245", "#3b60b1", "#945814", "#087580", "#72409b", "#af496d", "#425c36", "#7d3e2e"];

export function AdvancedRoundScreen({ kind, content, solution, state, reveal, teams, style }: {
  kind: TestMechanicId; content: string; solution: string; state: AdvancedState; reveal: boolean; teams: RoundTeam[]; style?: CSSProperties;
}) {
  const name = teams.find((team) => team.id === state.teamId)?.name ?? "Equipo";
  const target = kind === "geo_pin" && reveal ? readMapPoint(solution) : null;
  const mapResults = [...(state.results ?? [])].filter((result) => result.point).sort((a, b) => a.name.localeCompare(b.name, "es") || a.teamId.localeCompare(b.teamId));
  const markers: MapMarker[] = [
    ...(target ? [{ point: target, label: "★", caption: content || "Ubicación real", color: "#173F32" }] : []),
    ...mapResults.flatMap((result, index) => result.point ? [{
      point: result.point, label: String(index + 1), caption: result.name, color: markerColors[index % markerColors.length],
    }] : []),
  ];
  const auctionContestant = state.auction?.queue[0];
  const winningBid = state.bids?.[0];
  return (
    <div className="advanced-stage mx-auto mt-6 w-full max-w-6xl rounded-[2rem] bg-[#F6EEDC] p-4 text-[#173F32] shadow-xl md:p-6" data-round={kind} style={style}>
      {kind === "auction" && <>
        <Gavel aria-hidden className="mx-auto mb-2 size-9" />
        <p className="text-xl font-black md:text-4xl">{content}</p>
        {state.auction && winningBid && (
          <p className="mx-auto mt-4 w-fit max-w-full rounded-xl bg-[#DCE9DF] px-4 py-2 text-lg font-black md:text-2xl">
            Puja vigente · {winningBid.name} · {winningBid.bid}
          </p>
        )}
        {!state.auction && <div className="mx-auto mt-4 grid max-w-3xl gap-2">
          {state.bids?.map(({ teamId, name, bid }) => <div key={teamId} className="grid grid-cols-[minmax(5rem,1fr)_2fr_auto] items-center gap-2 text-sm font-black md:text-xl">
            <span className="truncate text-left">{name}</span><div className="h-3 rounded-full bg-[#173F32]/10 md:h-5">
              <div className={"advanced-bid h-full rounded-full " + (teamId === state.teamId ? "bg-[var(--look-accent,#45875C)]" : "bg-[#C4A66B]")} style={{ "--bid": (100 * bid / (state.bids?.[0]?.bid || 30)) + "%" } as React.CSSProperties} />
            </div><span className="min-w-8">{bid}</span>
          </div>)}
        </div>}
        {(state.status === "bidding" || state.status === "awarded") && state.auction?.lastWithdrawal && (
          <p className="mt-2 text-sm font-bold md:text-lg">{state.auction.lastWithdrawal} se retira.</p>
        )}
        <p className="mt-4 text-lg font-black md:text-2xl">{auctionContestant
          ? `Turno de ${auctionContestant.name} · ${winningBid ? "Sube la puja o retírate" : "¿Cuántas respuestas puedes dar?"}`
          : state.status === "ready" ? "Pujad desde el móvil" : state.status === "closed" ? "Pujas cerradas" :
            state.outcome === "won" ? name + " ha cumplido la puja" : state.outcome === "lost" ? name + " no ha cumplido la puja" :
              state.teamId ? "Adjudicada a " + (winningBid?.name || name) : "Sin pujas"}</p>
        {state.status === "challenge" && <div className="mt-3"><TurnCountdown endsAt={state.endsAt ?? 0} /><p className="mt-2 font-black">{state.hits ?? 0} de {state.bids?.[0]?.bid} respuestas válidas</p></div>}
      </>}
      {kind === "hot_potato" && <>
        <div key={state.passed ?? 0} className={"advanced-potato mx-auto grid size-24 place-items-center rounded-[42%_58%_61%_39%] bg-[#D99D56] text-[#542519] " + (state.status === "done" ? "advanced-potato--burst" : "")}>
          <Flame aria-hidden className="size-12" />
        </div>
        <p className="mt-4 text-xl font-black md:text-4xl">{content}</p>
        <p className="mt-2 text-lg font-bold md:text-2xl">{state.status === "done" ? "¡Le ha explotado a " + name + "!" :
          state.status === "running" ? "Tiene la patata " + name : "Preparados para la primera respuesta"}</p>
      </>}
      {kind === "connections" && <>
        <Puzzle aria-hidden className="mx-auto mb-4 size-8" />
        <ConnectionBoard board={readConnectionBoard(content)} groups={reveal ? connectionGroups(solution) : undefined} />
      </>}
      {kind === "secret_code" && <>
        {reveal ? <UnlockKeyhole aria-hidden className="mx-auto size-9" /> : <LockKeyhole aria-hidden className="mx-auto size-9" />}
        <div className="mx-auto my-3 flex w-fit gap-2" aria-label={reveal ? "Código " + solution : "Caja fuerte cerrada"}>
          {Array.from(reveal ? solution : "????", (digit, index) => <span aria-hidden key={index} className={"grid size-12 place-items-center rounded-lg border-2 font-mono text-3xl font-black md:size-16 " + (reveal ? "bg-[var(--look-accent,#E8BE50)] text-[color:var(--look-on-accent,#173F32)]" : "bg-[#173F32] text-white")}>{digit}</span>)}
        </div>
        <CodeClueList content={content} projection />
      </>}
      {kind === "hidden_ad" && <>
        <Tv aria-hidden className="mx-auto size-9" />
        <p className="mt-2 text-xl font-black md:text-4xl">{reveal ? lines(solution)[0] : "¿Qué marca se anunciaba?"}</p>
      </>}
      {kind === "geo_pin" && (target || state.results ? <>
        <div className="mb-3 flex items-center justify-center gap-2"><MapPin aria-hidden className="size-6" /><p className="text-xl font-black md:text-3xl">{target ? content || "Ubicación real" : "Ubicaciones de los equipos"}</p></div>
        <TriviaMap markers={markers} className="h-[clamp(240px,39vh,470px)]" />
        {!target && <ul className="mt-3 flex flex-wrap justify-center gap-2">{mapResults.map((result, index) => <li key={result.teamId} className="rounded-full bg-white px-3 py-1 font-bold"><span className="mr-2 inline-grid size-6 place-items-center rounded-full text-xs text-white" style={{ backgroundColor: markerColors[index % markerColors.length] }}>{index + 1}</span>{result.name}</li>)}</ul>}
      </> : <p className="flex items-center justify-center gap-2 font-black md:text-xl"><MapPin aria-hidden /> Marca el lugar en el mapa del móvil</p>)}
      {reveal && (state.results ? state.results.length > 0 ? <ol className="mx-auto mt-4 grid max-w-4xl gap-2 text-left sm:grid-cols-2">
        {state.results.map((result) => <li key={result.teamId} className={"flex items-center justify-between gap-2 rounded-xl px-3 py-2 " + (result.points > 0 ? "bg-[#DCE9DF] text-[#173F32]" : "bg-white/90 text-[#173F32]")}>
          {target && result.point && <span className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-black text-white" style={{ backgroundColor: markerColors[mapResults.findIndex((item) => item.teamId === result.teamId) % markerColors.length] }}>{mapResults.findIndex((item) => item.teamId === result.teamId) + 1}</span>}
          <span className="min-w-0 flex-1 break-words"><strong>{result.name}</strong> · {result.detail}</span>
          {result.points !== 0 && <strong className="shrink-0">{result.points > 0 ? "+" : ""}{result.points} pts</strong>}
        </li>)}
      </ol> : <p className="mt-3 text-sm font-bold">{kind === "secret_code" ? "Ningún equipo abrió la caja." : "Sin resultados de equipos."}</p> : <p className="mt-3 text-sm font-bold">Calculando resultados…</p>)}
    </div>
  );
}
