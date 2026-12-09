import { createHash } from "node:crypto";
import {
  areDistinctWhatNextOptions, defaultLaUnionLabels, emptyLaUnionPairs, hasCompleteLaUnionPairs, LA_UNION_LETTERS, LA_UNION_NUMBERS,
  MULTIPLE_CHOICE_OPTIONS, orderingLetters, readLaUnionPairs, readLetterSequence, writeLaUnionPairs,
  writeMultipleChoiceContent, type MultipleChoiceAnswers,
} from "@/lib/domain";
import { CODE_CLUE_COUNT, connectionGroups, connectionHits } from "@/lib/advanced-rounds";
import { normalizeRoundAnswer, parseRoundDuration, readExactNumber, readTopTen, roundContentError, TOP_TEN_SIZE } from "@/lib/rounds";
import {
  BREAK_SECONDS, EXTENDED_PLAY_SECONDS, INTRO_SECONDS, MIN_PLAY_SECONDS, SOLUTION_SECONDS, WELCOME_SECONDS, needsExtendedPlay, multipleChoiceFormats, requiredMediaFormat, difficulties, formats, totalRounds,
  type Difficulty, type FactTopic, type Format, type Mechanic, type Round, type Settings,
} from "./model";
import { factBank, topTenBank } from "./facts";
import { generateConnections, hasUniqueConnectionPartition } from "./connections";
import { buildVisualClue, visualCandidates } from "./visual-clues";
import { buildLicensedPhoto, licensedPhotoId, licensedPhotos } from "./licensed-images";
import { buildLicensedAudio, licensedAudioId, licensedClips } from "./licensed-audio";
import { buildLicensedVideo, licensedVideoId, licensedVideos } from "./licensed-video";

export type Vocabulary = "general" | "aventura" | "ciencia" | "fiesta" | "deporte";
export const vocabularies: Vocabulary[] = ["general", "aventura", "ciencia", "fiesta", "deporte"];
const nouns: Record<Vocabulary, string> = {
  general: "fichas", aventura: "brújulas", ciencia: "muestras", fiesta: "invitaciones", deporte: "medallas",
};

function random(seed: string) {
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

const bounds = { easy: 4, medium: 9, hard: 17 };

function numberPuzzle(difficulty: Difficulty, vocabulary: Vocabulary, next: (limit: number) => number) {
  const limit = bounds[difficulty];
  const a = 2 + next(limit);
  const b = 2 + next(limit + 2);
  const c = 1 + next(a * b - 1);
  return {
    question: `Hay ${a} cajas de ${b} ${nouns[vocabulary]} cada una. Si se retiran ${c}, ¿cuántas quedan?`,
    answer: a * b - c,
    explanation: `${a} × ${b} − ${c} = ${a * b - c}.`,
  };
}

type GeneratedContent = Pick<Round, "public" | "solution" | "explanation" | "source" | "aliases" | "factId" | "visual" | "photo" | "audio" | "video">;

function factualQuestion(slot: ReturnType<typeof buildPlan>[number], settings: Settings, next: (limit: number) => number, used: Set<string>, preferredTopic?: FactTopic): GeneratedContent | undefined {
  const available = factBank.filter(fact => fact.difficulty === slot.difficulty && settings.contentTopics?.includes(fact.topic)
    && !used.has(encodeFactId(fact.id)));
  if (!available.length) return;
  const preferred = available.filter(fact => fact.topic === preferredTopic);
  const candidates = preferred.length && next(3) !== 0 ? preferred : available;
  const fact = candidates[next(candidates.length)];
  if (slot.mechanic !== "multiple_choice") return {
    public: { question: fact.question }, solution: fact.answer, aliases: fact.aliases ?? [],
    explanation: fact.explanation, factId: fact.id, source: fact.source,
  };
  const labels = shuffle([fact.answer, ...shuffle(fact.distractors, next).slice(0, 3)], next);
  const options = Object.fromEntries(MULTIPLE_CHOICE_OPTIONS.map((letter, i) => [letter, labels[i]])) as MultipleChoiceAnswers;
  return { public: { question: fact.question, options }, solution: MULTIPLE_CHOICE_OPTIONS[labels.indexOf(fact.answer)],
    explanation: fact.explanation, factId: fact.id, source: fact.source };
}

function riddlePuzzle(difficulty: Difficulty, next: (limit: number) => number): GeneratedContent {
  const limit = bounds[difficulty];
  const start = 2 + next(limit * 3);
  const increment = 2 + next(limit);
  const forward = next(2) === 0;
  const moves = 3 + next(4);
  const from = forward ? start : start + (moves + 1) * increment;
  const delta = forward ? increment : -increment;
  const visible = Array.from({ length: moves }, (_, i) => from + i * delta);
  const solution = from + moves * delta;
  return {
    public: { question: `Cada salto cambia el número en la misma cantidad. ¿Qué número completa esta secuencia? ${visible.join(" · ")} · …` },
    solution: String(solution),
    explanation: `En cada salto ${forward ? "se suman" : "se restan"} ${increment} unidades. El siguiente número es ${solution}.`,
  };
}

function choicePuzzle(format: Format, difficulty: Difficulty, vocabulary: Vocabulary, next: (limit: number) => number): Pick<Round, "public" | "solution" | "explanation"> {
  const limit = bounds[difficulty];
  const answer = 4 + next(limit);
  const extras = 2 + next(limit);
  const elements = shuffle([...Array<number>(answer).fill(1), ...Array<number>(extras).fill(0)], next);
  const choices = format === "text"
    ? numberPuzzle(difficulty, vocabulary, next)
    : {
      question: {
        image: "¿Cuántos círculos amarillos aparecen en el tablero?",
        audio: "¿Cuántos pitidos agudos se oyen en la secuencia?",
        video: "¿Cuántos círculos amarillos pasan por la pantalla en la secuencia?",
      }[format],
      answer,
      explanation: `La secuencia contiene ${answer} elementos del tipo pedido.`,
    };
  const expected = choices.answer;
  const values = shuffle([expected, expected - 1, expected + 1, expected + 2], next);
  const options = Object.fromEntries(MULTIPLE_CHOICE_OPTIONS.map((letter, i) => [letter, String(values[i])])) as MultipleChoiceAnswers;
  return {
    public: {
      question: choices.question, options,
      ...(format !== "text" ? { resource: { kind: format, elements } } : {}),
    },
    solution: MULTIPLE_CHOICE_OPTIONS[values.indexOf(expected)],
    explanation: choices.explanation,
  };
}

type ProceduralMechanic = Exclude<Mechanic, "top_ten" | "connections" | "silhouette" | "image_guess" | "audio_guess" | "what_next">;
const registry: Record<ProceduralMechanic, (format: Format, difficulty: Difficulty, vocabulary: Vocabulary, next: (limit: number) => number) => GeneratedContent> = {
  multiple_choice: choicePuzzle,
  short_answer: (_format, difficulty, _vocabulary, next) => riddlePuzzle(difficulty, next),
  riddle: (_format, difficulty, _vocabulary, next) => riddlePuzzle(difficulty, next),
  number: (_format, difficulty, vocabulary, next) => {
    const puzzle = numberPuzzle(difficulty, vocabulary, next);
    return { public: { question: puzzle.question }, solution: String(puzzle.answer), explanation: puzzle.explanation };
  },
  matching: (_format, difficulty, _vocabulary, next) => {
    const labels = defaultLaUnionLabels();
    const pairs = emptyLaUnionPairs();
    const first = 2 + next(bounds[difficulty]);
    const offset = 2 + next(12);
    const sequence = shuffle([...LA_UNION_NUMBERS], next);
    const operations = shuffle([0, 1, 2, 3, 4], next);
    LA_UNION_LETTERS.forEach((letter, i) => {
      const term = first + operations[i];
      labels.letters[letter] = `${term} × ${first} + ${offset}`;
      labels.numbers[sequence[i]] = String(term * first + offset);
      pairs[letter] = sequence[i];
    });
    return { public: { question: "Relaciona cada operación con su resultado.", matching: labels },
      solution: writeLaUnionPairs(pairs), explanation: "Cada operación tiene un resultado distinto." };
  },
  ordering: (_format, difficulty, _vocabulary, next) => {
    const first = 2 + next(bounds[difficulty]);
    const step = 1 + next(bounds[difficulty]);
    const shift = 2 + next(25);
    const values = shuffle(orderingLetters.map((_, i) => first + step * i), next);
    const labels = Object.fromEntries(orderingLetters.map((letter, i) => [letter, `${values[i] + shift} − ${shift}`])) as NonNullable<Round["public"]["ordering"]>;
    const sorted = [...orderingLetters].sort((a, b) => values[orderingLetters.indexOf(a)] - values[orderingLetters.indexOf(b)]);
    return { public: { question: "Ordena las operaciones de menor a mayor resultado.", ordering: labels },
      solution: sorted.join("-"), explanation: `Los resultados suben de ${first} en ${step}.` };
  },
  secret_code: (_format, difficulty, _vocabulary, next) => {
    const clues = Array.from({ length: CODE_CLUE_COUNT }, () => {
      const expected = next(10);
      const factor = 2 + next(bounds[difficulty]);
      const offset = 1 + next(bounds[difficulty]);
      return { expected, text: `Multiplica el dígito por ${factor} y suma ${offset}. El resultado es ${factor * expected + offset}.` };
    });
    const solution = clues.map(clue => clue.expected).join("");
    return {
      public: { question: "Resuelve cada pista y escribe los cuatro dígitos en orden.", clues: clues.map(clue => clue.text) },
      solution,
      explanation: `Al deshacer las operaciones obtenemos ${clues.map(clue => clue.expected).join(", ")}.`,
    };
  },
};

export function buildPlan(settings: Settings, seed: string) {
  const next = random(seed);
  const count = totalRounds(settings);
  const media = shuffle(formats.flatMap(format => Array<Format>(settings.formats[format]).fill(format)), next);
  const levels = shuffle(difficulties.flatMap(difficulty => Array<Difficulty>(settings.difficulties[difficulty]).fill(difficulty)), next);
  const answerTime = settings.minutes * 60 - settings.breaks * BREAK_SECONDS - WELCOME_SECONDS - count * (INTRO_SECONDS + SOLUTION_SECONDS);
  const extendedCount = settings.required.filter(needsExtendedPlay).length;
  const regularCount = count - extendedCount;
  const extendedTime = Math.max(EXTENDED_PLAY_SECONDS, Math.floor(answerTime / count));
  const regularTime = answerTime - extendedCount * extendedTime;
  const duration = regularCount ? Math.floor(regularTime / regularCount) : 0;
  const remainder = regularTime - regularCount * duration;
  let regularIndex = 0;
  let extendedIndex = 0;
  const permitted = (Object.keys(registry) as ProceduralMechanic[]).filter(id =>
    !settings.excluded.includes(id) && (settings.contentTopics !== undefined || (id !== "short_answer" && id !== "riddle")));
  const choiceFormats = multipleChoiceFormats(settings);
  const pending = settings.required.filter(id => !requiredMediaFormat(id) && (id !== "multiple_choice" || choiceFormats === 0));
  const pendingMedia = settings.required.filter(requiredMediaFormat);
  let previous: Mechanic | undefined;
  return media.map((format, index) => {
    const choices = permitted.filter(id => id !== previous);
    const mediaIndex = pendingMedia.findIndex(id => requiredMediaFormat(id) === format);
    const mechanic: Mechanic = mediaIndex >= 0 ? pendingMedia.splice(mediaIndex, 1)[0]
      : format !== "text" ? "multiple_choice"
      : pending.shift() ?? (choices.length ? choices : permitted)[next(choices.length || permitted.length)];
    previous = mechanic;
    const playSeconds = needsExtendedPlay(mechanic)
      ? extendedTime + Number(!regularCount && extendedIndex++ < remainder)
      : duration + Number(regularIndex++ < remainder);
    return {
      format, difficulty: levels[index], mechanic, duration: playSeconds,
      participation: mechanic === "secret_code" || mechanic === "silhouette" || needsExtendedPlay(mechanic) || settings.participation === "team" || (settings.participation === "alternating" && index % 2 === 0)
        ? "team" as const : "individual" as const,
    };
  });
}

function encodeFactId(id: string) {
  return createHash("sha256").update("fact:" + id).digest("hex");
}

export function fingerprint(round: Round) {
  if (round.factId) return encodeFactId(round.factId);
  const { question, clues, resource, matching, ordering, connections } = round.public;
  if (connections) return createHash("sha256").update(JSON.stringify(connections)).digest("hex");
  return createHash("sha256").update(JSON.stringify([question, clues ?? null, resource ?? null, matching ?? null, ordering ?? null])).digest("hex");
}

export function buildRound(slot: ReturnType<typeof buildPlan>[number], settings: Settings, vocabulary: Vocabulary, seed: string, previous: Set<string>, preferredTopic?: FactTopic): Round {
  const next = random(seed);
  for (let attempt = 0; attempt < 30; attempt++) {
    let content: GeneratedContent;
    if (slot.mechanic === "top_ten") {
      const available = topTenBank.filter(board => !previous.has(encodeFactId(board.id)));
      if (!available.length) throw new Error("insufficient-ranked-sources");
      const board = available[slot.difficulty === "easy" ? 0 : slot.difficulty === "hard" ? available.length - 1 : Math.floor(available.length / 2)];
      content = { public: { question: board.question }, solution: board.solution, explanation: board.explanation, source: board.source, factId: board.id };
    } else if (slot.mechanic === "silhouette") {
      const available = visualCandidates(slot.difficulty).filter(drawing => !previous.has(encodeFactId("visual-object-" + drawing.id)));
      if (!available.length) throw new Error("insufficient-visual-clues");
      const drawing = available[next(Math.min(4, available.length))];
      content = buildVisualClue(drawing, next(2) === 0);
    } else if (slot.mechanic === "image_guess") {
      const available = licensedPhotos.filter(photo => !previous.has(encodeFactId(licensedPhotoId(photo.id))));
      if (!available.length) throw new Error("insufficient-licensed-photos");
      const preferred = available.filter(photo => photo.difficulty === slot.difficulty);
      const candidates = preferred.length ? preferred : available;
      content = buildLicensedPhoto(candidates[next(candidates.length)]);
    } else if (slot.mechanic === "audio_guess") {
      const available = licensedClips.filter(clip => !previous.has(encodeFactId(licensedAudioId(clip.id))));
      if (!available.length) throw new Error("insufficient-licensed-audio");
      const preferred = available.filter(clip => clip.difficulty === slot.difficulty);
      const candidates = preferred.length ? preferred : available;
      content = buildLicensedAudio(candidates[next(candidates.length)]);
    } else if (slot.mechanic === "what_next") {
      const available = licensedVideos.filter(clip => !previous.has(encodeFactId(licensedVideoId(clip.id))));
      if (!available.length) throw new Error("insufficient-licensed-video");
      const preferred = available.filter(clip => clip.difficulty === slot.difficulty);
      const candidates = preferred.length ? preferred : available;
      content = buildLicensedVideo(candidates[next(candidates.length)], values => shuffle(values, next));
    } else if (slot.mechanic === "connections") {
      content = generateConnections(slot.difficulty, next);
      if (!content.public.connections || !hasUniqueConnectionPartition(content.public.connections)) continue;
    } else {
      const documented = slot.format === "text" && (slot.mechanic === "short_answer" || slot.mechanic === "multiple_choice")
        ? factualQuestion(slot, settings, next, previous, preferredTopic) : undefined;
      content = documented ?? registry[slot.mechanic](slot.format, slot.difficulty, vocabulary, next);
    }
    const round: Round = {
      mechanic: slot.mechanic, difficulty: slot.difficulty, duration: slot.duration, points: settings.points,
      participation: slot.participation, ...content,
    };
    const domainContent = round.visual ? JSON.stringify(round.visual)
      : round.public.options ? writeMultipleChoiceContent({ question: round.public.question, answers: round.public.options })
      : round.public.clues ? JSON.stringify({ clues: round.public.clues.map(text => ({ text })) }) : round.public.question;
    const invalid = round.mechanic === "what_next" ? !round.public.options || !areDistinctWhatNextOptions(round.public.options)
      : roundContentError({ mechanicId: round.mechanic, content: domainContent, solution: round.solution, mediaType: "", mediaUrl: "" });
    if (invalid || round.duration < MIN_PLAY_SECONDS || (round.mechanic === "matching" && !hasCompleteLaUnionPairs(readLaUnionPairs(round.solution)))
      || (round.mechanic === "ordering" && readLetterSequence(round.solution).length !== 5) || !parseRoundDuration(String(round.duration), "seconds")) throw new Error("invalid-round");
    const key = fingerprint(round);
    if (!previous.has(key)) {
      previous.add(key);
      return round;
    }
  }
  throw new Error("duplicate-round");
}

export function topTenEntries(value: string) {
  return value.split(/\r?\n/).map(entry => entry.trim()).filter(Boolean);
}

export function acceptsAnswer(round: Round, value: string) {
  if (round.mechanic === "short_answer" || round.mechanic === "riddle" || round.mechanic === "silhouette" || round.mechanic === "image_guess" || round.mechanic === "audio_guess") return value.length <= 120 && Boolean(normalizeRoundAnswer(value));
  if (round.mechanic === "top_ten") {
    const entries = topTenEntries(value);
    return value.length <= 1200 && entries.length > 0 && entries.length <= TOP_TEN_SIZE
      && entries.every(entry => entry.length <= 100 && normalizeRoundAnswer(entry));
  }
  if (round.mechanic === "connections") return connectionHits(round.solution, value) !== null;
  if (round.mechanic === "number") return value.length <= 32 && readExactNumber(value) !== null;
  if (round.mechanic === "matching") return value.length <= 100 && hasCompleteLaUnionPairs(readLaUnionPairs(value));
  if (round.mechanic === "ordering") return /^[A-E](?:-[A-E]){4}$/i.test(value) && readLetterSequence(value).length === 5;
  if (round.mechanic === "secret_code") return /^\d{4}$/.test(value);
  return MULTIPLE_CHOICE_OPTIONS.some(letter => letter === value);
}

export function correctAnswer(round: Round, value: string) {
  if (round.mechanic === "short_answer" || round.mechanic === "riddle" || round.mechanic === "silhouette" || round.mechanic === "image_guess" || round.mechanic === "audio_guess")
    return [round.solution, ...(round.aliases ?? [])].some(answer => normalizeRoundAnswer(answer) === normalizeRoundAnswer(value));
  if (round.mechanic === "number") return readExactNumber(value) === readExactNumber(round.solution);
  if (round.mechanic === "matching") return writeLaUnionPairs(readLaUnionPairs(value)) === round.solution;
  if (round.mechanic === "ordering") return value.toUpperCase() === round.solution;
  return value === round.solution;
}

export function revealAnswer(round: Round) {
  if (round.mechanic === "connections") return connectionGroups(round.solution).map(({ label }) => label).join(", ");
  if (round.mechanic === "top_ten") return readTopTen(round.solution).map(([answer]) => answer).join(", ");
  if (round.mechanic === "matching") {
    const pairs = readLaUnionPairs(round.solution);
    return LA_UNION_LETTERS.map(letter => letter + " con " + pairs[letter]).join(", ");
  }
  return round.public.options?.[round.solution as keyof MultipleChoiceAnswers] ?? round.solution;
}
