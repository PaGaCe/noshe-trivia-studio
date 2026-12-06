import { useId, useState, type Dispatch, type SetStateAction } from "react";
import { ContestOpening, ContestWelcomePlayback } from "@/components/ContestOpening";
import { ContestLobby } from "@/components/ContestLobby";
import { openingTitleColor, type DesignSettings, type AmbienceSettings } from "@/lib/contest-look";
import { DEFAULT_OPENING_RULES, OPENING_TEST_COUNT, type OpeningScreen } from "@/lib/contest-opening";

export function ContestOpeningPreview({ title, subtitle, testCount, design, ambience, onDesignChange }: {
  title: string;
  subtitle: string;
  testCount: number;
  design: DesignSettings;
  ambience: AmbienceSettings;
  onDesignChange: Dispatch<SetStateAction<DesignSettings>>;
}) {
  const [screen, setScreen] = useState<OpeningScreen>("welcome");
  const [replay, setReplay] = useState(0);
  const restart = () => setReplay((previous) => previous + 1);
  const ruleHelpId = useId();
  const button = "rounded-xl border border-[#173F32]/20 px-3 py-2 text-sm font-bold aria-pressed:bg-[#173F32] aria-pressed:text-white disabled:opacity-45";

  return (
    <div className="space-y-4 rounded-2xl bg-white/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" aria-label="Pantalla de apertura">
          <button type="button" className={button} aria-pressed={screen === "lobby"} onClick={() => setScreen("lobby")}>Sala de espera</button>
          <button type="button" className={button} aria-pressed={screen === "welcome"} onClick={() => setScreen("welcome")}>Bienvenida</button>
          <button type="button" className={button} aria-pressed={screen === "rules"} onClick={() => setScreen("rules")}>Normas</button>
        </div>
        {screen === "welcome" ? <ContestWelcomePlayback ambience={ambience} onReplay={restart} /> :
          <button type="button" className={button} onClick={restart}>Repetir entrada</button>}
      </div>
      {screen === "welcome" ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm font-bold">
            Color del título
            <span className="mt-1 flex w-fit items-center gap-2 rounded-xl border border-[#173F32]/15 bg-white px-2 py-1">
              <input type="color" value={openingTitleColor(design)}
                onChange={(event) => {
                  const color = event.target.value;
                  onDesignChange((previous) => ({ ...previous, openingTitleColor: color }));
                }} className="h-8 w-10 cursor-pointer" />
              <span aria-hidden="true">{openingTitleColor(design).toUpperCase()}</span>
            </span>
          </label>
          <button type="button" className={button} disabled={!design.openingTitleColor}
            onClick={() => onDesignChange((previous) => ({ ...previous, openingTitleColor: "" }))}>
            Usar color de acento
          </button>
        </div>
      ) : screen === "rules" && (
        <div className="space-y-2">
          <label className="block text-sm font-bold">
            Texto de las normas
            <textarea rows={5} value={design.openingRules} aria-describedby={ruleHelpId}
              onChange={(event) => {
                const rules = event.target.value;
                onDesignChange((previous) => ({ ...previous, openingRules: rules }));
              }}
              className="mt-1 block w-full resize-y rounded-xl border border-[#173F32]/15 bg-white px-3 py-2 font-normal" />
          </label>
          <p id={ruleHelpId} className="text-xs text-[#50665A]">
            Escribe una norma por línea. Usa <code>{OPENING_TEST_COUNT}</code> para mostrar el número de pruebas.
          </p>
          <button type="button" className={button} disabled={design.openingRules === DEFAULT_OPENING_RULES}
            onClick={() => onDesignChange((previous) => ({ ...previous, openingRules: DEFAULT_OPENING_RULES }))}>
            Restaurar normas
          </button>
        </div>
      )}
      <div className="relative mx-auto aspect-video w-full max-w-5xl overflow-hidden rounded-xl">
        {screen === "lobby"
          ? <ContestLobby key={replay} title={title} subtitle={subtitle} design={design} ambience={ambience} preview />
          : <ContestOpening key={screen + replay} screen={screen} title={title} subtitle={subtitle}
              testCount={testCount} design={design} ambience={ambience} preview />}
      </div>
    </div>
  );
}
