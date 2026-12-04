import { useState } from "react";
import { Monitor, RotateCcw, Smartphone } from "lucide-react";
import { DEFAULT_AMBIENCE, LOOK_PHASES, contrastInk, lookColors, mobilePanelStyle, motionTiming, phaseLayout, phasePanelStyle, presentationBackdrop, presentationBackgroundImage, transitionClass, type AmbienceSettings, type DesignSettings } from "@/lib/contest-look";
import type { LivePhase } from "@/lib/domain";
import { PresentationScenery } from "@/components/PresentationScenery";
import { TestPresentationTitle } from "@/components/TestPresentationTitle";
import type { Test } from "./types";

export function ContestLookPreview({ design, ambience = DEFAULT_AMBIENCE, tests }: {
  design: DesignSettings; ambience?: AmbienceSettings; tests: Test[];
}) {
  const [device, setDevice] = useState<"tv" | "phone">("tv");
  const [phase, setPhase] = useState<LivePhase>("introduction");
  const [replay, setReplay] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const test = tests.find((item) => String(item.id) === selectedId);
  const title = test?.name || "Culturetas";
  const introduction = phase === "introduction";
  const tv = device === "tv";
  const presentation = introduction ? test?.presentation : undefined;
  const background = tv ? presentationBackdrop(design.primaryColor, presentation) : design.primaryColor;
  const layout = phaseLayout(design, phase);
  const animate = tv && introduction && ambience.animations && presentation?.animation !== "ninguna";
  const inlinePanel = tv ? phasePanelStyle(design, phase, background) : mobilePanelStyle(design, phase);
  const titleCard = tv && introduction && layout !== "Bienvenida";
  const titleInk = presentation?.titleColor || (titleCard ? String(inlinePanel.color) : presentation?.backgroundImageUrl ? "#FFFFFF" : contrastInk(background));
  const style = { ...lookColors(design), ...motionTiming(ambience), backgroundColor: background,
    color: presentation?.backgroundImageUrl && tv ? "#FFFFFF" : contrastInk(background),
    backgroundImage: tv ? presentationBackgroundImage(presentation) : undefined, backgroundSize: "cover", backgroundPosition: "center" };
  const button = "rounded-lg border border-[#173F32]/15 px-3 py-2 text-xs font-bold aria-pressed:bg-[#173F32] aria-pressed:text-white";
  const sampleTeams = ["Equipo Sol", "Equipo Luna", "Equipo Mar", "Equipo Olivo", "Equipo Coral"];

  return <section className="space-y-3 rounded-2xl bg-white/70 p-4 sm:p-5" aria-label="Vista previa del concurso">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-black">Vista previa</h4>
      <button type="button" className={button + " flex items-center gap-1"} onClick={() => setReplay((previous) => previous + 1)}><RotateCcw size={14} /> Repetir entrada</button>
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Pantalla">
      <button type="button" className={button + " flex items-center gap-1"} aria-pressed={tv} onClick={() => setDevice("tv")}><Monitor size={14} /> TV</button>
      <button type="button" className={button + " flex items-center gap-1"} aria-pressed={!tv} onClick={() => setDevice("phone")}><Smartphone size={14} /> Móvil</button>
      <label className="min-w-0 flex-1 text-xs">
        <span className="sr-only">Prueba para la vista previa</span>
        <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="w-full rounded-lg border border-[#173F32]/15 px-2 py-2 font-bold">
          <option value="">Ejemplo · Culturetas</option>
          {tests.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
    </div>
    <div className="flex flex-wrap gap-1" aria-label="Fase de la vista previa">
      {LOOK_PHASES.map(([value, name]) => <button key={value} type="button" aria-pressed={phase === value} onClick={() => setPhase(value)} className={button}>{name}</button>)}
    </div>
    <div className={"relative isolate mx-auto flex min-h-60 flex-col justify-center overflow-hidden rounded-xl p-4 text-center " + (tv ? "min-h-72" : "max-w-72")}
      style={style} data-contest-motion={ambience.animations ? "on" : "off"} data-layout={layout}>
      {tv && introduction && <PresentationScenery key={title + replay} title={title} mechanicId={test?.mechanicId} selectedScene={presentation?.scene} animate={animate}
        accentColor={design.accentColor} backgroundGradientColor={presentation?.backgroundGradientColor} />}
      {tv && !introduction && design.scoreboard !== "Oculto" && <div className="absolute right-2 top-2 z-10 rounded-lg bg-black/10 p-2 text-left text-[9px] font-bold">
        <p>{design.scoreboard === "Marcador compacto" ? "Marcador" : "Clasificación completa"}</p>
        {sampleTeams.slice(0, design.scoreboard === "Marcador compacto" ? 3 : 5).map((team, index) => <p key={team}>{index + 1}. {team} · {12 - index * 2}</p>)}
      </div>}
      <div key={phase + device + title + replay} className={"relative " + transitionClass(ambience) + (tv && !introduction && design.scoreboard !== "Oculto" ? " mt-20" : "")}>
        {tv && introduction ? <div className={titleCard ? "p-4" : undefined} style={titleCard ? inlinePanel : undefined}>
          <TestPresentationTitle title={title} mechanicId={test?.mechanicId} selectedScene={presentation?.scene} mechanicTitle={test?.mechanicTitle} type="" level="h2" hero animate={animate}
            animation={presentation?.animation} font={presentation?.font} fontSize={presentation?.fontSize} titleColor={titleInk} accentColor={design.accentColor} className="text-3xl" />
        </div> : <div className="border p-4" style={inlinePanel}>
          <div className="text-[11px] font-black uppercase tracking-wide">{LOOK_PHASES.find(([value]) => value === phase)?.[1]}</div>
          <p className="mt-1 break-words text-xl font-black">{title}</p>
          {phase !== "introduction" && <p className="mt-2 text-sm">{phase === "test" ? "¿Cuál es la respuesta?" : phase === "answers" ? "Equipo Sol · Respuesta recibida" : "¡Respuesta correcta!"}</p>}
          {!tv && phase === "test" && <span className="mt-3 inline-block rounded-lg bg-[var(--look-primary)] px-3 py-2 text-xs font-bold text-[color:var(--look-on-primary)]">Enviar respuesta</span>}
        </div>}
      </div>
    </div>
  </section>;
}
