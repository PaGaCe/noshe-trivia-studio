/** Presentation identity is independent from answer mechanics. */
export const PRESENTATION_WORD_SWAP = "noshe:word-swap";

const scenes = {
  "tu logo me suena": "logo",
  "tiene los ojos de la madre": "eyes",
  "adivina la pelicula": "curtain",
  "emojio enganao": "curtain",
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
  "cada oveja con su pareja": "matching",
  "pasito a pasito": "steps",
  "geoguessr": "map",
  "uno arriba uno abajo": "updown",
  "el precio justo": "price",
  "fake news": "news",
  "among us": "intruder",
  "adivina adivinanza": "riddle",
  "la vuelta al cole": "school",
  "a lo picasso": "drawing",
  "telefono roto dibujado": "telephone",
  "el ultimo en pie": "last-standing",
  "cine para sordos": "mime",
  "yo a ti te conozco": "silhouette",
  "top 10": "top-ten",
  "tabu": "taboo",
  "la subasta": "auction",
  "la patata caliente": "potato",
  "la conexion oculta": "connections",
  "el codigo secreto": "safe",
  "publicidad encubierta": "advert",
} as const;

export type PresentationScene = (typeof scenes)[keyof typeof scenes];

export function isPresentationScene(value: unknown): value is PresentationScene {
  return typeof value === "string" && Object.values(scenes).some((scene) => scene === value);
}

const mechanicScenes: Record<string, PresentationScene> = {
  last_standing: "last-standing", drawing_telephone: "telephone", taboo: "taboo", auction: "auction", hot_potato: "potato", connections: "connections",
  secret_code: "safe", hidden_ad: "advert", geo_pin: "map",
};

export function getPresentationScene(title: string, mechanicId?: string, selectedScene?: PresentationScene | null): PresentationScene | null {
  if (selectedScene !== undefined) return selectedScene;
  const mechanicScene = mechanicId && Object.hasOwn(mechanicScenes, mechanicId) ? mechanicScenes[mechanicId] : undefined;
  if (mechanicScene) return mechanicScene;
  const key = title.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ");
  return Object.prototype.hasOwnProperty.call(scenes, key) ? scenes[key as keyof typeof scenes] : null;
}
