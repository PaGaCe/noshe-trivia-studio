import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { ApiError, readBody, reply } from "./contest-generator/firebase-server";
import { type ImportAccess, importAccess, assertImportDraft, assertCurrentGrant } from "./import-access";
import { checkHistory, historyFingerprints, writeHistory } from "./content-history";
import type { MediaProvenance } from "./import-assets";
import { surpriseEnabled, surpriseIssues } from "./surprise-policy";
import { readImportManifest } from "./import-manifest";
import { convertImport, type ImportIssue, type VerifiedAsset } from "./import-converter";
import { checkFfmpeg, decodeImportMedia, readPrivateBytes, presentationCopy } from "./import-storage";

export function draftStatus(snapshot: DocumentSnapshot) {
  return { id:snapshot.id, status:snapshot.get("status"), ready:false,
    ...(snapshot.get("status") === "imported" ? {contestId:snapshot.get("contestId")} : {}) };
}

function revision(snapshot: DocumentSnapshot) {
  const time = snapshot.updateTime!;
  return time.seconds + "-" + time.nanoseconds;
}
function record(value: unknown): value is Record<string,unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function requireReview(value: unknown, ids: string[], version:string) {
  if (!record(value) || value.revision !== version) throw new ApiError(409,"Valida la versión actual del borrador.");
  const evidence = value.evidence;
  if (value.editorialChecked !== true || !record(evidence) || Object.keys(evidence).length !== ids.length ||
    !ids.every(id => {
      const row = evidence[id];
      return record(row) && row.playbackChecked === true &&
        Object.keys(row).every(key => ["source","permission","transformation","playbackChecked"].includes(key)) &&
        [row.source,row.permission,row.transformation].every(v => typeof v === "string" && v.trim() && v.length <= 1000);
    })) throw new ApiError(422,"Falta la revisión editorial, de permisos o de reproducción.");
  return evidence;
}

// Validate and finalize always use the same conversion. No Storage I/O in a retryable transaction.
export async function processImport(request: Request, mode: boolean | "history") {
  return processAuthorizedImport(request,mode,await importAccess(request));
}

export async function processAuthorizedImport(request: Request, mode: boolean | "history", access: ImportAccess) {
  const finalize = mode === true;
  const {db,ownerId:uid,actorId,storage,delegated} = access;
  if (mode === "history" && !delegated) throw new ApiError(403,"Operación reservada a agentes autorizados.");
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9]{64}$/.test(id)) throw new ApiError(404,"Solicitud no encontrada.");
  const ref = db.collection("importDrafts").doc(id);
  const draft = await ref.get();
  assertImportDraft(draft,access);
  if (mode === "history" && draft.get("status") !== "draft") throw new ApiError(409,"Se requiere un borrador abierto.");
  if (draft.get("status") === "imported") return reply(draftStatus(draft));
  if (draft.get("status") !== "draft") throw new ApiError(409,"Estado incompatible.");
  const manifest = readImportManifest(draft.get("manifest"));
  const version = revision(draft);
  function result(issues: ImportIssue[]) {
    return reply({ id,status:"draft",ready:false,revision:version,issues },finalize ? 422 : 200);
  }
  if (!manifest) return result([{code:"manifest_missing_or_invalid"}]);
  const blocked = manifest.contest.surprise ? surpriseIssues(manifest) : [];
  if (finalize && blocked.length) return result(blocked);
  const ids = [...new Set(manifest.tests.flatMap(test => Object.values(test.assets)))];
  const approval=finalize ? await readBody(request,300_000) : null;
  const technical=record(approval) && approval.technicalOnly===true;
  if (technical && (!delegated || !surpriseEnabled() || !ids.length ||
      Object.keys(approval).some(key=>!["technicalOnly","revision"].includes(key))))
    throw new ApiError(422,"technical_import_unavailable");
  if (technical && approval.revision!==version) throw new ApiError(409,"Valida la versión actual del borrador.");
  const evidence=finalize && !technical ? requireReview(approval,ids,version) : {};
  const rows = ids.length ? await db.getAll(...ids.map(key => ref.collection("assets").doc(key))) : [];
  const assets = new Map<string,VerifiedAsset>();
  const provenance = new Map<string,MediaProvenance>();
  for (const row of rows) {
    if (row.exists && row.get("status") === "uploaded") {
      const {contentType,size,hash,location} = row.data()!;
      assets.set(row.id,{contentType,size,hash,location});
      const origin=row.get("provenance") as MediaProvenance|undefined;
      if (origin) provenance.set(row.id,origin);
    }
  }
  const plan = convertImport(manifest,id,assets);
  if (technical && plan.ok && ids.some(assetId=>!provenance.has(assetId)))
    throw new ApiError(422,"technical_import_requires_provenance");
  const issues: ImportIssue[] = plan.ok ? [] : plan.issues;
  if (ids.some(key => !assets.has(key)) && !issues.some(i => i.code === "asset_missing")) issues.push({code:"asset_missing"});
  issues.push(...blocked);
  if (!plan.ok) return result(issues);
  const copies = new Map<string,VerifiedAsset & {assetId:string}>();
  const durations = new Map<string,number>();
  const hasMedia = plan.bindings.length > 0;
  const ffmpeg = hasMedia ? await checkFfmpeg() : true;
  if (hasMedia && !ffmpeg) issues.push({code:"ffmpeg_unavailable"});
  for (const binding of plan.bindings) {
    const {assetId,order:testIndex} = binding;
    if (plan.surprise && provenance.get(assetId)?.sources.some(source=>!source.allowDerivatives)) {
      issues.push({code:"surprise_media_derivatives_denied",testIndex});
      continue;
    }
    const asset = assets.get(assetId)!;
    const bytes = await readPrivateBytes(storage,id,assetId,asset);
    if (!bytes) { issues.push({code:"asset_integrity_invalid",testIndex}); continue; }
    const millis = await decodeImportMedia(bytes,asset.contentType);
    if (millis === null) { issues.push({code:"asset_decode_failed",testIndex}); continue; }
    const kind = plan.tests[testIndex].libraryId;
    if ((kind === 6 && Math.round(millis/1000) !== 40) || (kind === 16 && (millis < 30000 || millis > 60000)) ||
        (kind === 8 && binding.phase === "fullVideo" && (millis < 60000 || millis > 120000)))
      issues.push({code:"asset_duration_invalid",testIndex});
    if (plan.surprise && !blocked.length) {
      const copy = await presentationCopy(storage,id,bytes,asset.contentType,finalize);
      if (!copy) issues.push({code:"surprise_media_invalid",testIndex});
      else copies.set(assetId,copy);
    }
    durations.set(assetId,millis);
  }
  if (issues.length || (!finalize && mode !== "history")) return result(issues);
  const fingerprints = historyFingerprints(manifest.pilot,manifest.tests.map(test=>({
    test,media:Object.entries(test.assets).flatMap(([field,assetId])=>{
      const hash=assets.get(assetId)?.hash;
      const origin=provenance.get(assetId);
      const lineage=origin ? new Set([hash,...(origin.roots??[]),...origin.sources.map(source=>source.sha256)]) : [];
      return [{field,hash,identity:test.history?.media?.[field]},
        ...[...lineage].filter(Boolean).map(root=>({field,identity:"studio-media:"+root}))];
    }),
  })));
  if (mode === "history") {
    const report = await checkHistory(db,uid,fingerprints);
    await assertCurrentGrant(access);
    const latest = await ref.get();
    assertImportDraft(latest,access);
    if (latest.get("status") !== "draft" || revision(latest) !== version)
      throw new ApiError(409,"El borrador ha cambiado. Repite la comprobación.");
    return reply({id,status:"draft",ready:false,revision:version,issues:[],...report});
  }

  const contest = db.collection("contests").doc();
  const vault = db.collection("surpriseContests").doc(contest.id);
  const tests = plan.tests.map(() => (plan.surprise ? vault : contest).collection("tests").doc());
  const status = await db.runTransaction(async tx => {
    await assertCurrentGrant(access,tx);
    const current = await tx.get(ref);
    assertImportDraft(current,access);
    if (current.get("status") === "imported") return draftStatus(current);
    if (current.get("status") !== "draft" || revision(current) !== version)
      throw new ApiError(409,"El borrador ha cambiado. Repite la validación.");
    if (technical) {
      const report=await tx.get(db.collection("mcpReviews").doc(id));
      if (report.get("revision")!==version || report.get("agentId")!==actorId)
        throw new ApiError(409,"Comprueba el historial de esta revisión antes de importar.");
    }
    if (rows.length) {
      const latest = await tx.getAll(...rows.map(row => row.ref));
      if (latest.some((row,i) => !row.exists || !row.updateTime!.isEqual(rows[i].updateTime!)))
        throw new ApiError(409,"Han cambiado los recursos. Repite la validación.");
    }
    const times = {createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()};
    if (plan.surprise) {
      // No user-supplied title, subtitle, preview, test list or pilot in Studio.
      tx.create(contest,{surprise:true,ownerId:uid,name:"Concurso sorpresa · " + contest.id.slice(-5),
        status:"draft",testCount:tests.length,...times});
      tx.create(vault,{ownerId:uid,pilot:plan.contest.settings.pilot,participants:manifest.contest.participants ?? null,
        testIds:tests.map(test => test.id),mediaRefs:plan.bindings.map(binding => binding.ref)});
    } else tx.create(contest,{...plan.contest,ownerId:uid,...times});
    plan.tests.forEach((test,i) => tx.create(tests[i],{...test,...times}));
    for (const binding of plan.bindings) {
      const {assetId,order} = binding;
      tx.create(db.collection("importMedia").doc(binding.ref), {
        ...binding, ...(plan.surprise ? copies.get(assetId)! : assets.get(assetId)!), durationMs:durations.get(assetId), draftId:id, ownerId:uid,
        contestId:contest.id,testId:tests[order].id,surprise:plan.surprise,
        ...(provenance.has(assetId) ? {provenance:provenance.get(assetId)} : {}),
      });
      tx.update(ref.collection("assets").doc(assetId),{status:"validated",
        evidence:technical ? {technical:true,playbackChecked:false} : evidence[assetId],validatedAt:times.updatedAt});
    }
    writeHistory(tx,db,uid,contest.id,fingerprints,"import");
    tx.update(ref,{status:"imported",contestId:contest.id,
      ...(technical ? {technicalImport:true} : {editorialCheckedBy:actorId}),importRevision:version,updatedAt:Date.now()});
    return {id,status:"imported",contestId:contest.id,ready:false};
  });
  return reply(status);
}
