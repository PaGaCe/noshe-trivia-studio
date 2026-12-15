import { get } from "node:https";
import { lookup } from "node:dns";
import { isIP } from "node:net";
import { ApiError } from "../contest-generator/firebase-server";
import { assertImportDraft, type ImportAccess } from "../import-access";
import { uploadAsset } from "../import-assets";
import { detectImportMedia, IMPORT_MEDIA_LIMIT } from "../import-media";

export class FileError extends ApiError {
  constructor(readonly check:string, readonly upstreamStatus?:number) {
    super(415,"file_unavailable");
  }
}

// Only public IPv4 on the actual TLS connection. No second resolution, proxies,
// redirects, ambient cookies or caller-controlled headers.
export function allowedAddress(ip:string) {
  const [a,b,c]=ip.split(".").map(Number);
  return isIP(ip)===4 && ![0,10,127].includes(a) && a<224 &&
    !(a===100 && b>=64 && b<=127) && !(a===169 && b===254) && !(a===172 && b>=16 && b<32) &&
    !(a===192 && (b===0 || b===168 || (b===88 && c===99))) &&
    !(a===198 && (b===18 || b===19 || (b===51 && c===100))) && !(a===203 && b===0 && c===113);
}

export function httpsMediaTarget(raw:string) {
  let url:URL;
  try { url=new URL(raw); } catch { throw new FileError("download_url_not_absolute"); }
  if (raw.length>8192 || url.protocol!=="https:" || url.port || url.username || url.password || url.hash ||
      isIP(url.hostname) || !/^[a-z0-9.-]+\.[a-z]+$/.test(url.hostname)) throw new FileError("download_url_policy");
  return url;
}

export function fileTarget(raw:string) {
  const allowed=(process.env.STUDIO_MCP_FILE_HOSTS??"").split(",").map(x=>x.trim()).filter(Boolean);
  const url=httpsMediaTarget(raw);
  if (!allowed.length) throw new FileError("download_allowlist_empty");
  if (!allowed.includes(url.hostname)) throw new FileError("download_host_not_allowed");
  return url;
}

export function download(url:URL):Promise<Buffer> {
  return new Promise((resolve,reject)=>{
    const req=get(url,{agent:false,family:4,signal:AbortSignal.timeout(20000),headers:{"Accept-Encoding":"identity"},
      lookup(host,_,done) {
        lookup(host,{family:4},(err,ip)=>{
          if (err) return done(new FileError("download_dns"),"",4);
          if (!allowedAddress(ip)) return done(new FileError("download_address_denied"),"",4);
          done(null,ip,4);
        });
      }
    },res=>{
      res.on("error",()=>reject(new FileError("download_interrupted")));
      if (res.statusCode!==200) {
        res.destroy(); return reject(new FileError("download_http_status",res.statusCode));
      }
      if (Number(res.headers["content-length"])>=IMPORT_MEDIA_LIMIT) {
        res.destroy(); return reject(new FileError("download_size_header"));
      }
      if (res.headers["content-encoding"] && res.headers["content-encoding"]!=="identity") {
        res.destroy(); return reject(new FileError("download_encoding"));
      }
      const chunks:Buffer[]=[];
      let size=0;
      res.on("data",(chunk:Buffer)=>{
        if ((size+=chunk.length)>=IMPORT_MEDIA_LIMIT) { res.destroy(); reject(new FileError("download_size_stream")); }
        else chunks.push(chunk);
      });
      res.on("end",()=>res.complete ? resolve(Buffer.concat(chunks)) : reject(new FileError("download_interrupted")));
    });
    req.on("error",error=>reject(error instanceof FileError ? error :
      new FileError("code" in error && error.code==="ABORT_ERR" ? "download_timeout" : "download_connection")));
  });
}

export async function receiveFile(access:ImportAccess,id:string,input:unknown) {
  let phase="reference";
  try {
    if (!input || typeof input!=="object" || Array.isArray(input)) throw new FileError("file_object_required");
    const file=input as Record<string,unknown>;
    if (typeof file.file_id!=="string" || !file.file_id.trim()) throw new FileError("file_id_required");
    if (typeof file.download_url!=="string" || !file.download_url.trim()) throw new FileError("download_url_required");
    if (!Object.keys(file).every(k=>["file_id","download_url","mime_type","file_name"].includes(k) && typeof file[k]==="string"))
      throw new FileError("file_fields_invalid");
    const url=fileTarget(file.download_url);

    phase="draft";
    const draft=await access.db.collection("importDrafts").doc(id).get();
    assertImportDraft(draft,access);
    if (draft.get("status")!=="draft") throw new ApiError(409,"draft_closed");

    phase="download";
    const bytes=await download(url);
    phase="format";
    const mime=detectImportMedia(bytes);
    if (!mime) throw new FileError("media_signature_unsupported");
    const hint=(file.mime_type as string|undefined)?.split(";")[0].trim().toLowerCase();
    const declared=["image/jfif","image/pjpeg","image/jpg"].includes(hint??"") ? "image/jpeg" : hint;
    if (declared && declared!==mime) throw new FileError("media_mime_mismatch");

    phase="storage";
    const result=await uploadAsset(new Request("https://studio.invalid/?id="+id,{method:"POST",
      headers:{"content-type":mime},body:new Uint8Array(bytes)}),access);
    console.info("[studio-file]",{phase,check:"asset_uploaded",status:result.status});
    return result;
  } catch(error) {
    // Log only internal check names and status codes, never request fields or exception text.
    console.warn("[studio-file]",{phase,check:error instanceof FileError ? error.check : phase+"_rejected",
      status:error instanceof ApiError ? error.status : 503,
      ...(error instanceof FileError && error.upstreamStatus!==undefined ? {upstreamStatus:error.upstreamStatus} : {})});
    throw error;
  }
}
