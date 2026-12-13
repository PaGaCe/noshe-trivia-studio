"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "firebase/auth";
import { Mic2, Sparkles, Trash2 } from "lucide-react";
import { contestRequest, speak } from "@/lib/contest-generator/client";
import {
  defaults, difficulties, factTopics, formats, mechanics, isOptInMechanic, personalities, settingsError, totalRounds, type FactTopic, type JobSummary, type Mechanic, type Settings,
} from "@/lib/contest-generator/model";

const api = "/api/generador";
const panel = "rounded-3xl border border-[#DADCCA] bg-white p-5 sm:p-7";
const field = "w-full rounded-xl border border-[#C7D2C7] bg-[#F7F5E9] px-3 py-2 text-[#173F32]";
const button = "rounded-xl bg-[#173F32] px-4 py-2.5 font-bold text-white disabled:opacity-50";
const statuses = { pending: "Pendiente", running: "Generando y validando", completed: "Preparado", retry: "Interrumpido", cancelled: "Cancelado", deleting: "Borrando concurso…" };
const levelLabels = { easy: "Fáciles", medium: "Medias", hard: "Difíciles" };
const formatLabels = { text: "Texto", image: "Imágenes", audio: "Audio", video: "Secuencias animadas" };

type StudioGeneration = { contestId: string; name: string; testCount: number; pendingTestCount: number };

export function ContestGeneratorView({ user, onContestGenerated }: { user: User | null; onContestGenerated?: (result: StudioGeneration) => void }) {
  const router = useRouter();
  const [settings, setSettings] = useState<Settings>(defaults);
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const requestId = useRef<string | null>(null);
  const deletingIds = useRef(new Set<string>());
  const authorized = user && !user.isAnonymous ? user : null;
  const polling = jobs.some(job => ["running", "pending", "deleting"].includes(job.status));

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    const load = () => contestRequest<{ jobs: JobSummary[]; ai: boolean }>(authorized, api).then(result => {
      if (!active) return;
      setJobs(result.jobs);
      setEnabled(result.ai);
      for (const id of deletingIds.current) {
        if (result.jobs.some(job => job.id === id)) continue;
        deletingIds.current.delete(id);
        setMessage("Se ha borrado el concurso.");
      }
    }).catch(error => { if (active) setMessage(error.message); });
    void load();
    const timer = polling ? window.setInterval(load, 2500) : undefined;
    return () => { active = false; window.clearInterval(timer); };
  }, [authorized, polling]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const refresh = () => setVoices(speechSynthesis.getVoices().filter(voice => voice.lang === "es-ES" && voice.localService));
    refresh();
    speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => speechSynthesis.removeEventListener("voiceschanged", refresh);
  }, []);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(previous => ({ ...previous, [key]: value }));
  }
  function deleteContest(job: JobSummary) {
    if (job.status !== "deleting" && !window.confirm(
      `¿Borrar «${job.name}»? Se eliminarán sus partidas, equipos, respuestas y resultados, y sus enlaces dejarán de funcionar. Esta acción es permanente.`,
    )) return;
    void submit("delete", job.id);
  }

  async function submit(action: string, id: string) {
    if (!authorized) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await contestRequest<{ job?: JobSummary; gameId?: string; deleted?: true }>(authorized, api, { action, id, ...(action === "create" ? { settings } : {}) });
      if (action === "create") requestId.current = null;
      if (result.deleted) {
        deletingIds.current.delete(id);
        setJobs(previous => previous.filter(job => job.id !== id));
        setMessage("Se ha borrado el concurso.");
      }
      if (result.job) {
        const job = result.job;
        if (job.status === "deleting") deletingIds.current.add(id);
        setJobs(previous => previous.some(item => item.id === job.id)
          ? previous.map(item => item.id === job.id ? job : item) : [job, ...previous]);
        if (action === "resume") setMessage("Se ha solicitado la reanudación.");
      }
      if (result.gameId) router.push("/autonomo?id=" + result.gameId + "&vista=mando");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Ha ocurrido un error."); }
    finally { setBusy(false); }
  }
  const [studioName, setStudioName] = useState("");
  const [studioCount, setStudioCount] = useState(26);
  const [includeDrafts, setIncludeDrafts] = useState(false);
  const [studioBusy, setStudioBusy] = useState(false);
  const [studioMessage, setStudioMessage] = useState("");

  async function generateStudio() {
    if (!authorized || studioBusy) return;
    setStudioBusy(true);
    setStudioMessage("");
    try {
      const result = await contestRequest<StudioGeneration>(authorized, api, {
        action: "generate-studio", id: crypto.randomUUID(),
        settings: { name: studioName, count: studioCount, includeDrafts },
      });
      setStudioMessage(`Concurso creado con ${result.testCount} pruebas.`);
      setStudioName("");
      onContestGenerated?.(result);
    } catch (error) { setStudioMessage(error instanceof Error ? error.message : "Error al generar."); }
    finally { setStudioBusy(false); }
  }

  const validation = settingsError(settings);
  const activeJob = jobs.some(job => ["running", "pending", "retry"].includes(job.status));
  return (
    <section className="mx-auto max-w-5xl space-y-5 text-[#173F32]">
      <header className="flex items-center gap-4">
        <span className="rounded-2xl bg-[#E8BE50] p-3"><Sparkles size={26} /></span>
        <div><h1 className="text-2xl font-black sm:text-4xl">Generador de concursos IA</h1>
          <p>Prepara un concurso editable o juega con el presentador virtual.</p></div>
      </header>
      {!authorized ? <p className={panel}>Inicia sesión en Studio para generar y guardar concursos.</p> : <>
        {studioMessage && <p role="status" className="rounded-xl bg-[#F7E5AB] p-3">{studioMessage}</p>}
        <form className={panel + " space-y-5"} onSubmit={event => {
          event.preventDefault();
          if (studioName.trim() && !studioBusy) void generateStudio();
        }}>
          <h2 className="text-xl font-black">Generar concurso para Studio</h2>
          <p className="text-sm text-[#37664B]">Genera pruebas del catálogo con un banco local. Revisa el contenido en Studio antes de la partida.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-bold">Nombre del concurso<input className={field} required maxLength={70} value={studioName} onChange={event => setStudioName(event.target.value)} /></label>
            <label className="font-bold">Número de pruebas<input className={field} type="number" required min={1} max={40} value={studioCount || ""} onChange={event => setStudioCount(Number(event.target.value))} /></label>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input className="mt-1" type="checkbox" checked={includeDrafts} onChange={event => setIncludeDrafts(event.target.checked)} />
            <span>Incluir borradores multimedia. Tendrás que completar sus archivos y revisar el contenido antes de activarlos.</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={button} disabled={!studioName.trim() || studioBusy}>
              {studioBusy ? "Generando…" : "Generar concurso"}
            </button>
            <p className="text-sm">{studioCount} pruebas · Se abrirá en el editor de Studio</p>
          </div>
        </form>

        <details className={panel}>
          <summary className="cursor-pointer text-xl font-black">Modo autónomo (presentador virtual)</summary>
          <div className="mt-5 space-y-5">
        {message && <p role="status" className="rounded-xl bg-[#F7E5AB] p-3">{message}</p>}
        <form className="space-y-5" onSubmit={event => {
          event.preventDefault();
          if (!validation && !activeJob && !busy) {
            requestId.current ??= crypto.randomUUID();
            void submit("create", requestId.current);
          }
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-bold">Nombre del concurso<input className={field} required maxLength={70} value={settings.name} onChange={event => update("name", event.target.value)} /></label>
            <label className="font-bold">Duración objetivo (minutos)<input className={field} type="number" min={1} max={180} value={settings.minutes} onChange={event => update("minutes", Number(event.target.value))} /></label>
            <label className="font-bold">Temática<input className={field} maxLength={100} value={settings.theme} onChange={event => update("theme", event.target.value)} /></label>
            <label className="font-bold">Público<input className={field} maxLength={80} value={settings.audience} onChange={event => update("audience", event.target.value)} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="grid grid-cols-2 gap-3"><legend className="mb-2 font-black">Dificultad</legend>
              {difficulties.map(key => <label key={key}>{levelLabels[key]}<input className={field} type="number" min={0} max={40} value={settings.difficulties[key]} onChange={event => update("difficulties", { ...settings.difficulties, [key]: Number(event.target.value) })} /></label>)}
            </fieldset>
            <fieldset className="grid grid-cols-2 gap-3"><legend className="mb-2 font-black">Formatos</legend>
              {formats.map(key => <label key={key}>{formatLabels[key]}<input className={field} type="number" min={0} max={40} value={settings.formats[key]} onChange={event => update("formats", { ...settings.formats, [key]: Number(event.target.value) })} /></label>)}
            </fieldset>
          </div>
          <fieldset className="rounded-2xl bg-[#F7F5E9] p-4">
            <legend className="font-bold">Temas con preguntas documentadas</legend>
            <div className="flex flex-wrap gap-4">
              {(Object.keys(factTopics) as FactTopic[]).map(topic => <label key={topic} className="flex items-center gap-2">
                <input type="checkbox" checked={settings.contentTopics?.includes(topic) ?? false} onChange={event => {
                  const active = event.target.checked;
                  setSettings(previous => ({ ...previous,
                    contentTopics: active ? [...(previous.contentTopics ?? []), topic] : previous.contentTopics?.filter(item => item !== topic),
                  }));
                }} />{factTopics[topic]}
              </label>)}
            </div>
            <label className="mt-3 flex items-center gap-2">
              <input type="checkbox" checked={settings.reuseQuestions ?? false} onChange={event => update("reuseQuestions", event.target.checked)} />
              Permitir reutilizar preguntas de concursos anteriores
            </label>
          </fieldset>
          <details className="rounded-2xl bg-[#F7F5E9] p-4">
            <summary className="cursor-pointer font-bold">Mecánicas, puntuación y participación</summary>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(Object.keys(mechanics) as Mechanic[]).map(id => <label key={id}>{mechanics[id]}
                <select className={field} value={settings.required.includes(id) ? "required" : settings.excluded.includes(id) ? "excluded" : "auto"} onChange={event => {
                  const value = event.target.value;
                  setSettings(previous => ({ ...previous,
                    required: [...previous.required.filter(item => item !== id), ...(value === "required" ? [id] : [])],
                    excluded: [...previous.excluded.filter(item => item !== id), ...(value === "excluded" ? [id] : [])],
                  }));
                }}><option value="auto">{isOptInMechanic(id) ? "Sin programar" : "Automática"}</option><option value="required">Obligatoria</option><option value="excluded">Excluida</option></select>
              </label>)}
              <label>Participación<select className={field} value={settings.participation} onChange={event => update("participation", event.target.value as Settings["participation"])}><option value="alternating">Alternar</option><option value="team">Por equipos</option><option value="individual">Individual, salvo pruebas con equipo obligatorio</option></select></label>
              <label>Puntos por acierto (Top 10 tiene reglas propias)<input className={field} type="number" min={1} max={10} value={settings.points} onChange={event => update("points", Number(event.target.value))} /></label>
              <label>Descansos de dos minutos<input className={field} type="number" min={0} max={5} value={settings.breaks} onChange={event => update("breaks", Number(event.target.value))} /></label>
            </div>
          </details>
          <details className="rounded-2xl bg-[#F7F5E9] p-4">
            <summary className="cursor-pointer font-bold">Presentador y voz</summary>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label><input type="checkbox" checked={settings.voice} onChange={event => update("voice", event.target.checked)} /> Voz en TV</label>
              <label><input type="checkbox" checked={settings.subtitles} onChange={event => update("subtitles", event.target.checked)} /> Subtítulos</label>
              <label>Personalidad<select className={field} value={settings.personality} onChange={event => update("personality", event.target.value as Settings["personality"])}>{personalities.map(item => <option key={item}>{item}</option>)}</select></label>
              <label>Voz local en español de España<select className={field} value={settings.voiceName} onChange={event => update("voiceName", event.target.value)}><option value="">Automática</option>{voices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name}</option>)}</select></label>
              <label>Velocidad <input className={field} type="range" min={0.8} max={1.25} step={0.05} value={settings.rate} onChange={event => update("rate", Number(event.target.value))} /></label>
              <label>Volumen <input className={field} type="range" min={0} max={1} step={0.05} value={settings.volume} onChange={event => update("volume", Number(event.target.value))} /></label>
              <button type="button" className={button + " inline-flex items-center gap-2"} disabled={!voices.length} onClick={() => speak("¡Buenas! Preparad los móviles y que empiece el juego.", settings)}><Mic2 size={17} /> Probar voz</button>
              {!voices.length && <p>Este navegador no ha detectado una voz local es-ES.</p>}
            </div>
          </details>
          <label className="block font-bold">Preparación temática<select className={field} value={settings.provider} onChange={event => update("provider", event.target.value as Settings["provider"])}>
            <option value="local">Generación local</option>{enabled && <option value="ai">IA para orientar la temática</option>}
          </select></label>
          {settings.provider === "ai" && <label className="block font-bold">Máximo de peticiones por ejecución<input className={field} type="number" min={1} max={3} value={settings.requestLimit} onChange={event => update("requestLimit", Number(event.target.value))} /></label>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={button} disabled={!!validation || activeJob || busy || !settings.name.trim()}>
              {busy ? "Preparando…" : "Generar concurso"}
            </button>
            <p>{totalRounds(settings)} pruebas · Modo sorpresa</p>
          </div>
          {validation && settings.name && <p>{validation}</p>}
        </form>
        <section className={panel + " space-y-3"}>
          <h2 className="text-xl font-black">Concursos generados</h2>
          {!jobs.length && <p>Aquí aparecerán tus concursos y su progreso.</p>}
          {jobs.map(job => <article key={job.id} className="space-y-2 rounded-2xl border border-[#DADCCA] p-4">
            <h3 className="font-black">{job.name}</h3>
            {job.status === "deleting" ? <p role="status">{statuses.deleting}</p> : <>
              <p>{statuses[job.status]} · {job.generated}/{job.total} pruebas validadas · {job.documented} con fuente · {job.resources} recursos · {job.estimatedSeconds / 60} min previstos</p>
              <progress aria-label={"Progreso de " + job.name} className="block w-full accent-[#407256]" max={job.total} value={job.generated} />
            </>}
            {job.issue && <p role="status">{job.issue}</p>}
            <div className="flex flex-wrap gap-2">
              {job.status === "completed" && <button className={button} disabled={busy} onClick={() => void submit("play", job.id)}>Abrir mando</button>}
              {job.canResume && job.status !== "deleting" &&
                <button className={button} disabled={busy} onClick={() => void submit("resume", job.id)}>Reanudar</button>}
              {["pending", "running", "retry"].includes(job.status) && <button className={button} disabled={busy} onClick={() => void submit("cancel", job.id)}>Cancelar</button>}
              {(job.status !== "deleting" || job.canResume) && <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-red-800 px-4 py-2.5 font-bold text-red-800 hover:bg-red-50 disabled:opacity-50" disabled={busy} onClick={() => deleteContest(job)}>
                <Trash2 size={17} aria-hidden="true" /> {job.status === "deleting" ? "Reintentar borrado" : "Borrar concurso"}
              </button>}
            </div>
          </article>)}
        </section>
          </div>
        </details>
      </>}
    </section>
  );
}
