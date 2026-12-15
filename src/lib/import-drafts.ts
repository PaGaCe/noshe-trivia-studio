import { draftStatus } from "@/lib/import-service";
import { createHash } from "node:crypto";
import { type ImportAccess, assertImportDraft, assertCurrentGrant } from "@/lib/import-access";
import { ApiError, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { readImportManifest } from "@/lib/import-manifest";

export async function reserveDraft(request: Request, access: ImportAccess) {
  const {db,ownerId,actorId,delegated} = access;
  const body = await readBody(request, 2048);
  if (!body || typeof body !== "object" || Array.isArray(body) ||
    !Object.keys(body).every((key) => key === "requestId") ||
    typeof (body as { requestId?: unknown }).requestId !== "string") {
    throw new ApiError(400, "Solicitud no válida.");
  }
  const requestId = (body as { requestId: string }).requestId;
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(requestId)) throw new ApiError(400, "Identificador de solicitud no válido.");
  const id = createHash("sha256").update(delegated ? JSON.stringify([ownerId,actorId]) : ownerId).update("\0").update(requestId).digest("hex");
  const ref = db.collection("importDrafts").doc(id);
  const existing = await db.runTransaction(async tx => {
    await assertCurrentGrant(access,tx);
    const current = await tx.get(ref);
    if (current.exists) {
      assertImportDraft(current,access);
      return draftStatus(current);
    }
    tx.create(ref, { ownerId, ...(delegated ? {agentId:actorId} : {}), status: "draft", createdAt: Date.now(), updatedAt: Date.now() });
    return null;
  });
  return reply(existing ?? { id, status: "draft", ready: false }, existing ? 200 : 201);
}

export async function getDraft(request: Request, access: ImportAccess) {
  const {db} = access;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9]{64}$/.test(id)) throw new ApiError(404, "Solicitud no encontrada.");
  const snapshot = await db.collection("importDrafts").doc(id).get();
  assertImportDraft(snapshot,access);
  return reply(draftStatus(snapshot));
}

export async function saveDraft(request: Request, access: ImportAccess) {
  const {db} = access;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9]{64}$/.test(id)) throw new ApiError(404, "Solicitud no encontrada.");
  const manifest = readImportManifest(await readBody(request, 300_000));
  if (!manifest) throw new ApiError(400, "Manifiesto no válido.");
  const ref = db.collection("importDrafts").doc(id);
  await db.runTransaction(async tx => {
    await assertCurrentGrant(access,tx);
    const current = await tx.get(ref);
    assertImportDraft(current,access);
    if (current.get("status") !== "draft") throw new ApiError(409, "El borrador no admite cambios.");
    if (current.get("manifest")?.contest?.surprise === true && !manifest.contest.surprise)
      throw new ApiError(409, "Un borrador sorpresa no se puede convertir en uno convencional.");
    tx.update(ref, { manifest, updatedAt: Date.now() });
  });
  return reply({ id, status: "draft", ready: false });
}
