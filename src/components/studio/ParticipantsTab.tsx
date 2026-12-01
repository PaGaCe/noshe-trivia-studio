import type { Dispatch, SetStateAction } from "react";
import type { ParticipantSettings } from "./types";

type ParticipantsTabProps = {
  participantSettings: ParticipantSettings;
  onParticipantSettingsChange: Dispatch<SetStateAction<ParticipantSettings>>;
};

export function ParticipantsTab({
  participantSettings,
  onParticipantSettingsChange,
}: ParticipantsTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xl font-black">Participación y equipos</h3>
        <p className="mt-1 text-sm text-[#829487]">
          Decide cómo entrarán los jugadores y cómo verán la clasificación.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
        <div className="space-y-5">
          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Modalidad de participación</h4>
            <p className="mt-1 text-xs text-[#829487]">
              Es la modalidad por defecto de la sesión. Cada prueba puede elegir
              la suya en su editor y combinar modalidades dentro del mismo
              concurso.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {["Por equipos", "Individual", "Oral / manual"].map((mode) => (
                <button
                  key={mode}
                  onClick={() =>
                    onParticipantSettingsChange((previous) => ({
                      ...previous,
                      mode,
                      allowTeamCreation: mode === "Por equipos",
                    }))
                  }
                  className={`rounded-2xl border p-4 text-left transition ${
                    participantSettings.mode === mode
                      ? "border-[#173F32] bg-[#173F32] text-white"
                      : "border-[#173F32]/10 bg-white/60 hover:bg-white"
                  }`}
                >
                  <span className="text-2xl">
                    {mode === "Por equipos"
                      ? "👥"
                      : mode === "Individual"
                        ? "🙋"
                        : "🎤"}
                  </span>
                  <span className="mt-3 block text-sm font-black">{mode}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <h4 className="font-black">Configuración de acceso</h4>
            <div className="mt-4 space-y-4">
              {[
                [
                  "requireName",
                  "Pedir nombre al entrar",
                  "Los participantes se identifican antes de jugar.",
                ],
                [
                  "allowLateJoin",
                  "Permitir incorporaciones tardías",
                  "Los jugadores podrán unirse con la sesión ya empezada.",
                ],
              ].map(([key, label, description]) => {
                const settingKey = key as "requireName" | "allowLateJoin";
                return (
                  <label
                    key={key}
                    className="flex cursor-pointer items-start justify-between gap-4"
                  >
                    <span>
                      <span className="block text-sm font-bold">{label}</span>
                      <span className="mt-1 block text-xs text-[#829487]">
                        {description}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={participantSettings[settingKey]}
                      onChange={(event) =>
                        onParticipantSettingsChange((previous) => ({
                          ...previous,
                          [settingKey]: event.target.checked,
                        }))
                      }
                      className="mt-1 h-5 w-5 accent-[#173F32]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {participantSettings.mode === "Por equipos" && (
            <div className="rounded-2xl bg-white/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-black">Tamaño de los equipos</h4>
                  <p className="mt-1 text-xs text-[#829487]">
                    Esta preferencia se aplicará cuando creemos una sesión.
                  </p>
                </div>
                <select
                  value={participantSettings.teamSize}
                  onChange={(event) =>
                    onParticipantSettingsChange((previous) => ({
                      ...previous,
                      teamSize: event.target.value,
                    }))
                  }
                  className="rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold"
                >
                  <option>Sin límite</option>
                  <option>2 personas</option>
                  <option>3 personas</option>
                  <option>4 personas</option>
                  <option>5 personas</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl bg-[#173F32] p-6 text-[#F6EEDC]">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">
              Modalidad por defecto
            </p>
            <h4 className="mt-2 text-2xl font-black">
              {participantSettings.mode}
            </h4>
            <div className="mt-6 space-y-3 rounded-2xl bg-white/10 p-4 text-sm">
              <p className="flex justify-between gap-3">
                <span className="text-[#B9C9BD]">Identificación</span>
                <strong>
                  {participantSettings.requireName ? "Nombre" : "Opcional"}
                </strong>
              </p>
              {participantSettings.mode === "Por equipos" && (
                <p className="flex justify-between gap-3">
                  <span className="text-[#B9C9BD]">Equipos</span>
                  <strong>{participantSettings.teamSize}</strong>
                </p>
              )}
              <p className="flex justify-between gap-3">
                <span className="text-[#B9C9BD]">Unirse tarde</span>
                <strong>
                  {participantSettings.allowLateJoin ? "Permitido" : "Cerrado"}
                </strong>
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white/70 p-6">
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="block font-black">Mostrar clasificación</span>
                <span className="mt-1 block text-xs text-[#829487]">
                  Los jugadores podrán consultar el marcador durante el
                  concurso.
                </span>
              </span>
              <input
                type="checkbox"
                checked={participantSettings.showLeaderboard}
                onChange={(event) =>
                  onParticipantSettingsChange((previous) => ({
                    ...previous,
                    showLeaderboard: event.target.checked,
                  }))
                }
                className="mt-1 h-5 w-5 accent-[#173F32]"
              />
            </label>
            <div className="mt-5 rounded-xl border border-dashed border-[#A9B8AA] bg-[#F6EEDC]/60 p-4 text-xs leading-relaxed text-[#718176]">
              <strong className="text-[#173F32]">Sesiones:</strong> abre una
              sesión desde la cabecera del editor para generar el código de
              acceso y el QR. Los jugadores entran desde{" "}
              <strong>/join</strong> y el presentador controla el directo desde{" "}
              <strong>/host</strong>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
