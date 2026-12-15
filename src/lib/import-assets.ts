import { importBucket } from "@/lib/import-storage";
import { createHash } from "node:crypto";
import { type ImportAccess, assertImportDraft, assertCurrentGrant } from "@/lib/import-access";
import { ApiError, reply } from "@/lib/contest-generator/firebase-server";
import { detectImportMedia, IMPORT_MEDIA_LIMIT } from "@/lib/import-media";

export type MediaProvenance = {
  kind: "approved_url" | "local_image";
  sources: { id:string; source:string; permission:string; sha256:string; allowDerivatives:boolean }[];
  parents: string[];
  roots?: string[];
  transformation: string;
};

export async function openMediaDraft(access:ImportAccess,draftId:string) {
  if (!/^[a-f0-9]{64}$/.test(draftId)) throw new ApiError(404, "Solicitud no encontrada.");
  const draftRef = access.db.collection("importDrafts").doc(draftId);
  const draft = await draftRef.get();
  assertImportDraft(draft,access);
  if (draft.get("status") !== "draft") throw new ApiError(409, "El borrador no admite cambios.");
  return draftRef;
}

export async function uploadAsset(request: Request, access: ImportAccess, provenance?:MediaProvenance) {
  const {db,storage} = access;
  const draftId = new URL(request.url).searchParams.get("id") ?? "";
  const draftRef = await openMediaDraft(access,draftId);
  if (!request.body) throw new ApiError(400, "Falta el archivo.");
  const bucket = importBucket(storage);
  const mime = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!mime || !["image/png", "image/jpeg", "image/webp", "audio/wav", "audio/mpeg", "video/mp4"].includes(mime)) throw new ApiError(415, "Formato no admitido.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  try {
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.length;
      if (size >= IMPORT_MEDIA_LIMIT) { await reader.cancel(); throw new ApiError(413, "Archivo demasiado grande."); }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = Buffer.concat(chunks);
  if (!size || detectImportMedia(bytes) !== mime) throw new ApiError(415, "El contenido no coincide con el formato declarado.");
  const hash = createHash("sha256").update(bytes).digest("hex");
  const assetId = createHash("sha256").update(draftId).update("\0").update(hash).digest("hex");
  const location = `importDraftAssets/${draftId}/${assetId}`;
  try {
    await bucket.file(location).save(bytes, { resumable: false, metadata: { contentType: mime, cacheControl: "private, no-store" } });
    await db.runTransaction(async tx => {
      await assertCurrentGrant(access,tx);
      const latest = await tx.get(draftRef);
      assertImportDraft(latest,access);
      if (latest.get("status") !== "draft") throw new ApiError(409, "El borrador no admite cambios.");
      const assetRef=draftRef.collection("assets").doc(assetId);
      const existing=await tx.get(assetRef);
      const recorded=existing.get("provenance") as MediaProvenance|undefined;
      let updated=provenance;
      // Reusing the same bytes must preserve their registered rights and origins.
      if (provenance && recorded) {
        const sources=new Map(recorded.sources.map(source=>[source.id+":"+source.sha256,source]));
        for (const source of provenance.sources) {
          const identity=source.id+":"+source.sha256;
          const previous=sources.get(identity);
          if (!previous || !source.allowDerivatives) sources.set(identity,source);
        }
        const roots=[...new Set([...(recorded.roots??[]),...(provenance.roots??[])])];
        const parents=[...new Set([...recorded.parents,...provenance.parents])];
        if (sources.size>32 || roots.length>32 || parents.length>32) throw new ApiError(422,"media_provenance_limit");
        updated={...recorded,sources:[...sources.values()],parents,roots};
      }
      tx.set(assetRef,{hash,location,contentType:mime,size,status:"uploaded",updatedAt:Date.now(),
        ...(updated ? {provenance:updated} : {})},{merge:true});
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, "No se pudo guardar el archivo.");
  }
  return reply({ id: assetId, status: "uploaded", validated: false }, 201);
}
