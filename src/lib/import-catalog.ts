import { initialTests } from "@/components/studio/data";
import { readTestMechanicId } from "@/lib/domain";
import { reply } from "@/lib/contest-generator/firebase-server";
import { mediaFields } from "./import-schema";

const fieldsByTest=new Map(Object.entries(mediaFields).flatMap(([ids,fields])=>ids.split(",").map(id=>[Number(id),fields] as const)));

export function importCatalog() {
  return reply({
    version: 1,
    tests: initialTests.map(({ id, name, mechanicId, type, duration, points, participationMode }) => ({
      libraryId: id,
      name,
      mechanicId: readTestMechanicId(mechanicId, name),
      type, duration, points, participationMode: participationMode ?? "inherit",
      assetFields:fieldsByTest.get(id)??[],
    })),
    pilot: { id: "mobile-answer-pilot", separateFromCatalog: true },
  });
}
