import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import type { Storage } from "firebase-admin/storage";
import { ApiError } from "./contest-generator/firebase-server";
import { detectImportMedia, IMPORT_MEDIA_LIMIT } from "./import-media";
import type { VerifiedAsset } from "./import-converter";

export function importBucket(storage: Storage) {
  const name = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const emulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  if (!name || (process.env.FIRESTORE_EMULATOR_HOST && !emulator) ||
    (process.env.NODE_ENV === "production" && (emulator || process.env.STORAGE_EMULATOR_HOST)))
    throw new ApiError(503, "Configuración de almacenamiento no válida.");
  return storage.bucket(name);
}

export async function readPrivateBytes(storage: Storage, draftId: string, assetId: string, asset: VerifiedAsset) {
  const location = "importDraftAssets/" + draftId + "/" + assetId;
  if (asset.location !== location || !Number.isSafeInteger(asset.size) || asset.size <= 0 ||
      asset.size >= IMPORT_MEDIA_LIMIT || createHash("sha256").update(draftId).update("\0").update(asset.hash).digest("hex") !== assetId) return null;
  const file = importBucket(storage).file(location);
  try {
    const [info] = await file.getMetadata();
    if (Number(info.size) !== asset.size || info.contentType !== asset.contentType || info.contentEncoding ||
        info.metadata?.firebaseStorageDownloadTokens) return null;
    const [bytes] = await file.download({start:0, end:asset.size});
    if (bytes.length !== asset.size || detectImportMedia(bytes) !== asset.contentType ||
        createHash("sha256").update(bytes).digest("hex") !== asset.hash) return null;
    return bytes;
  } catch (error) {
    if ((error as {code?:number}).code === 404) return null;
    throw new ApiError(503,"Almacenamiento no disponible.");
  }
}

const formats: Record<string,string> = {
  "image/png":"png_pipe","image/jpeg":"jpeg_pipe","image/webp":"webp_pipe",
  "video/mp4":"mov","audio/mpeg":"mp3","audio/wav":"wav",
};

let _ffmpeg: boolean | null = null;
export function checkFfmpeg(): Promise<boolean> {
  if (_ffmpeg !== null) return Promise.resolve(_ffmpeg);
  return new Promise(resolve => {
    const child = spawn("ffmpeg", ["-version"],
      {windowsHide:true,timeout:5000,env:{NODE_ENV:process.env.NODE_ENV,PATH:process.env.PATH,SystemRoot:process.env.SystemRoot}});
    child.on("error", () => { _ffmpeg = false; resolve(false); });
    child.stdout.resume();
    child.stderr.resume();
    child.on("close", code => { _ffmpeg = code === 0; resolve(_ffmpeg!); });
  });
}

// Only the selected demuxer and stdin are allowed. Never pass user paths, URLs or options.
export async function decodeImportMedia(bytes: Buffer, mime: string): Promise<number | null> {
  const audio = mime.startsWith("audio/");
  const image = mime.startsWith("image/");
  if (!formats[mime]) return null;
  return new Promise((resolve,reject) => {
    const child = spawn("ffmpeg", [
      "-nostdin","-v","error","-xerror","-max_alloc","134217728","-protocol_whitelist","pipe",
      "-threads","1","-f",formats[mime],"-i","pipe:0","-map",audio ? "0:a:0" : "0:v:0",
      ...(mime === "video/mp4" ? ["-map","0:a:0?"] : []),
      "-threads","1","-progress","pipe:1","-f","null","-",
    ], {windowsHide:true,timeout:30000,env:{NODE_ENV:process.env.NODE_ENV,PATH:process.env.PATH,SystemRoot:process.env.SystemRoot}});
    let progress = "", failed = false;
    child.on("error", (err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") resolve(null);
      else reject(new ApiError(503,"El decodificador multimedia no está disponible."));
    });
    child.stderr.on("data", () => { failed = true; });
    child.stdin.on("error", () => { failed = true; });
    child.stdout.on("data", chunk => { progress = (progress + chunk).slice(-4096); });
    child.on("close", code => {
      const micros = Number([...progress.matchAll(/out_time_us=(\d+)/g)].at(-1)?.[1]);
      const frames = Number([...progress.matchAll(/frame=(\d+)/g)].at(-1)?.[1]);
      if (code !== 0 || failed || !progress.includes("progress=end") || (!audio && !(frames > 0)) ||
        (!image && !(micros > 0))) return resolve(null);
      resolve(image ? 0 : Math.round(micros / 1000));
    });
    child.stdin.end(bytes);
  });
}

// Serve a new stream without source metadata, cover art, subtitles or secondary tracks.
// Re-encode rather than copying MP4 bitstreams which can also contain user data.
export async function presentationCopy(storage:Storage,draftId:string,bytes:Buffer,mime:string,save:boolean) {
  const audio = mime.startsWith("audio/");
  const image = mime.startsWith("image/");
  const contentType = image ? "image/png" : audio ? "audio/wav" : "video/mp4";
  const output = image ? ["-frames:v","1","-c:v","png","-f","image2pipe"]
    : audio ? ["-c:a","pcm_s16le","-f","wav"]
    : ["-c:v","libx264","-pix_fmt","yuv420p","-c:a","aac","-movflags","frag_keyframe+empty_moov","-f","mp4"];
  const clean = await new Promise<Buffer|null>((resolve,reject) => {
    const child = spawn("ffmpeg",[
      "-nostdin","-v","error","-xerror","-max_alloc","134217728","-protocol_whitelist","pipe",
      "-threads","1","-f",formats[mime],"-i","pipe:0","-map",audio ? "0:a:0" : "0:v:0",
      ...(mime === "video/mp4" ? ["-map","0:a:0?"] : []),
      "-map_metadata","-1","-map_metadata:s","-1","-map_chapters","-1","-threads","1",...output,"pipe:1",
    ],{windowsHide:true,timeout:30000,env:{NODE_ENV:process.env.NODE_ENV,PATH:process.env.PATH,SystemRoot:process.env.SystemRoot}});
    const chunks:Buffer[] = [];
    let size = 0,failed = false;
    child.on("error",(err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") resolve(null);
      else reject(new ApiError(503,"No se pudo preparar el archivo."));
    });
    child.stderr.on("data",() => { failed = true; });
    child.stdin.on("error",() => { failed = true; });
    child.stdout.on("data",(chunk:Buffer) => {
      size += chunk.length;
      if (size >= IMPORT_MEDIA_LIMIT) { failed = true; child.kill(); }
      else chunks.push(chunk);
    });
    child.on("close",code => resolve(code === 0 && !failed ? Buffer.concat(chunks) : null));
    child.stdin.end(bytes);
  });
  if (!clean || detectImportMedia(clean) !== contentType) return null;
  const hash = createHash("sha256").update(clean).digest("hex");
  const assetId = createHash("sha256").update(draftId).update("\0").update(hash).digest("hex");
  const location = "importDraftAssets/"+draftId+"/"+assetId;
  const asset = {contentType,size:clean.length,hash,location,assetId};
  if (save) {
    await importBucket(storage).file(location).save(clean,{resumable:false,metadata:{contentType,cacheControl:"private, no-store"}});
    if (!await readPrivateBytes(storage,draftId,assetId,asset)) return null;
  }
  return asset;
}
