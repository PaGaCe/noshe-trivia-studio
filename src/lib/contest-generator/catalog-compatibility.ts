import { TEST_MECHANICS, type TestMechanicId } from "@/lib/domain";
import { initialTests, readMechanicTitle } from "@/components/studio/data";
import { readTestMechanicId } from "@/lib/domain";
import { mechanics, type Mechanic } from "./model";

const verifiedGenerators: Partial<Record<TestMechanicId, true>> = {
  multiple_choice: true,
  number: true,
  secret_code: true,
  matching: true,
  ordering: true,
  riddle: true,
  top_ten: true,
  connections: true,
  silhouette: true,
  short_answer: true,
};
const originalIds = new Set<string>(TEST_MECHANICS.map(item => item.id));
// El modo autónomo tiene sus propios recursos con licencia y componentes de juego.
// Estas variantes requieren activación explícita y no generan pruebas en Studio.
const verifiedAutonomousMedia: ReadonlySet<string> = new Set<Mechanic>(["image_guess", "audio_guess", "what_next"]);

export const originalCatalog = initialTests.map(test => {
  const mechanicTitle = readMechanicTitle(test.mechanicTitle, test.name, test.libraryId);
  return {
    libraryId: test.id,
    name: test.name,
    mechanicTitle,
    mechanicId: readTestMechanicId(test.mechanicId, mechanicTitle),
    points: test.points,
    duration: test.duration,
    participationMode: test.participationMode,
    type: test.type,
  };
});

export function isVerifiedGenerator(id: string): id is Mechanic & TestMechanicId {
  return originalIds.has(id) && originalCatalog.some(test => test.mechanicId === id)
    && id in mechanics && verifiedGenerators[id as TestMechanicId] === true;
}

export function supportsRequestedContest(ids: readonly string[]) {
  return ids.length > 0 && ids.every(id => isVerifiedGenerator(id) || verifiedAutonomousMedia.has(id));
}
