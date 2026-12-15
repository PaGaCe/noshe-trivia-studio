import { createHash } from "node:crypto";
import { ApiError } from "../contest-generator/firebase-server";
import { openMediaDraft, uploadAsset, type MediaProvenance } from "../import-assets";
import { detectImportMedia } from "../import-media";
import { decodeImportMedia } from "../import-storage";
import type { ImportAccess } from "../import-access";
import { download, FileError, httpsMediaTarget } from "./media";

type Source = MediaProvenance["sources"][number] & { url:URL };
export class MediaToolError extends ApiError {
  constructor(code:string,status=422) { super(status,code); }
}

function sources():Source[] {
  try {
    const config:unknown=JSON.parse(process.env.STUDIO_MCP_MEDIA_SOURCES || "[]");
    if (!Array.isArray(config) || config.length>128) throw new Error();
    const entries=config.map((row:Record<string,unknown>)=>{
      if (!row || typeof row.id!=="string" || !/^[a-z0-9_-]{1,64}$/.test(row.id) ||
          typeof row.url!=="string" || typeof row.sha256!=="string" || !/^[a-f0-9]{64}$/.test(row.sha256) ||
          typeof row.source!=="string" || !row.source.trim() || row.source.length>500 ||
          typeof row.permission!=="string" || !row.permission.trim() || row.permission.length>500 ||
          typeof row.allowDerivatives!=="boolean") throw new Error();
      return {id:row.id,url:httpsMediaTarget(row.url),sha256:row.sha256,source:row.source,
        permission:row.permission,allowDerivatives:row.allowDerivatives};
    });
    if (new Set(entries.map(row=>row.id)).size!==entries.length || new Set(entries.map(row=>row.url.href)).size!==entries.length)
      throw new Error();
    return entries;
  } catch {
    throw new MediaToolError("media_sources_config_invalid",503);
  }
}

// Publish neutral handles only. URLs and rights statements stay in server configuration.
export function sourceHandles() { return sources().map(row=>row.id); }

export async function uploadMediaBytes(access:ImportAccess,id:string,bytes:Buffer,mime:string,provenance:MediaProvenance) {
  return uploadAsset(new Request("https://studio.invalid/?id="+id,{method:"POST",
    headers:{"content-type":mime},body:new Uint8Array(bytes)}),access,provenance);
}

export async function receiveApprovedMedia(access:ImportAccess,id:string,source:unknown) {
  await openMediaDraft(access,id);
  if (typeof source!=="string" || source.length>8192) throw new MediaToolError("media_source_not_approved");
  const entry=sources().find(row=>source===row.id || source===row.url.href);
  if (!entry) throw new MediaToolError("media_source_not_approved");
  const {url,...origin}=entry;
  let bytes:Buffer;
  try {
    bytes=await download(url);
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    const status=error.upstreamStatus;
    if (status===401 || status===403 || status===404 || status===410) throw new MediaToolError("media_source_unavailable");
    if (status && status>=300 && status<400) throw new MediaToolError("media_redirect_denied");
    throw new MediaToolError(error.check);
  }
  if (createHash("sha256").update(bytes).digest("hex")!==entry.sha256) throw new MediaToolError("media_source_hash_mismatch");
  const mime=detectImportMedia(bytes);
  if (!mime || await decodeImportMedia(bytes,mime)===null) throw new MediaToolError("media_invalid");
  return uploadMediaBytes(access,id,bytes,mime,{kind:"approved_url",sources:[origin],parents:[],transformation:"download"});
}
