import { randomUUID } from "node:crypto";
import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { ApiError } from "./firebase-server";
import { displayRef, privateRef } from "./game";
import { deletedJobRef, jobRef, ownerRef, summary, type PrivateJob } from "./jobs";
import type { JobSummary } from "./model";

export async function requestDeletion(db: Firestore, uid: string, id: string): Promise<{ job?: JobSummary; deleted?: true }> {
  const ref = jobRef(db, id);
  return db.runTransaction(async tx => {
    const job = (await tx.get(ref)).data() as PrivateJob | undefined;
    if (!job) {
      if ((await tx.get(deletedJobRef(db, id))).get("ownerId") === uid) return { deleted: true };
      throw new ApiError(404, "Concurso desconocido.");
    }
    if (job.ownerId !== uid) throw new ApiError(404, "Concurso desconocido.");
    if (job.status === "deleting") return { job: summary(id, job) };

    const games = await tx.get(db.collection("autonomousGames").where("contestId", "==", id));
    const gameIds = new Set(games.docs.filter(game => game.get("ownerId") === uid).map(game => game.id));
    if (job.activeGame) {
      gameIds.add(job.activeGame);
      tx.delete(displayRef(db, job.activeGame));
    }

    // Keep game IDs until recursive deletion succeeds, even if a partial failure removes a root document.
    const deletion = { status: "deleting" as const, lease: "", leaseUntil: 0, issue: "", deletionGames: [...gameIds] };
    tx.update(ref, deletion);
    return { job: summary(id, { ...job, ...deletion }) };
  });
}

export async function runDeletion(db: Firestore, uid: string, id: string) {
  const ref = jobRef(db, id);
  const lease = randomUUID();
  const games = await db.runTransaction(async tx => {
    const job = (await tx.get(ref)).data() as PrivateJob | undefined;
    if (!job || job.ownerId !== uid || job.status !== "deleting" || job.leaseUntil > Date.now()) return;
    tx.update(ref, { lease, leaseUntil: Date.now() + 70_000, issue: "" });
    return job.deletionGames ?? [];
  });
  if (!games) return;

  try {
    for (const gameId of games) {
      await displayRef(db, gameId).delete();
      await db.recursiveDelete(privateRef(db, gameId));
      const saved = await db.runTransaction(async tx => {
        if ((await tx.get(ref)).get("lease") !== lease) return false;
        tx.update(ref, { deletionGames: FieldValue.arrayRemove(gameId) });
        return true;
      });
      if (!saved) return;
    }

    await db.runTransaction(async tx => {
      if ((await tx.get(ref)).get("lease") !== lease) return;
      tx.set(ownerRef(db, uid), { jobs: FieldValue.arrayRemove(id) }, { merge: true });
      tx.set(deletedJobRef(db, id), { ownerId: uid });
      tx.delete(ref);
    });
  } catch {
    await db.runTransaction(async tx => {
      if ((await tx.get(ref)).get("lease") !== lease) return;
      tx.update(ref, { lease: "", leaseUntil: 0, issue: "El borrado se interrumpió. Puedes volver a intentarlo." });
    });
  }
}
