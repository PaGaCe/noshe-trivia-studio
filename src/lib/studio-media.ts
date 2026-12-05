import { deleteObject, getDownloadURL, getMetadata, listAll, ref, uploadBytesResumable } from "firebase/storage";
import { storage } from "@/lib/firebase";

export type MediaAsset = { name: string; url: string; contentType: string };
export type MediaKind = "image" | "audio" | "video";
export type UploadMedia = (file: File, kind: MediaKind | undefined, onProgress: (progress: number) => void) => Promise<MediaAsset>;

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  avif: "image/avif", svg: "image/svg+xml", bmp: "image/bmp", heic: "image/heic", tiff: "image/tiff",
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg",
  oga: "audio/ogg", opus: "audio/ogg", flac: "audio/flac", weba: "audio/webm",
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4v: "video/mp4", ogv: "video/ogg",
  mpeg: "video/mpeg", mpg: "video/mpeg", mkv: "video/x-matroska",
};

function mediaDirectory(userId: string) {
  return `users/${userId}/media`;
}

export async function listStudioMedia(userId: string): Promise<MediaAsset[]> {
  const entries = await listAll(ref(storage, mediaDirectory(userId)));
  const assets = await Promise.allSettled(entries.items.map(async (entry) => {
    const [url, metadata] = await Promise.all([getDownloadURL(entry), getMetadata(entry)]);
    return {
      name: metadata.customMetadata?.originalName || entry.name,
      url,
      contentType: metadata.contentType || "application/octet-stream",
    };
  }));
  return assets.flatMap((asset) => asset.status === "fulfilled" ? [asset.value] : []);
}

export async function uploadStudioMedia(userId: string, file: File, kind: MediaKind | undefined, onProgress: (progress: number) => void): Promise<MediaAsset> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  const contentType = /^(image|audio|video)\//.test(file.type) ? file.type : contentTypes[extension];
  if (!contentType || (kind && !contentType.startsWith(kind + "/"))) {
    throw new Error(kind === "image" ? "Selecciona un archivo de imagen." :
      kind === "audio" ? "Selecciona un archivo de audio." :
      kind === "video" ? "Selecciona un archivo de vídeo." : "Selecciona una imagen, un audio o un vídeo.");
  }
  if (file.size === 0) throw new Error("El archivo está vacío.");
  if (file.size >= 50 * 1024 * 1024) throw new Error("El archivo debe ocupar menos de 50 MB.");

  const name = file.name;
  const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const location = ref(storage, `${mediaDirectory(userId)}/${crypto.randomUUID()}-${safeName}`);
  const upload = uploadBytesResumable(location, file, { contentType, customMetadata: { originalName: name } });
  let uploaded = false;
  try {
    await new Promise<void>((resolve, reject) => {
      upload.on("state_changed", ({ bytesTransferred, totalBytes }) => {
        onProgress(Math.round(bytesTransferred / totalBytes * 100));
      }, reject, resolve);
    });
    uploaded = true;
    return { name, url: await getDownloadURL(location), contentType };
  } catch {
    if (uploaded) await deleteObject(location).catch(() => undefined);
    throw new Error("No se pudo subir el archivo. Comprueba la conexión e inténtalo de nuevo.");
  }
}
