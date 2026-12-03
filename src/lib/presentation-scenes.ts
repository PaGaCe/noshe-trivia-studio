/** Presentation identity is independent from answer mechanics. */
export const PRESENTATION_WORD_SWAP = "noshe:word-swap";

const scenes = {
  "tu logo me suena": "logo",
  "tiene los ojos de la madre": "eyes",
  "adivina la pelicula": "curtain",
  "reaccion en cadena": "chain",
  "el orden de los factores": "ordering",
  "¿como decia?": "audio",
  "alto el lapiz": "pencil",
  "¿que pasara?": "suspense",
  "la palabreja": "anagram",
  "cinefilos": "film",
  "esta se las trae": "dictionary",
  "de sentido comun": "puzzle",
  "la peruanada": "translation",
  "mil ojos quiero": "spotlight",
  "la lista": "list",
  "batidora musical": "remix",
  "culturetas": "book",
  "al pie de la letra": "karaoke",
  "la union": "matching",
  "pasito a pasito": "steps",
  "geoguessr": "map",
  "uno arriba uno abajo": "updown",
  "el precio justo": "price",
} as const;

export type PresentationScene = (typeof scenes)[keyof typeof scenes];

export function getPresentationScene(title: string): PresentationScene | null {
  const key = title.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ");
  return Object.prototype.hasOwnProperty.call(scenes, key) ? scenes[key as keyof typeof scenes] : null;
}
