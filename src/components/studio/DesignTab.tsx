import type { Dispatch, SetStateAction } from "react";
import type { DesignSettings } from "./types";

type DesignTabProps = {
  designSettings: DesignSettings;
  onDesignSettingsChange: Dispatch<SetStateAction<DesignSettings>>;
};

export function DesignTab({
  designSettings,
  onDesignSettingsChange,
}: DesignTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xl font-black">Diseño del concurso</h3>
        <p className="mt-1 text-sm text-[#829487]">
          Define la apariencia de la presentación y comprueba el resultado al
          momento.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
        <div className="space-y-5">
          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Paleta de color</h4>
            <p className="mt-1 text-xs text-[#829487]">
              Elige los colores que usarán la TV y las tarjetas del concurso.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Verde noche", value: "#173F32" },
                { label: "Amarillo fiesta", value: "#E8BE50" },
                { label: "Crema", value: "#F6EEDC" },
                { label: "Coral", value: "#E77D62" },
                { label: "Salvia", value: "#9BB6A0" },
                { label: "Azul noche", value: "#263B55" },
              ].map((color) => (
                <button
                  key={color.value}
                  onClick={() =>
                    onDesignSettingsChange((previous) => ({
                      ...previous,
                      primaryColor: color.value,
                    }))
                  }
                  className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold transition ${
                    designSettings.primaryColor === color.value
                      ? "border-[#173F32] ring-2 ring-[#E8BE50]"
                      : "border-[#173F32]/10 hover:border-[#173F32]/30"
                  }`}
                >
                  <span
                    className="h-7 w-7 rounded-lg"
                    style={{ backgroundColor: color.value }}
                  />
                  {color.label}
                </button>
              ))}
            </div>

            <label className="mt-5 block text-xs font-bold text-[#718176]">
              Fondo de presentación
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {["#F6EEDC", "#FFFFFF", "#DCE9DF", "#FBE5DF"].map((color) => (
                <button
                  key={color}
                  aria-label={`Elegir fondo ${color}`}
                  onClick={() =>
                    onDesignSettingsChange((previous) => ({
                      ...previous,
                      backgroundColor: color,
                    }))
                  }
                  className={`h-9 w-9 rounded-full border-2 transition ${
                    designSettings.backgroundColor === color
                      ? "border-[#173F32] ring-2 ring-[#E8BE50]"
                      : "border-white"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <label className="mt-5 block text-xs font-bold text-[#718176]">
              Color de acento
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {["#E8BE50", "#E77D62", "#9BB6A0", "#DCE9DF", "#263B55"].map(
                (color) => (
                  <button
                    key={color}
                    aria-label={`Elegir acento ${color}`}
                    onClick={() =>
                      onDesignSettingsChange((previous) => ({
                        ...previous,
                        accentColor: color,
                      }))
                    }
                    className={`h-9 w-9 rounded-full border-2 transition ${
                      designSettings.accentColor === color
                        ? "border-[#173F32] ring-2 ring-[#E8BE50]"
                        : "border-white"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ),
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Estilo de las tarjetas</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {["Redondeado", "Cápsula", "Cartel"].map((style) => (
                <button
                  key={style}
                  onClick={() =>
                    onDesignSettingsChange((previous) => ({
                      ...previous,
                      cardStyle: style,
                    }))
                  }
                  className={`rounded-xl border px-3 py-4 text-sm font-bold transition ${
                    designSettings.cardStyle === style
                      ? "border-[#173F32] bg-[#173F32] text-white"
                      : "border-[#173F32]/10 bg-white/60 hover:bg-white"
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Marcador en pantalla</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                "Marcador compacto",
                "Clasificación completa",
                "Oculto",
              ].map((option) => (
                <button
                  key={option}
                  onClick={() =>
                    onDesignSettingsChange((previous) => ({
                      ...previous,
                      scoreboard: option,
                    }))
                  }
                  className={`rounded-xl border px-3 py-4 text-sm font-bold transition ${
                    designSettings.scoreboard === option
                      ? "border-[#173F32] bg-[#173F32] text-white"
                      : "border-[#173F32]/10 bg-white/60 hover:bg-white"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div
            className="overflow-hidden rounded-3xl p-5 shadow-lg"
            style={{ backgroundColor: designSettings.backgroundColor }}
          >
            <div
              className="rounded-2xl p-5 text-white"
              style={{ backgroundColor: designSettings.primaryColor }}
            >
              <p className="text-[10px] font-black uppercase tracking-widest opacity-70">
                Vista previa · TV
              </p>
              <h4 className="mt-3 text-2xl font-black">Noche de cine</h4>
              <p className="mt-1 text-sm text-white/75">
                ¿Qué película se esconde detrás de estas pistas?
              </p>
              <div
                className="mt-6 rounded-2xl p-5 text-center text-[#173F32]"
                style={{
                  backgroundColor: designSettings.accentColor,
                  borderRadius:
                    designSettings.cardStyle === "Cápsula"
                      ? "999px"
                      : designSettings.cardStyle === "Cartel"
                        ? "8px"
                        : "16px",
                }}
              >
                <span className="text-4xl">🎬 🍿 ✨</span>
                <p className="mt-3 text-sm font-black">FASE: PRUEBA</p>
              </div>
              {designSettings.scoreboard !== "Oculto" && (
                <div className="mt-4 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">
                  <span>{designSettings.scoreboard}</span>
                  <span>Equipo Sol · 120 pts</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Diseño por fases</h4>
            <p className="mt-1 text-xs text-[#829487]">
              Cada fase puede tener una personalidad diferente.
            </p>
            <div className="mt-4 space-y-3">
              {[
                ["introduction", "Introducción"],
                ["test", "Prueba"],
                ["solution", "Solución"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 text-sm font-bold"
                >
                  {label}
                  <select
                    value={
                      designSettings.phaseLayouts[
                        key as keyof typeof designSettings.phaseLayouts
                      ]
                    }
                    onChange={(event) =>
                      onDesignSettingsChange((previous) => ({
                        ...previous,
                        phaseLayouts: {
                          ...previous.phaseLayouts,
                          [key]: event.target.value,
                        },
                      }))
                    }
                    className="rounded-lg border border-[#173F32]/15 bg-white px-3 py-2 text-xs font-bold"
                  >
                    <option>Bienvenida</option>
                    <option>Contenido destacado</option>
                    <option>Revelación</option>
                    <option>Minimalista</option>
                  </select>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
