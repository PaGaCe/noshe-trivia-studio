import { MOBILE_PILOT_OPTIONS, type PilotSettings, isMobilePilotOption } from "@/lib/domain";

export function PilotTab({ value, onChange }: { value: PilotSettings; onChange: (value: PilotSettings) => void }) {
  return <section className="space-y-4 rounded-2xl bg-white/70 p-6">
    <h3 className="text-xl font-black">Prueba piloto</h3>
    <p className="text-sm text-[#718176]">Pregunta de práctica sin puntuación. Guarda el concurso y vuelve a iniciar la piloto desde Host para utilizar estos cambios.</p>
    <label className="block text-sm font-bold">Pregunta<textarea value={value.question} onChange={(event) => onChange({ ...value, question: event.target.value })} className="mt-2 min-h-24 w-full rounded-xl border p-3" /></label>
    <div className="grid gap-3 sm:grid-cols-2">{MOBILE_PILOT_OPTIONS.map((option) => <label key={option} className="text-sm font-bold">Opción {option}<input value={value.answers[option]} onChange={(event) => onChange({ ...value, answers: { ...value.answers, [option]: event.target.value } })} className="mt-2 w-full rounded-xl border p-3" /></label>)}</div>
    <label className="block text-sm font-bold">Respuesta correcta<select value={value.correctOption} onChange={(event) => { if (isMobilePilotOption(event.target.value)) onChange({ ...value, correctOption: event.target.value }); }} className="mt-2 w-full rounded-xl border p-3">{MOBILE_PILOT_OPTIONS.map((option) => <option key={option} value={option}>{option} — {value.answers[option]}</option>)}</select></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-bold">Duración (segundos)
        <input type="number" min="0" step="any" placeholder="Sin límite de tiempo" value={value.duration}
          onChange={(event) => onChange({ ...value, duration: event.target.value })} className="mt-2 w-full rounded-xl border p-3" />
      </label>
      <label className="block text-sm font-bold">Modalidad de participación
        <select value={value.participationMode} onChange={(event) => {
          const mode = event.target.value;
          if (mode === "team" || mode === "individual" || mode === "oral") onChange({ ...value, participationMode: mode });
        }} className="mt-2 w-full rounded-xl border p-3">
          <option value="team">Por equipos</option><option value="individual">Individual</option><option value="oral">Oral / manual</option>
        </select>
      </label>
    </div>
  </section>;
}
