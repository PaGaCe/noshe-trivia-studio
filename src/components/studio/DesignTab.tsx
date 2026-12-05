import type { Dispatch, SetStateAction } from "react";
import { CARD_STYLES, LOOK_PHASES, PHASE_LAYOUTS, SCOREBOARDS, type AmbienceSettings, type DesignSettings } from "@/lib/contest-look";
import { ContestLookPreview } from "./ContestLookPreview";
import type { Test } from "./types";

const primary = [
  ["Verde noche", "#173F32"], ["Azul noche", "#263B55"], ["Coral", "#E77D62"],
  ["Salvia", "#9BB6A0"], ["Amarillo fiesta", "#E8BE50"], ["Crema", "#F6EEDC"],
];
const palettes = [
  { key: "primaryColor", label: "Fondo general", options: primary },
  { key: "backgroundColor", label: "Fondo de tarjetas y sala de espera", options: [["Crema", "#F6EEDC"], ["Blanco", "#FFFFFF"], ["Verde suave", "#DCE9DF"], ["Coral suave", "#FBE5DF"]] },
  { key: "accentColor", label: "Color de acento", options: [["Amarillo", "#E8BE50"], ["Coral", "#E77D62"], ["Salvia", "#9BB6A0"], ["Azul noche", "#263B55"]] },
] as const;

export function DesignTab({ designSettings, ambience, tests, onDesignSettingsChange }: {
  designSettings: DesignSettings;
  ambience: AmbienceSettings;
  tests: Test[];
  onDesignSettingsChange: Dispatch<SetStateAction<DesignSettings>>;
}) {
  const choice = "rounded-xl border border-[#173F32]/15 px-3 py-2 text-sm font-bold aria-pressed:bg-[#173F32] aria-pressed:text-white";
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_.95fr]">
      <div className="space-y-4">
        <section className="space-y-4 rounded-2xl bg-white/70 p-5">
          <h3 className="font-black">Paleta de color</h3>
          {palettes.map(({ key, label, options }) => <fieldset key={key} className="space-y-2">
            <legend className="text-sm font-bold">{label}</legend>
            <div className="flex flex-wrap items-center gap-2">
              {options.map(([name, value]) => <button key={value} type="button" title={name} aria-label={name + " · " + label}
                aria-pressed={designSettings[key].toUpperCase() === value}
                onClick={() => onDesignSettingsChange((previous) => ({ ...previous, [key]: value }))}
                className="size-8 rounded-full border border-[#173F32]/25 aria-pressed:ring-2 aria-pressed:ring-[#173F32] aria-pressed:ring-offset-2"
                style={{ backgroundColor: value }} />)}
              <label className="ml-1 flex items-center gap-2 text-xs font-bold">
                <input type="color" aria-label={"Color personalizado · " + label} value={designSettings[key]}
                  onChange={(event) => onDesignSettingsChange((previous) => ({ ...previous, [key]: event.target.value }))} className="h-8 w-10 cursor-pointer" />
                Personalizado
              </label>
            </div>
          </fieldset>)}
          <p className="text-xs text-[#50665A]">Puedes personalizar el fondo de una introducción en la pestaña Presentación de esa prueba.</p>
        </section>
        <section className="space-y-4 rounded-2xl bg-white/70 p-5">
          <fieldset>
            <legend className="mb-2 text-sm font-black">Estilo de las tarjetas</legend>
            <div className="flex flex-wrap gap-2">{CARD_STYLES.map((cardStyle) => <button key={cardStyle} type="button" className={choice}
              aria-pressed={designSettings.cardStyle === cardStyle} onClick={() => onDesignSettingsChange((previous) => ({ ...previous, cardStyle }))}>{cardStyle}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-black">Marcador de la TV</legend>
            <div className="flex flex-wrap gap-2">{SCOREBOARDS.map((scoreboard) => <button key={scoreboard} type="button" className={choice}
              aria-pressed={designSettings.scoreboard === scoreboard} onClick={() => onDesignSettingsChange((previous) => ({ ...previous, scoreboard }))}>{scoreboard}</button>)}</div>
          </fieldset>
        </section>
        <section className="space-y-3 rounded-2xl bg-white/70 p-5">
          <h3 className="font-black">Diseño por fases</h3>
          {LOOK_PHASES.map(([phase, label]) => phase !== "answers" && <label key={phase} className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            {label}
            <select className="rounded-lg border border-[#173F32]/15 bg-white p-2 text-sm" value={designSettings.phaseLayouts[phase]} onChange={(event) => {
              const selected = PHASE_LAYOUTS.find((layout) => layout === event.target.value);
              if (selected) onDesignSettingsChange((previous) => ({ ...previous, phaseLayouts: { ...previous.phaseLayouts, [phase]: selected } }));
            }}>{PHASE_LAYOUTS.map((layout) => <option key={layout}>{layout}</option>)}</select>
          </label>)}
          <p className="text-xs text-[#50665A]">La lista de respuestas usa el diseño de Solución.</p>
        </section>
      </div>
      <div className="xl:sticky xl:top-4"><ContestLookPreview design={designSettings} ambience={ambience} tests={tests} /></div>
    </div>
  );
}
