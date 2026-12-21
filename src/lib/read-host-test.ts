import { readMechanicTitle, readTestName } from "@/components/studio/data";
import { readTestPoints, readTestPresentation, readTestMechanicId, readCinemaItems, readOrderingItems } from "./domain";
import { TOP_TEN_FULL_POINTS } from "./rounds";
import type { HostTest } from "./host-projection";
import type { DocumentData } from "firebase/firestore";

export function readHostTest(id:string, data:DocumentData, fallbackOrder:number):HostTest {
  const name = readTestName(data.name || "Prueba sin nombre");
  const mechanicTitle = readMechanicTitle(data.mechanicTitle, name, data.libraryId);
  const mechanicId = readTestMechanicId(data.mechanicId, mechanicTitle);
  return {
    id,
    name,
    mechanicTitle,
    type: data.type || "",
    mechanicId,
    presentation: readTestPresentation(data.presentation, mechanicTitle, mechanicId),
    order: typeof data.order === "number" && Number.isFinite(data.order) ? data.order : fallbackOrder,
    mediaUrl: data.mediaUrl || "",
    mediaName: data.mediaName || "",
    mediaType: data.mediaType || "",
    description: data.description || "",
    duration:
      data.duration == null
        ? ""
        : String(data.duration),
    points: mechanicId === "top_ten" ? (data.topTenScoringVersion === 2 ? 3 : TOP_TEN_FULL_POINTS) : readTestPoints(data.points, mechanicId === "drawing_telephone" ? 0 : 1),
    numericScoringVersion: data.numericScoringVersion === 2 ? 2 : undefined,
    potatoRulesVersion: data.potatoRulesVersion === 2 ? 2 : undefined,
    content: data.content || "",
    solution: data.solution || "",
    logoMysteryImageUrl: data.logoMysteryImageUrl || "",
    logoMysteryImageName: data.logoMysteryImageName || "",
    logoSolutionImageUrl: data.logoSolutionImageUrl || "",
    logoSolutionImageName: data.logoSolutionImageName || "",
    participationMode: data.participationMode || "",
    orderingItems: readOrderingItems(data.orderingItems),
    cinemaItems: readCinemaItems(data.cinemaItems),
    whatNextPreviewUrl: data.whatNextPreviewUrl || "",
    whatNextPreviewName: data.whatNextPreviewName || "",
    whatNextPreviewType: data.whatNextPreviewType || "",
  };
}
