import { createHash } from "node:crypto";
import {
  hasCompleteLaUnionPairs, LA_UNION_LETTERS, LA_UNION_NUMBERS,
  readLaUnionLabels, readLaUnionPairs, writeLaUnionPairs,
  writeMultipleChoiceContent, writePriceProducts, writeMilOjosQuestions,
  writeMilOjosSolutions, writeWhatNextOptions, writeAlPieDeLaLetraKaraoke,
  type TestMechanicId, type OrderingVideo, type CinemaClip,
} from "@/lib/domain";
import { readCodeClues, connectionGroups, CODE_CLUE_COUNT, writeMapPoint } from "@/lib/advanced-rounds";
import { readPrompts, readTabooCard, readTopTen, roundContentError, TOP_TEN_SIZE } from "@/lib/rounds";
import { initialTests, readMechanicTitle } from "@/components/studio/data";
import type { Test } from "@/components/studio/types";
import { buildRound } from "./planner";
import { categoryFamilies } from "./connections";
import { defaults, type Difficulty } from "./model";
import { logoBank } from "./logo-bank";
import { peopleBank } from "./people-bank";
import {
  wordChains, anagrams, progressiveClues, movieTitles, scrambleWord, rareWords,
  movieEmojis, movieTitlePairs, fakeNewsSets, cultureQuestions, logicPuzzles,
  rebuses, matchingPairSets, productBank, songBank, movieClipBank,
  sevilleLocations, spanishAdBank, viralVideoBank, songLyricsBank,
} from "./vocabulary";

type CatalogGenerator = (seed: string, difficulty: Difficulty) => Test;

function seededRandom(seed: string) {
  let index = 0;
  return (limit: number) => createHash("sha256").update(seed).update(String(index++)).digest().readUInt32BE() % limit;
}

function shuffle<T>(values: T[], next: (limit: number) => number) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const allCategoryEntries = Object.values(categoryFamilies).flatMap(family =>
  Object.entries(family).map(([label, words]) => ({ label, words })),
);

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
  const next = seededRandom(seed);
  const candidates = matchingPairSets.filter(s => s.difficulty === difficulty);
  const pool = candidates.length ? candidates : matchingPairSets;
  const set = pool[next(pool.length)];

  const indices = shuffle(["1", "2", "3", "4", "5"], next);
  const numbers = Object.fromEntries(indices.map((orig, i) => [String(i + 1), set.numbers[orig as keyof typeof set.numbers]]));
  const remapped = Object.fromEntries(
    LA_UNION_LETTERS.map(letter => [letter, LA_UNION_NUMBERS[indices.indexOf(set.pairs[letter])]]),
  ) as Record<"A" | "B" | "C" | "D" | "E", "1" | "2" | "3" | "4" | "5">;

  const content = JSON.stringify({ letters: set.letters, numbers });
  const solution = writeLaUnionPairs(remapped);
  const test: Test = {
    ...baseTest(template, "matching"),
    participationMode: "team",
    content,
    solution,
  };
  const labels = readLaUnionLabels(test.content);
  const pairs = readLaUnionPairs(test.solution);
  if (roundContentError({ mechanicId: "matching", content, solution, mediaUrl: "", mediaType: "" })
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

const generateFakeNews: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(24);
  const next = seededRandom(seed);
  const candidates = fakeNewsSets.filter(s => s.difficulty === difficulty);
  const pool = candidates.length ? candidates : fakeNewsSets;
  const set = pool[next(pool.length)];
  const options = { A: set.headlines[0], B: set.headlines[1], C: set.headlines[2], D: set.headlines[3] };
  const solution = (["A", "B", "C", "D"] as const)[set.fake];
  const content = writeMultipleChoiceContent({ question: "¿Cuál de estas noticias es inventada?", answers: options });
  const test: Test = { ...baseTest(template, "multiple_choice"), content, solution };
  validate("multiple_choice", content, solution, "Fake news");
  return test;
};

const generateAdivinaAdivinanza: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(26);
  const next = seededRandom(seed);
  const candidates = rebuses.filter(r => r.difficulty === difficulty);
  const pool = candidates.length ? candidates : rebuses;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template, "riddle"), content: entry.display, solution: entry.answer };
};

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

const generateCulturetas: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(17);
  const next = seededRandom(seed);
  const candidates = cultureQuestions.filter(q => q.difficulty === difficulty);
  const pool = candidates.length ? candidates : cultureQuestions;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: entry.question, solution: entry.answer };
};

const generateDeSentidoComun: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(12);
  const next = seededRandom(seed);
  const candidates = logicPuzzles.filter(q => q.difficulty === difficulty);
  const pool = candidates.length ? candidates : logicPuzzles;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: entry.question, solution: entry.answer };
};

const generateTabu: CatalogGenerator = (seed) => {
  const template = templateById(32);
  const next = seededRandom(seed);
  const categories = shuffle(allCategoryEntries, next);
  const cards = categories.slice(0, 8).map(({ words }) => {
    const shuffled = shuffle([...words], next);
    const word = shuffled[0];
    const forbidden = shuffled.slice(1, 4);
    return `${word}|${forbidden.join("|")}`;
  });
  const content = cards.join("\n");
  const prompts = readPrompts(content);
  if (!prompts.length || !prompts.every(line => { const c = readTabooCard(line); return c.word && c.forbidden.length >= 1; }))
    throw new Error("Tabú generado no cumple la plantilla original.");
  validate("taboo", content, "", "Tabú");
  return { ...baseTest(template, "taboo"), participationMode: "oral" as const, content, solution: "" };
};

const generateLaSubasta: CatalogGenerator = (seed) => {
  const template = templateById(33);
  const next = seededRandom(seed);
  const category = allCategoryEntries[next(allCategoryEntries.length)];
  const content = category.label;
  validate("auction", content, "", "La subasta");
  return { ...baseTest(template, "auction"), content, solution: "" };
};

const generateLaPatataCaliente: CatalogGenerator = (seed) => {
  const template = templateById(34);
  const next = seededRandom(seed);
  const category = allCategoryEntries[next(allCategoryEntries.length)];
  const content = category.label;
  validate("hot_potato", content, "", "La patata caliente");
  return { ...baseTest(template, "hot_potato"), content, solution: "" };
};

const generateUnoArribaUnoAbajo: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(22);
  const round = buildRound(
    { mechanic: "number", format: "text", difficulty, duration: 300, participation: "team" },
    defaults, "general", seed, new Set(),
  );
  return { ...baseTest(template), content: round.public.question, solution: round.solution };
};

const generateAltoElLapiz: CatalogGenerator = (seed) => {
  const template = templateById(7);
  const next = seededRandom(seed);
  const letters = ["A", "B", "C", "D", "E", "F", "G", "L", "M", "N", "P", "R", "S", "T", "V"];
  const letter = letters[next(letters.length)];
  const category = allCategoryEntries[next(allCategoryEntries.length)];
  const content = `${letter}\n${category.label}`;
  return { ...baseTest(template), content, solution: "" };
};

const generateLaLista: CatalogGenerator = (seed) => {
  const template = templateById(15);
  const next = seededRandom(seed);
  const category = allCategoryEntries[next(allCategoryEntries.length)];
  return { ...baseTest(template), content: category.label, solution: "" };
};

const generateReaccionEnCadena: CatalogGenerator = (seed) => {
  const template = templateById(4);
  const next = seededRandom(seed);
  const chain = wordChains[next(wordChains.length)];
  const content = `${chain.first}\n${chain.last}`;
  return { ...baseTest(template), content, solution: chain.link };
};

const generateLaPalabreja: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(9);
  const next = seededRandom(seed);
  const candidates = anagrams.filter(a => a.difficulty === difficulty);
  const pool = candidates.length ? candidates : anagrams;
  const entry = pool[next(pool.length)];
  const content = scrambleWord(entry.word, next);
  return { ...baseTest(template), content, solution: entry.word };
};

const generateCineParaSordos: CatalogGenerator = (seed) => {
  const template = templateById(29);
  const next = seededRandom(seed);
  const titles = shuffle([...movieTitles], next);
  const content = titles.slice(0, 8).join("\n");
  validate("mime", content, "", "Cine para sordos");
  return { ...baseTest(template, "mime"), participationMode: "oral" as const, content, solution: "" };
};

const generatePasitoAPasito: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(20);
  const next = seededRandom(seed);
  const candidates = progressiveClues.filter(c => c.difficulty === difficulty);
  const pool = candidates.length ? candidates : progressiveClues;
  const entry = pool[next(pool.length)];
  const content = JSON.stringify({ clues: entry.clues.map(text => ({ kind: "text", text })) });
  return { ...baseTest(template), content, solution: entry.answer };
};

const generateAloPicasso: CatalogGenerator = (seed) => {
  const template = templateById(28);
  const next = seededRandom(seed);
  const words = shuffle(allCategoryEntries.flatMap(c => c.words), next);
  const prompts = words.slice(0, 8);
  const content = prompts.join("\n");
  validate("drawing", content, "", "A lo Picasso");
  return { ...baseTest(template, "drawing"), participationMode: "oral" as const, content, solution: "" };
};

const generateEstaSeLastRAE: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(11);
  const next = seededRandom(seed);
  const candidates = rareWords.filter(w => w.difficulty === difficulty);
  const pool = candidates.length ? candidates : rareWords;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: entry.word, solution: entry.definition };
};

const generateAdivinaLaPelicula: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(3);
  const next = seededRandom(seed);
  const candidates = movieEmojis.filter(m => m.difficulty === difficulty);
  const pool = candidates.length ? candidates : movieEmojis;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: entry.emojis, solution: entry.title };
};

const generateLaPeruanada: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(13);
  const next = seededRandom(seed);
  const candidates = movieTitlePairs.filter(m => m.difficulty === difficulty);
  const pool = candidates.length ? candidates : movieTitlePairs;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: entry.latinoamericano, solution: entry.espanol };
};

const generateTuLogoMeSuena: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(1);
  const next = seededRandom(seed);
  const candidates = logoBank.filter(logo => logo.difficulty === difficulty);
  const pool = candidates.length ? candidates : logoBank;
  const entry = pool[next(pool.length)];
  return {
    ...baseTest(template),
    content: "¿De qué marca es este logo?",
    solution: entry.brand,
    logoMysteryImageUrl: `/banco-logos/${entry.mystery}.webp`,
    logoMysteryImageName: "Logo sin texto",
    logoSolutionImageUrl: `/banco-logos/${entry.solution}.webp`,
    logoSolutionImageName: `Logo de ${entry.brand}`,
  };
};

const generateTieneLosOjos: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(2);
  const next = seededRandom(seed);
  const people = peopleBank.filter(person => person.difficulty === difficulty);
  const person = people[next(people.length)];
  return {
    ...baseTest(template),
    content: "¿Quién aparece en esta foto de su juventud?",
    solution: person.name,
    logoMysteryImageUrl: `/banco-personas/${person.young}.webp`,
    logoMysteryImageName: "Fotografía de juventud",
    logoSolutionImageUrl: `/banco-personas/${person.later}.webp`,
    logoSolutionImageName: `Fotografía de ${person.name}`,
  };
};

const generateElOrdenDeLosFactores: CatalogGenerator = (seed) => {
  const template = templateById(5);
  const next = seededRandom(seed);
  const songsByYear = new Map(shuffle(songBank, next).map(song => [song.year, song]));
  const songs = [...songsByYear.values()].slice(0, 5);
  const sorted = [...songs].sort((a, b) => a.year - b.year);
  const letters = ["A", "B", "C", "D", "E"] as const;
  const orderingItems: OrderingVideo[] = songs.map((song, i) => ({
    letter: letters[i],
    mediaUrl: "",
    mediaName: "",
    mediaType: "",
    year: String(song.year),
    label: `${song.title} - ${song.artist}`,
  }));
  const solution = sorted.map(s => letters[songs.indexOf(s)]).join("");
  return { ...baseTest(template), content: "", solution, orderingItems };
};

const generateComoDecIA: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(6);
  const next = seededRandom(seed);
  const candidates = songBank.filter(s => s.difficulty === difficulty);
  const pool = candidates.length ? candidates : songBank;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: `${entry.artist} (${entry.year})`, solution: entry.title, mediaUrl: "" };
};

const generateQuePasara: CatalogGenerator = () => {
  const template = templateById(8);
  return { ...baseTest(template), content: writeWhatNextOptions({ A: "", B: "", C: "", D: "" }), solution: "", mediaUrl: "", whatNextPreviewUrl: "" };
};

const generateCinefilos: CatalogGenerator = (seed) => {
  const template = templateById(10);
  const next = seededRandom(seed);
  const movies = shuffle([...movieClipBank], next).slice(0, 7);
  const letters = ["A", "B", "C", "D", "E", "F", "G"] as const;
  const cinemaItems: CinemaClip[] = movies.map((movie, i) => ({
    letter: letters[i],
    mediaUrl: "",
    mediaName: "",
    mediaType: "",
    movieTitle: `${movie.title} (${movie.year})`,
  }));
  return { ...baseTest(template), content: "", solution: "", cinemaItems };
};

const generateMilOjosQuiero: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(14);
  const next = seededRandom(seed);
  const candidates = viralVideoBank.filter(v => v.difficulty === difficulty);
  const pool = candidates.length ? candidates : viralVideoBank;
  const entry = pool[next(pool.length)];
  return {
    ...baseTest(template),
    content: writeMilOjosQuestions({ first: entry.questions[0], second: entry.questions[1] }),
    solution: writeMilOjosSolutions({ first: entry.answers[0], second: entry.answers[1] }),
    mediaUrl: "",
  };
};

const generateBatidoraMusical: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(16);
  const next = seededRandom(seed);
  const candidates = songBank.filter(s => s.difficulty === difficulty);
  const pool = candidates.length ? candidates : songBank;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template), content: `${entry.artist} (${entry.year})`, solution: entry.title, mediaUrl: "" };
};

const generateAlPieDeLaLetra: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(18);
  const next = seededRandom(seed);
  const candidates = songLyricsBank.filter(s => s.difficulty === difficulty);
  const pool = candidates.length ? candidates : songLyricsBank;
  const entry = pool[next(pool.length)];
  return {
    ...baseTest(template),
    content: writeAlPieDeLaLetraKaraoke({ url: "", name: "", type: "" }),
    solution: entry.continuation,
    mediaUrl: "",
  };
};

const generateGeoGuessr: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(21);
  const next = seededRandom(seed);
  const candidates = sevilleLocations.filter(l => l.difficulty === difficulty);
  const pool = candidates.length ? candidates : sevilleLocations;
  const entry = pool[next(pool.length)];
  return {
    ...baseTest(template, "geo_pin"),
    content: entry.hint,
    solution: writeMapPoint({ lat: entry.lat, lng: entry.lng }),
    mediaUrl: "",
  };
};

const generateElPrecioJusto: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(23);
  const next = seededRandom(seed);
  const candidates = productBank.filter(p => p.difficulty === difficulty);
  const pool = candidates.length ? candidates : productBank;
  const products = shuffle([...pool], next).slice(0, 4);
  const content = writePriceProducts(products.map(p => ({ mediaUrl: "", mediaName: p.name, price: String(p.price) })));
  return { ...baseTest(template), content, solution: "" };
};

const generatePublicidadEncubierta: CatalogGenerator = (seed, difficulty) => {
  const template = templateById(37);
  const next = seededRandom(seed);
  const candidates = spanishAdBank.filter(a => a.difficulty === difficulty);
  const pool = candidates.length ? candidates : spanishAdBank;
  const entry = pool[next(pool.length)];
  return { ...baseTest(template, "hidden_ad"), content: entry.slogan, solution: `${entry.brand}\n${entry.product}`, mediaUrl: "" };
};

export const catalogGenerators = new Map<number, CatalogGenerator>([
  [19, generateLaUnion],
  [27, generateLaVueltaAlCole],
  [24, generateFakeNews],
  [26, generateAdivinaAdivinanza],
  [36, generateCodigoSecreto],
  [31, generateTop10],
  [35, generateConexionOculta],
  [30, generateYoATiTeConozco],
  [17, generateCulturetas],
  [12, generateDeSentidoComun],
  [32, generateTabu],
  [33, generateLaSubasta],
  [34, generateLaPatataCaliente],
  [22, generateUnoArribaUnoAbajo],
  [7, generateAltoElLapiz],
  [15, generateLaLista],
  [28, generateAloPicasso],
  [4, generateReaccionEnCadena],
  [9, generateLaPalabreja],
  [29, generateCineParaSordos],
  [20, generatePasitoAPasito],
  [11, generateEstaSeLastRAE],
  [3, generateAdivinaLaPelicula],
  [13, generateLaPeruanada],
  [1, generateTuLogoMeSuena],
  [2, generateTieneLosOjos],
  [5, generateElOrdenDeLosFactores],
  [6, generateComoDecIA],
  [8, generateQuePasara],
  [10, generateCinefilos],
  [14, generateMilOjosQuiero],
  [16, generateBatidoraMusical],
  [18, generateAlPieDeLaLetra],
  [21, generateGeoGuessr],
  [23, generateElPrecioJusto],
  [37, generatePublicidadEncubierta],
]);

// Estas plantillas necesitan recursos autorizados o contenido que debe aportar el editor.
export const catalogDraftIds: ReadonlySet<number> = new Set([5, 6, 8, 10, 14, 16, 18, 21, 23, 37]);

export function generateCatalogTest(libraryId: number, seed: string, difficulty: Difficulty): Test {
  const template = initialTests.find(test => test.id === libraryId);
  const generator = catalogGenerators.get(libraryId);
  if (!template || !generator) throw new Error("Esta prueba del catálogo aún no tiene un generador compatible.");
  const generated = generator(seed, difficulty);
  if (generated.libraryId !== template.id || generated.name !== template.name)
    throw new Error("La prueba generada no corresponde a la plantilla original.");
  return generated;
}
