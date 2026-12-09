import {
  hasCompleteLaUnionPairs, LA_UNION_LETTERS, LA_UNION_NUMBERS,
  readLaUnionLabels, readLaUnionPairs,
} from "@/lib/domain";
import { roundContentError } from "@/lib/rounds";
import { initialTests, readMechanicTitle } from "@/components/studio/data";
import type { Test } from "@/components/studio/types";
import { buildRound } from "./planner";
import { defaults, type Difficulty } from "./model";

type CatalogGenerator = (seed: string, difficulty: Difficulty) => Test;

function generateLaUnion(seed: string, difficulty: Difficulty): Test {
  const template = initialTests.find(test => test.id === 19);
  if (!template) throw new Error("Falta La unión en el catálogo de Studio.");
  const round = buildRound(
    { mechanic: "matching", format: "text", difficulty, duration: 300, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  const content = JSON.stringify(round.public.matching);
  const test: Test = {
    ...template,
    libraryId: template.id,
    mechanicTitle: readMechanicTitle(template.mechanicTitle, template.name, template.id),
    mechanicId: "matching",
    participationMode: "team",
    content,
    solution: round.solution,
  };
  const labels = readLaUnionLabels(test.content);
  const pairs = readLaUnionPairs(test.solution);
  if (roundContentError({ mechanicId: "matching", content, solution: test.solution, mediaUrl: "", mediaType: "" })
    || !hasCompleteLaUnionPairs(pairs)
    || LA_UNION_LETTERS.some(letter => !labels.letters[letter].trim())
    || LA_UNION_NUMBERS.some(number => !labels.numbers[number].trim()))
    throw new Error("La unión generada no cumple la plantilla original.");
  return test;
}

function generateLaVueltaAlCole(seed: string, difficulty: Difficulty): Test {
  const template = initialTests.find(test => test.id === 27);
  if (!template) throw new Error("Falta La vuelta al cole en el catálogo de Studio.");
  const round = buildRound(
    { mechanic: "number", format: "text", difficulty, duration: 150, participation: "individual" },
    defaults, "general", seed, new Set(),
  );
  const test: Test = {
    ...template,
    libraryId: template.id,
    mechanicTitle: readMechanicTitle(template.mechanicTitle, template.name, template.id),
    content: round.public.question,
    solution: round.solution,
  };
  if (roundContentError({ mechanicId: "number", content: test.content, solution: test.solution, mediaUrl: "", mediaType: "" }))
    throw new Error("La vuelta al cole generada no cumple la plantilla original.");
  return test;
}

export const catalogGenerators = new Map<number, CatalogGenerator>([
  [19, generateLaUnion],
  [27, generateLaVueltaAlCole],
]);

export function generateCatalogTest(libraryId: number, seed: string, difficulty: Difficulty): Test {
  const template = initialTests.find(test => test.id === libraryId);
  const generator = catalogGenerators.get(libraryId);
  if (!template || !generator) throw new Error("Esta prueba del catálogo aún no tiene un generador compatible.");
  const generated = generator(seed, difficulty);
  if (generated.libraryId !== template.id || generated.name !== template.name)
    throw new Error("La prueba generada no corresponde a la plantilla original.");
  return generated;
}
