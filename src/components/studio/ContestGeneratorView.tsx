"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "firebase/auth";
import { Trash2 } from "lucide-react";
import { contestRequest } from "@/lib/contest-generator/client";
import type { JobSummary } from "@/lib/contest-generator/model";

const api = "/api/generador";
const button = "rounded-xl bg-[#173F32] px-4 py-2.5 font-bold text-white disabled:opacity-50";

export function ContestGeneratorView({ user }: { user: User | null }) {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const authorized = user && !user.isAnonymous ? user : null;
  const polling = jobs.some(job => job.status === "deleting");

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    const load = () => contestRequest<{ jobs: JobSummary[] }>(authorized, api)
      .then(result => { if (active) setJobs(result.jobs); })
      .catch(error => { if (active) setMessage(error.message); });
    void load();
    const timer = polling ? window.setInterval(load, 2500) : undefined;
    return () => { active = false; window.clearInterval(timer); };
  }, [authorized, polling]);

  async function submit(action: "play" | "cancel" | "delete", job: JobSummary) {
    if (!authorized || busy) return;
    if (action === "delete" && job.status !== "deleting" &&
      !window.confirm(`¿Borrar «${job.name}» y sus partidas, equipos, respuestas y resultados?`)) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await contestRequest<{ job?: JobSummary; gameId?: string; deleted?: true }>(
        authorized, api, { action, id: job.id },
      );
      if (result.deleted) setJobs(previous => previous.filter(item => item.id !== job.id));
      if (result.job) setJobs(previous => previous.map(item => item.id === job.id ? result.job! : item));
      if (result.gameId) router.push("/autonomo?id=" + result.gameId + "&vista=mando");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ha ocurrido un error.");
    } finally { setBusy(false); }
  }

  return (
    <section className="mx-auto max-w-5xl space-y-5 text-[#173F32]">
      <h1 className="text-2xl font-black sm:text-4xl">Concursos autónomos guardados</h1>
      {!authorized ? <p>Inicia sesión en Studio para consultar tus concursos guardados.</p> : (
        <section className="space-y-3 rounded-3xl border border-[#DADCCA] bg-white p-5 sm:p-7">
          {message && <p role="status">{message}</p>}
          {!jobs.length && <p>No tienes concursos autónomos guardados.</p>}
          {jobs.map(job => (
            <article key={job.id} className="space-y-3 rounded-2xl border border-[#DADCCA] p-4">
              <h2 className="font-black">{job.name}</h2>
              <p>{job.status === "completed" ? "Preparado" : job.status === "deleting" ? "Borrando…" : "Preparación interrumpida"}</p>
              {job.issue && <p role="status">{job.issue}</p>}
              <div className="flex flex-wrap gap-2">
                {job.status === "completed" && <button className={button} disabled={busy} onClick={() => void submit("play", job)}>Abrir mando</button>}
                {["pending", "running", "retry"].includes(job.status) && <button className={button} disabled={busy} onClick={() => void submit("cancel", job)}>Cancelar preparación</button>}
                {(job.status !== "deleting" || job.canResume) && <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-red-800 px-4 py-2.5 font-bold text-red-800 disabled:opacity-50" disabled={busy} onClick={() => void submit("delete", job)}>
                  <Trash2 size={17} aria-hidden="true" /> {job.status === "deleting" ? "Reintentar borrado" : "Borrar concurso"}
                </button>}
              </div>
            </article>
          ))}
        </section>
      )}
    </section>
  );
}
