import { randomUUID } from "node:crypto";
import { supportsRequestedContest } from "./catalog-compatibility";
import type { Firestore } from "firebase-admin/firestore";
import { ApiError } from "./firebase-server";
import { asRecord, defaults, difficulties, factTopics, formats, isOptInMechanic, mechanics, personalities, settingsError, totalRounds, type FactTopic, type JobSummary, type Mechanic, type Round, type Settings } from "./model";
import { buildPlan, buildRound, fingerprint, type Vocabulary } from "./planner";
import { aiEnabled, contestTheme, type ContestTheme } from "./provider";

export type PrivateJob = {
  ownerId: string; settings: Settings; status: JobSummary["status"]; generated: number;
  resources: number; leaseUntil: number; lease?: string; createdAt: number;
  activeGame?: string; deletionGames?: string[];
  issue?: string; vocabulary?: Vocabulary; themePlan?: ContestTheme; rounds?: Round[]; fingerprints?: string[];
};

export const jobRef = (db: Firestore, id: string) => db.collection("generatedContests").doc(id);
export const deletedJobRef = (db: Firestore, id: string) => db.collection("deletedGeneratedContests").doc(id);
export const ownerRef = (db: Firestore, uid: string) => db.collection("generatorOwners").doc(uid);

export function readSettings(value: unknown): Settings {
  const raw = asRecord(value);
  const number = (value: unknown, minimum: number, maximum: number) => {
    if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum)
      throw new ApiError(400, "Comprueba los valores numéricos de la configuración.");
    return value;
  };
  const integer = (value: unknown, minimum: number, maximum: number) => Math.round(number(value, minimum, maximum));
  const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const selection = (value: unknown) => {
    if (!Array.isArray(value)) return [];
    if (value.some(id => typeof id !== "string" || !(id in mechanics)))
      throw new ApiError(400, "La configuración contiene una mecánica desconocida.");
    return (Object.keys(mechanics) as Mechanic[]).filter(id => value.includes(id));
  };
  const selectedTopics = raw.contentTopics;
  const settings: Settings = {
    ...defaults, name: text(raw.name, 70), theme: text(raw.theme, 100), audience: text(raw.audience, 80),
    minutes: integer(raw.minutes, 1, 180), breaks: integer(raw.breaks, 0, 5), points: integer(raw.points, 1, 10),
    difficulties: Object.fromEntries(difficulties.map(key => [key, integer(asRecord(raw.difficulties)[key], 0, 40)])) as Settings["difficulties"],
    formats: Object.fromEntries(formats.map(key => [key, integer(asRecord(raw.formats)[key], 0, 40)])) as Settings["formats"],
    required: selection(raw.required), excluded: selection(raw.excluded),
    contentTopics: Array.isArray(selectedTopics)
      ? (Object.keys(factTopics) as FactTopic[]).filter(topic => selectedTopics.includes(topic))
      : defaults.contentTopics,
    reuseQuestions: raw.reuseQuestions === true,
    participation: raw.participation === "team" || raw.participation === "individual" ? raw.participation : "alternating",
    provider: raw.provider === "ai" ? "ai" : "local", requestLimit: integer(raw.requestLimit, 1, 3),
    voice: raw.voice !== false, personality: personalities.find(value => value === raw.personality) ?? defaults.personality,
    rate: number(raw.rate, 0.8, 1.25), volume: number(raw.volume, 0, 1), voiceName: text(raw.voiceName, 100),
    subtitles: raw.subtitles !== false,
  };
  const error = settingsError(settings);
  if (error) throw new ApiError(400, error);
  return settings;
}

export function summary(id: string, job: PrivateJob): JobSummary {
  return {
    id, name: job.settings.name, status: job.status, generated: job.generated, resources: job.resources,
    documented: job.rounds?.filter(round => round.source).length ?? 0,
    total: totalRounds(job.settings), estimatedSeconds: job.settings.minutes * 60,
    canResume: ["retry", "pending"].includes(job.status) || (["running", "deleting"].includes(job.status) && job.leaseUntil <= Date.now()),
    ...(job.issue ? { issue: job.issue } : {}),
  };
}

export async function ownedJob(db: Firestore, uid: string, id: string) {
  const snapshot = await jobRef(db, id).get();
  const job = snapshot.data() as PrivateJob | undefined;
  if (!job || job.ownerId !== uid) throw new ApiError(404, "Concurso desconocido.");
  return job;
}

export async function listJobs(db: Firestore, uid: string) {
  const owner = (await ownerRef(db, uid).get()).data();
  const ids = (owner?.jobs ?? []) as string[];
  if (!ids.length) return [];
  const jobs = await db.getAll(...ids.map(id => jobRef(db, id)));
  return jobs.flatMap(snapshot => {
    const job = snapshot.data() as PrivateJob | undefined;
    return job?.ownerId === uid ? [summary(snapshot.id, job)] : [];
  });
}

function usedMechanics(settings: Settings) {
  return (Object.keys(mechanics) as Mechanic[]).filter(id =>
    !settings.excluded.includes(id) && (!isOptInMechanic(id) || settings.required.includes(id)));
}

export async function createJob(db: Firestore, uid: string, settings: Settings, id: string) {
  if (!supportsRequestedContest(usedMechanics(settings)))
    throw new ApiError(409, "La generación está pendiente de adaptar las pruebas al catálogo original de Studio.");
  if (settings.provider === "ai" && !aiEnabled(uid)) throw new ApiError(403, "No hay un proveedor de IA autorizado para esta cuenta.");
  return db.runTransaction(async tx => {
    const ref = ownerRef(db, uid);
    const index = (await tx.get(ref)).data();
    const requested = (await tx.get(jobRef(db, id))).data() as PrivateJob | undefined;
    if (requested) {
      if (requested.ownerId !== uid) throw new ApiError(404, "Concurso desconocido.");
      if (requested.status === "deleting") throw new ApiError(409, "El concurso se está borrando.");
      return summary(id, requested);
    }
    if ((await tx.get(deletedJobRef(db, id))).exists) throw new ApiError(409, "Este identificador ya no está disponible.");
    const lastId = index?.jobs?.[0] as string | undefined;
    const last = lastId ? (await tx.get(jobRef(db, lastId))).data() as PrivateJob | undefined : undefined;
    if (last && ["pending", "running", "retry"].includes(last.status))
      throw new ApiError(409, "Reanuda o cancela el trabajo en curso antes de crear otro.");
    const day = new Date().toISOString().slice(0, 10);
    const submitted = index?.day === day ? Number(index.submitted) : 0;
    if (submitted >= 5) throw new ApiError(429, "Has alcanzado el límite diario de trabajos.");
    const job: PrivateJob = { ownerId: uid, settings, status: "pending", generated: 0, resources: 0, leaseUntil: 0, createdAt: Date.now() };
    tx.create(jobRef(db, id), job);
    tx.set(ref, { jobs: [id, ...(index?.jobs ?? []).slice(0, 19)], day, submitted: submitted + 1 }, { merge: true });
    return summary(id, job);
  });
}

export async function cancelJob(db: Firestore, uid: string, id: string) {
  return db.runTransaction(async tx => {
    const ref = jobRef(db, id);
    const current = (await tx.get(ref)).data() as PrivateJob | undefined;
    if (!current || current.ownerId !== uid) throw new ApiError(404, "Concurso desconocido.");
    if (current.status === "deleting") throw new ApiError(409, "El concurso se está borrando.");
    if (current.status === "completed") throw new ApiError(409, "El concurso ya está preparado.");
    const next = { ...current, status: "cancelled" as const, lease: "", leaseUntil: 0, generated: 0, resources: 0, issue: "" };
    delete next.rounds;
    delete next.fingerprints;
    tx.set(ref, next);
    return summary(id, next);
  });
}

export async function runJob(db: Firestore, uid: string, id: string) {
  // Previously saved jobs may resume after a deployment. Stop them until their
  // output can be opened by the original editor and presentation components.
  const ref = jobRef(db, id);
  const currentJob = (await ref.get()).data() as PrivateJob | undefined;
  const activeMechanics = currentJob?.settings
    ? usedMechanics(currentJob.settings)
    : Object.keys(mechanics);
  if (!supportsRequestedContest(activeMechanics)) {
    await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data() as PrivateJob | undefined;
      if (current?.ownerId === uid && ["pending", "running", "retry"].includes(current.status))
        tx.update(ref, { status: "retry", lease: "", leaseUntil: 0,
          issue: "Este trabajo requiere adaptarse a las plantillas originales de Studio." });
    });
    return;
  }
  const lease = randomUUID();
  const job = await db.runTransaction(async tx => {
    const current = (await tx.get(ref)).data() as PrivateJob | undefined;
    if (!current || current.ownerId !== uid || !["pending", "running", "retry"].includes(current.status)) return;
    if (current.leaseUntil > Date.now()) return;
    tx.update(ref, { status: "running", issue: "", lease, leaseUntil: Date.now() + 70_000 });
    return current;
  });
  if (!job) return;
  const update = (patch: Partial<PrivateJob>) => db.runTransaction(async tx => {
    const current = (await tx.get(ref)).data() as PrivateJob | undefined;
    if (current?.lease !== lease) return false;
    tx.update(ref, patch);
    return true;
  });
  try {
    const owner = ownerRef(db, uid);
    const historical = (await owner.get()).data()?.fingerprints as string[] | undefined;
    const used = new Set(job.settings.reuseQuestions ? [] : historical ?? []);
    const rounds = job.rounds ?? [];
    const fingerprints = job.fingerprints ?? [];
    for (const round of rounds) used.add(fingerprint(round));
    const themePlan = job.themePlan ?? (job.vocabulary ? { vocabulary: job.vocabulary }
      : job.settings.provider === "local" || aiEnabled(uid) ? await contestTheme(job.settings) : undefined);
    if (!themePlan) {
      await update({ status: "retry", issue: "El proveedor de IA no devolvió un plan utilizable.", leaseUntil: 0, lease: "" });
      return;
    }
    const plan = buildPlan(job.settings, id);
    for (let i = rounds.length; i < plan.length; i++) {
      const round = buildRound(plan[i], job.settings, themePlan.vocabulary, id + ":" + i, used, themePlan.preferredTopic);
      rounds.push(round);
      fingerprints.push(fingerprint(round));
      const resources = rounds.reduce((count, item) => count + (item.visual ? 3 : item.video ? 2 : Number(Boolean(item.audio || item.photo || item.public.resource))), 0);
      if (!await update({ rounds, fingerprints, themePlan, generated: rounds.length, resources })) return;
    }
    await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data() as PrivateJob | undefined;
      const history = (await tx.get(owner)).data()?.fingerprints as string[] | undefined;
      if (current?.lease !== lease) return;
      tx.update(ref, { status: "completed", lease: "", leaseUntil: 0 });
      const currentFingerprints = new Set(fingerprints);
      tx.set(owner, {
        fingerprints: [...(history ?? []).filter(hash => !currentFingerprints.has(hash)), ...currentFingerprints].slice(-400),
      }, { merge: true });
    });
  } catch (error) {
    const issue = error instanceof Error && error.message === "insufficient-ranked-sources"
      ? "Se han usado todas las clasificaciones compatibles. Crea otro trabajo con reutilización activada o cambia las mecánicas."
      : error instanceof Error && error.message === "insufficient-visual-clues"
        ? "Se han usado todas las ilustraciones. Activa la reutilización en otro trabajo para volver a usar esta mecánica."
        : error instanceof Error && error.message === "insufficient-licensed-photos"
          ? "Se han usado todas las fotografías del banco. Activa la reutilización en otro trabajo para volver a usar esta mecánica."
          : error instanceof Error && error.message === "insufficient-licensed-audio"
            ? "Se han usado todas las grabaciones. Activa la reutilización en otro trabajo para volver a usar esta mecánica."
            : error instanceof Error && error.message === "insufficient-licensed-video"
            ? "Se han usado todos los vídeos del banco. Activa la reutilización en otro trabajo para volver a usar esta mecánica."
            : "La generación se interrumpió. Puedes reanudarla desde el último paso guardado.";
    await update({ status: "retry", issue, leaseUntil: 0, lease: "" }).catch(() => undefined);
  }
}
