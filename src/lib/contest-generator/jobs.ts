import type { Firestore } from "firebase-admin/firestore";
import { ApiError } from "./firebase-server";
import { totalRounds, type JobSummary, type Round, type Settings } from "./model";



export type PrivateJob = {
  ownerId: string; settings: Settings; status: JobSummary["status"]; generated: number;
  resources: number; leaseUntil: number; lease?: string; createdAt: number;
  activeGame?: string; deletionGames?: string[];
  issue?: string; rounds?: Round[]; fingerprints?: string[];
};

export const jobRef = (db: Firestore, id: string) => db.collection("generatedContests").doc(id);
export const deletedJobRef = (db: Firestore, id: string) => db.collection("deletedGeneratedContests").doc(id);
export const ownerRef = (db: Firestore, uid: string) => db.collection("generatorOwners").doc(uid);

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
