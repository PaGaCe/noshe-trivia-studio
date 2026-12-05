import { useState } from "react";
import { ContestOpening, ContestWelcomePlayback } from "@/components/ContestOpening";
import type { DesignSettings, AmbienceSettings } from "@/lib/contest-look";
import type { OpeningScreen } from "@/lib/contest-opening";

export function ContestOpeningPreview({ title, subtitle, testCount, design, ambience }: {
  title: string;
  subtitle: string;
  testCount: number;
  design: DesignSettings;
  ambience: AmbienceSettings;
}) {
  const [screen, setScreen] = useState<Exclude<OpeningScreen, "lobby">>("welcome");
  const [replay, setReplay] = useState(0);
  const restart = () => setReplay((previous) => previous + 1);
  const button = "rounded-xl border border-[#173F32]/20 px-3 py-2 text-sm font-bold aria-pressed:bg-[#173F32] aria-pressed:text-white";

  return (
    <div className="space-y-4 rounded-2xl bg-white/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" aria-label="Pantalla de apertura">
          <button type="button" className={button} aria-pressed={screen === "welcome"} onClick={() => setScreen("welcome")}>Bienvenida</button>
          <button type="button" className={button} aria-pressed={screen === "rules"} onClick={() => setScreen("rules")}>Normas</button>
        </div>
        {screen === "welcome" ? <ContestWelcomePlayback ambience={ambience} onReplay={restart} /> :
          <button type="button" className={button} onClick={restart}>Repetir entrada</button>}
      </div>
      <div className="relative mx-auto aspect-video w-full max-w-5xl overflow-hidden rounded-xl">
        <ContestOpening key={screen + replay} screen={screen} title={title} subtitle={subtitle}
          testCount={testCount} design={design} ambience={ambience} preview />
      </div>
    </div>
  );
}
