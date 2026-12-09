import { TEST_MECHANICS, type TestMechanicId } from "@/lib/domain";
import { mechanics, type Mechanic } from "./model";

// Each automatic generator must eventually return a complete Studio TestDocument
// and pass through the existing editor and presentation components.
const verifiedGenerators: Partial<Record<TestMechanicId, true>> = {};
const originalIds = new Set<string>(TEST_MECHANICS.map(item => item.id));

export function isVerifiedGenerator(id: string): id is Mechanic & TestMechanicId {
  return originalIds.has(id) && id in mechanics && verifiedGenerators[id as TestMechanicId] === true;
}

export function supportsRequestedContest(ids: readonly string[]) {
  return ids.length > 0 && ids.every(isVerifiedGenerator);
}
