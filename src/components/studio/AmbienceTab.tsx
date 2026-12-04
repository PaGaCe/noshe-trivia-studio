import type { Dispatch, SetStateAction } from "react";
import type { AmbienceSettings, DesignSettings, MediaAsset, Test } from "./types";
import { MOTION_SPEEDS, TRANSITIONS } from "@/lib/contest-look";
import { ContestLookPreview } from "./ContestLookPreview";

type AmbienceTabProps = {
  ambienceSettings: AmbienceSettings;
  designSettings: DesignSettings;
  tests: Test[];
  onAmbienceSettingsChange: Dispatch<SetStateAction<AmbienceSettings>>;
  mediaAssets: MediaAsset[];
  onOpenMedia: () => void;
};

export function AmbienceTab({
  ambienceSettings,
  designSettings,
  tests,
  onAmbienceSettingsChange,
  mediaAssets,
  onOpenMedia,
}: AmbienceTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xl font-black">Ambientación audiovisual</h3>
        <p className="mt-1 text-sm text-[#829487]">
          Decide cómo sonará y se moverá tu concurso durante la presentación.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
        <div className="space-y-5">
          <div className="rounded-2xl bg-white/70 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="font-black">Animaciones</h4>
                <p className="mt-1 text-xs text-[#829487]">
                  Controla las entradas, los decorados animados de la TV y las transiciones en los móviles.
                </p>
              </div>
              <button
                role="switch"
                aria-label="Animaciones del concurso"
                aria-checked={ambienceSettings.animations}
                onClick={() =>
                  onAmbienceSettingsChange((previous) => ({
                    ...previous,
                    animations: !previous.animations,
                  }))
                }
                className={`relative h-7 w-12 rounded-full transition ${
                  ambienceSettings.animations ? "bg-[#173F32]" : "bg-[#A9B8AA]"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    ambienceSettings.animations ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            <label htmlFor="contest-transition" className="mt-5 block text-xs font-bold text-[#718176]">
              Transición entre fases
            </label>
            <select
              id="contest-transition"
              value={ambienceSettings.transition}
              onChange={(event) => {
                const transition = TRANSITIONS.find((item) => item === event.target.value);
                if (transition) onAmbienceSettingsChange((previous) => ({ ...previous, transition }));
              }}
              disabled={!ambienceSettings.animations}
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {TRANSITIONS.map((transition) => <option key={transition}>{transition}</option>)}
            </select>
            <label className="mt-4 block text-xs font-bold text-[#718176]">Ritmo de la transición
              <select value={ambienceSettings.motionSpeed} disabled={!ambienceSettings.animations || ambienceSettings.transition === "Sin transición"}
                className="mt-2 block w-full rounded-xl border border-[#173F32]/15 bg-white p-3 text-sm disabled:opacity-50"
                onChange={(event) => {
                  const motionSpeed = MOTION_SPEEDS.find((item) => item === event.target.value);
                  if (motionSpeed) onAmbienceSettingsChange((previous) => ({ ...previous, motionSpeed }));
                }}>
                {MOTION_SPEEDS.map((speed) => <option key={speed}>{speed}</option>)}
              </select>
            </label>
            <p className="mt-2 text-xs text-[#50665A]">«Sin transición» conserva las animaciones propias de cada introducción.</p>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Música de fondo</h4>
            <p className="mt-1 text-xs text-[#829487]">
              Elige un audio de tu biblioteca multimedia o sube uno nuevo desde
              Recursos multimedia.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <select
                value={ambienceSettings.musicUrl}
                onChange={(event) =>
                  onAmbienceSettingsChange((previous) => {
                    const asset = mediaAssets.find(
                      (item) => item.url === event.target.value,
                    );
                    return {
                      ...previous,
                      music: asset?.name || "Sin música seleccionada",
                      musicUrl: asset?.url || "",
                      musicEnabled: Boolean(asset),
                    };
                  })
                }
                className="min-w-0 flex-1 rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold"
              >
                <option value="">Sin música seleccionada</option>
                {mediaAssets
                  .filter((asset) => asset.contentType.startsWith("audio/"))
                  .map((asset) => (
                    <option key={asset.url} value={asset.url}>
                      {asset.name}
                    </option>
                  ))}
              </select>
              {mediaAssets.every(
                (asset) => !asset.contentType.startsWith("audio/"),
              ) && (
                <button
                  type="button"
                  onClick={onOpenMedia}
                  className="text-xs font-bold text-[#173F32] underline"
                >
                  Subir audio
                </button>
              )}
              <button
                onClick={() =>
                  onAmbienceSettingsChange((previous) => ({
                    ...previous,
                    musicEnabled: !previous.musicEnabled,
                  }))
                }
                disabled={!ambienceSettings.musicUrl}
                className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {ambienceSettings.musicEnabled ? "Pausar música" : "Activar música"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="font-black">Efectos de sonido</h4>
                <p className="mt-1 text-xs text-[#829487]">
                  Sonidos para respuestas, avisos y revelaciones.
                </p>
              </div>
              <button
                role="switch"
                aria-label="Efectos de sonido"
                aria-checked={ambienceSettings.soundEffects}
                onClick={() =>
                  onAmbienceSettingsChange((previous) => ({
                    ...previous,
                    soundEffects: !previous.soundEffects,
                  }))
                }
                className={`relative h-7 w-12 rounded-full transition ${
                  ambienceSettings.soundEffects ? "bg-[#173F32]" : "bg-[#A9B8AA]"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    ambienceSettings.soundEffects ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl bg-[#173F32] p-6 text-[#F6EEDC]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">
                  Estado de la ambientación
                </p>
                <h4 className="mt-2 text-2xl font-black">
                  {ambienceSettings.muted
                    ? "Todo en silencio"
                    : "Lista para jugar"}
                </h4>
              </div>
              <span className="text-3xl">
                {ambienceSettings.muted ? "🔇" : "🎶"}
              </span>
            </div>

            <div className="mt-6 rounded-2xl bg-white/10 p-4">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>Volumen general</span>
                <span>
                  {ambienceSettings.muted ? 0 : ambienceSettings.volume}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={ambienceSettings.volume}
                onChange={(event) =>
                  onAmbienceSettingsChange((previous) => ({
                    ...previous,
                    volume: Number(event.target.value),
                    muted: false,
                  }))
                }
                disabled={ambienceSettings.muted}
                className="mt-4 w-full accent-[#E8BE50] disabled:opacity-50"
              />
              <button
                onClick={() =>
                  onAmbienceSettingsChange((previous) => ({
                    ...previous,
                    muted: !previous.muted,
                  }))
                }
                className="mt-4 rounded-xl border border-white/20 px-4 py-2 text-xs font-bold hover:bg-white/10"
              >
                {ambienceSettings.muted ? "Activar sonido" : "Silenciar todo"}
              </button>
            </div>
          </div>

          <ContestLookPreview design={designSettings} ambience={ambienceSettings} tests={tests} />
        </div>
      </div>
    </div>
  );
}
