import {
  hasCompleteLaUnionPairs, LA_UNION_LETTERS, LA_UNION_NUMBERS,
  readLaUnionLabels, readLaUnionPairs,
  writeMultipleChoiceContent,
  type TestMechanicId,
} from "@/lib/domain";
import { readCodeClues, connectionGroups, CODE_CLUE_COUNT } from "@/lib/advanced-rounds";
import { readTopTen, roundContentError, TOP_TEN_SIZE } from "@/lib/rounds";
import { initialTests, readMechanicTitle } from "@/components/studio/data";
import type { Test } from "@/components/studio/types";
import { buildRound } from "./planner";
import { defaults, type Difficulty, type Mechanic } from "./model";

type CatalogGenerator = (seed: string, difficulty: Difficulty) => Test;

function templateById(id: number) {
  const template = initialTests.find(test => test.id === id);
  if (!template) throw new Error(`Falta la prueba ${id} en el catálogo de Studio.`);
  return template;
}

function baseTest(template: (typeof initialTests)[number], mechanicId?: TestMechanicId): Omit<Test, "content" | "solution"> {
  return {
    ...template,
    libraryId: template.id,
    mechanicTitle: readMechanicTitle(template.mechanicTitle, template.name, template.id),
    ...(mechanicId ? { mechanicId } : {}),
  };
}

function validate(mechanicId: TestMechanicId, content: string, solution: string, label: string) {
  if (roundContentError({ mechanicId, content, solution, mediaUrl: "", mediaType: "" }))
    throw new Error(`${label} generada no cumple la plantilla original.`);
}

function generateLaUnion(seed: string, difficulty: Difficulty): Test {
  const template = templateById(19);
  const round = buildRound(
    { mechanic: "matching", format: "text", difficulty, duration: 300, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  const content = JSON.stringify(round.public.matching);
  const test: Test = {
    ...baseTest(template, "matching"),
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
  const template = templateById(27);
  const round = buildRound(
    { mechanic: "number", format: "text", difficulty, duration: 150, participation: "individual" },
    defaults, "general", seed, new Set(),
  );
  const test: Test = { ...baseTest(template), content: round.public.question, solution: round.solution };
  validate("number", test.content, test.solution, "La vuelta al cole");
  return test;
}

function generateFromRound(libraryId: number, mechanic: Mechanic, mechanicId: TestMechanicId, duration: number, participation: "team" | "individual", toContent: (round: ReturnType<typeof buildRound>) => string) {
  return (seed: string, difficulty: Difficulty): Test => {
    const template = templateById(libraryId);
    const round = buildRound(
      { mechanic, format: "text", difficulty, duration, participation },
      defaults, "general", seed, new Set(),
    );
    const content = toContent(round);
    const test: Test = { ...baseTest(template, mechanicId), content, solution: round.solution };
    validate(mechanicId, content, test.solution, template.name);
    return test;
  };
}

const generateFakeNews = generateFromRound(24, "multiple_choice", "multiple_choice", 300, "team",
  round => writeMultipleChoiceContent({ question: round.public.question, answers: round.public.options! }));

const generateAmongUs = generateFromRound(25, "multiple_choice", "multiple_choice", 300, "team",
  round => writeMultipleChoiceContent({ question: round.public.question, answers: round.public.options! }));

const generateAdivinaAdivinanza = generateFromRound(26, "riddle", "riddle", 300, "team",
  round => round.public.question);

const generateCodigoSecreto: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(36);
  const round = buildRound(
    { mechanic: "secret_code", format: "text", difficulty, duration: 90, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  const content = JSON.stringify({ clues: round.public.clues!.map(text => ({ text })) });
  const test: Test = { ...baseTest(template, "secret_code"), content, solution: round.solution };
  const clues = readCodeClues(content);
  if (clues.length !== CODE_CLUE_COUNT || !/^\d{4}$/.test(test.solution))
    throw new Error("El código secreto generado no cumple la plantilla original.");
  validate("secret_code", content, test.solution, "El código secreto");
  return test;
};

const generateTop10: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(31);
  const round = buildRound(
    { mechanic: "top_ten", format: "text", difficulty, duration: 120, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  const test: Test = { ...baseTest(template, "top_ten"), content: round.public.question, solution: round.solution };
  const list = readTopTen(test.solution);
  if (list.length !== TOP_TEN_SIZE)
    throw new Error("El Top 10 generado no tiene diez respuestas.");
  validate("top_ten", test.content, test.solution, "Top 10");
  return test;
};

const generateConexionOculta: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(35);
  const round = buildRound(
    { mechanic: "connections", format: "text", difficulty, duration: 180, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  const content = round.public.connections!.join(",");
  const test: Test = { ...baseTest(template, "connections"), content, solution: round.solution };
  const groups = connectionGroups(test.solution);
  if (groups.length !== 4 || groups.some(g => g.words.length !== 4))
    throw new Error("La conexión oculta generada no tiene cuatro grupos de cuatro.");
  validate("connections", content, test.solution, "La conexión oculta");
  return test;
};

const generateYoATiTeConozco: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(30);
  const round = buildRound(
    { mechanic: "silhouette", format: "image", difficulty, duration: 300, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  if (!round.visual) throw new Error("Yo a ti te conozco generada sin pistas visuales.");
  const content = JSON.stringify(round.visual);
  const test: Test = { ...baseTest(template, "silhouette"), content, solution: round.solution };
  validate("silhouette", content, test.solution, "Yo a ti te conozco");
  return test;
};

const generateCulturetas = generateFromRound(17, "short_answer", "short_answer", 300, "team",
  round => round.public.question);

const generateDeSentidoComun = generateFromRound(12, "short_answer", "short_answer", 300, "team",
  round => round.public.question);

export const catalogGenerators = new Map<number, CatalogGenerator>([
  [19, generateLaUnion],
  [27, generateLaVueltaAlCole],
  [24, generateFakeNews],
  [25, generateAmongUs],
  [26, generateAdivinaAdivinanza],
  [36, generateCodigoSecreto],
  [31, generateTop10],
  [35, generateConexionOculta],
  [30, generateYoATiTeConozco],
  [17, generateCulturetas],
  [12, generateDeSentidoComun],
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
