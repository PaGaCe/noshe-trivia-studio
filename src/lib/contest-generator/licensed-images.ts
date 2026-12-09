import photos from "./media/commons-cc0.json";
import type { Round } from "./model";

export function licensedPhotoId(id: string) {
  return "commons-photo-" + id;
}

export const licensedPhotos = photos;

export function buildLicensedPhoto(photo: typeof photos[number]): Pick<Round, "public" | "solution" | "explanation" | "aliases" | "factId" | "source" | "photo"> {
  return {
    public: { question: "¿Qué animal aparece en la fotografía?" },
    solution: photo.answer,
    aliases: photo.aliases,
    explanation: "La ficha de Wikimedia Commons identifica el animal de la fotografía.",
    factId: licensedPhotoId(photo.id),
    source: {
      name: "Wikimedia Commons · Ficha de la fotografía",
      url: photo.sourceUrl,
      author: photo.author,
      license: { name: "CC0 1.0", url: photo.licenseUrl },
    },
    photo: { url: "data:image/jpeg;base64," + photo.jpeg, width: photo.width, height: photo.height },
  };
}
