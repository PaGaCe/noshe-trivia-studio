export const IMPORT_MEDIA_LIMIT = 50 * 1024 * 1024;

/** Solo formatos con firma reconocible; la firma no verifica códecs ni derechos. */
export function detectImportMedia(data: Uint8Array): string | null {
  const b = Buffer.from(data);
  if (b.length < 12) return null;
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WAVE") return "audio/wav";
  if (b.toString("ascii", 0, 3) === "ID3" || (b[0] === 255 && (b[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  if (b.toString("ascii", 4, 8) === "ftyp") return "video/mp4";
  return null;
}
