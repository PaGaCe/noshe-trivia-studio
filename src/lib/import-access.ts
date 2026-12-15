import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import { ApiError, identity } from "./contest-generator/firebase-server";

export async function importAccess(request: Request) {
  const services = await identity(request,true);
  const actorId = services.uid;
  const grant = await services.db.collection("importAgentGrants").doc(actorId).get();
  const delegated = grant.exists;
  const ownerId = delegated ? grant.get("ownerId") : actorId;
  if (grant.get("oauth") === true) throw new ApiError(403,"Acceso reservado a OAuth.");
  if (delegated) assertGrant(grant,actorId,ownerId);
  return {...services,ownerId:ownerId as string,actorId,delegated};
}

export type ImportAccess = Awaited<ReturnType<typeof importAccess>> & { oauthHash?:string };

function assertGrant(grant:DocumentSnapshot,actorId:string,ownerId:unknown) {
  if (grant.get("enabled") !== true || typeof ownerId !== "string" ||
      !ownerId || ownerId.includes("/") || ownerId === actorId || grant.get("ownerId") !== ownerId ||
      !(grant.get("expiresAt")?.toMillis?.() > Date.now())) {
    throw new ApiError(403,"Autorización de importación no disponible.");
  }
}

export async function assertCurrentGrant({db,ownerId,actorId,delegated,oauthHash}:ImportAccess,tx?:Transaction) {
  if (!delegated) return;
  const ref = db.collection("importAgentGrants").doc(actorId);
  const grant = await (tx ? tx.get(ref) : ref.get());
  assertGrant(grant,actorId,ownerId);
  if (grant.get("oauth") === true || oauthHash) {
    if (!oauthHash || grant.get("accessHash") !== oauthHash || !(grant.get("accessUntil") > Date.now()))
      throw new ApiError(401,"Autorización caducada.");
  }
}

export function assertImportDraft(snapshot:DocumentSnapshot, {ownerId,actorId,delegated}:ImportAccess) {
  const creator = snapshot.get("agentId");
  if (!snapshot.exists || snapshot.get("ownerId") !== ownerId ||
      (delegated ? creator !== actorId : creator !== undefined)) {
    throw new ApiError(404,"Solicitud no encontrada.");
  }
}
