import {
  MULTIPLE_CHOICE_OPTIONS,
  readMultipleChoiceContent,
  readTimestampMillis,
  type LivePhase,
  type ParticipationMode,
  type TestMechanicId,
} from "./domain";
import { readStandingImages, standingImagesReady, LAST_STANDING_DEFAULT_MS } from "./last-standing";
import { readTelephoneEntry } from "./telephone";

import { advancedContentError, AUCTION_CHALLENGE_MS, CODE_MS, isAdvancedRound, projectAdvancedRound } from "./advanced-rounds";

export const DRAWING_TURN_MS = 60_000;
export const MIN_DRAWING_CARDS = 3;
export const MATH_ROUND_MS = 150_000;
export const TOP_TEN_ROUND_MS = 120_000;
export const TOP_TEN_SIZE = 10;
export const TOP_TEN_FULL_POINTS = 2;
export const TOP_TEN_BEST_POINTS = 1;
export const TOP_TEN_INSTRUCTIONS = "Completar el Top 10 vale 2 puntos. Si nadie lo completa, el mejor resultado suma 1 punto.";

export function readTopTenDescription(description: string) {
  return description === "Añade nombres del Top 10. Diez aciertos dan 3 puntos. Si nadie llega a diez, el mejor equipo suma 2 o 1 por equipo si hay empate."
    ? TOP_TEN_INSTRUCTIONS : description;
}

type RoundContent = {
  mechanicId: TestMechanicId;
  content: string;
  solution: string;
  mediaUrl: string;
  mediaType: string;
};

export function isPerformanceRound(mechanicId?: TestMechanicId) {
  return mechanicId === "drawing" || mechanicId === "mime" || mechanicId === "taboo";
}

export function defaultRoundParticipation(mechanicId: TestMechanicId): ParticipationMode | "" {
  if (mechanicId === "last_standing" || isPerformanceRound(mechanicId) || mechanicId === "hot_potato") return "oral";
  if (isAdvancedRound(mechanicId)) return "team";
  if (mechanicId === "multiple_choice" || mechanicId === "silhouette" || mechanicId === "top_ten") return "team";
  return "";
}

export function roundParticipation(mechanicId: TestMechanicId, stored?: string | null): ParticipationMode | "" {
  if (mechanicId === "drawing_telephone") return "individual";
  if (mechanicId === "last_standing") return "oral";
  if (stored === "team" || stored === "individual" || stored === "oral") return stored;
  return stored === "inherit" ? "" : defaultRoundParticipation(mechanicId);
}

export function defaultRoundDuration(mechanicId: TestMechanicId) {
  if (mechanicId === "last_standing") return LAST_STANDING_DEFAULT_MS;
  if (isPerformanceRound(mechanicId)) return DRAWING_TURN_MS;
  if (mechanicId === "number") return MATH_ROUND_MS;
  if (mechanicId === "top_ten") return TOP_TEN_ROUND_MS;
  if (mechanicId === "secret_code") return CODE_MS;
  if (mechanicId === "auction") return AUCTION_CHALLENGE_MS;
  return 0;
}

export function parseRoundDuration(value: string, unit: "minutes" | "seconds" = "minutes") {
  const amount = readExactNumber(value);
  if (amount === null || amount < 0) return null;
  const millis = Math.round(amount * (unit === "seconds" ? 1000 : 60_000));
  return Number.isSafeInteger(millis) && millis < 253_402_300_799_999 - Date.now() &&
    (amount === 0 || millis >= 1000) ? millis : null;
}

export function readDurationSeconds(storedMinutes: string) {
  const millis = parseRoundDuration(storedMinutes);
  return millis === null ? "" : String(millis / 1000);
}

export function storeDurationFromSeconds(value: string) {
  if (!value.trim()) return "";
  const millis = parseRoundDuration(value, "seconds");
  return millis === null ? null : String(millis / 60_000);
}

export function roundDuration(mechanicId: TestMechanicId, stored: string) {
  return parseRoundDuration(stored) ?? defaultRoundDuration(mechanicId);
}

export type PasitoWinner = { answerId: string; teamId: string | null; name: string; points: number };
export type PasitoAnswer = { id: string; ownerId: string; value: string; submittedAt: number; pass?: boolean };
export type PasitoReply = { ownerId: string; name: string; value: string | null; pass: boolean };

export function pasitoClueKey(runId: string, clueIndex: number) {
  return runId ? `${runId}-${clueIndex}` : String(clueIndex);
}

export function readPasitoRoster(value: unknown): string[] | null {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string" && Boolean(id)) : null;
}

function readPasitoWinner(value: unknown): PasitoWinner | null {
  const data = asRecord(value);
  return typeof data.answerId === "string" && typeof data.name === "string" && typeof data.points === "number"
    ? { answerId: data.answerId, name: data.name, points: data.points, teamId: typeof data.teamId === "string" ? data.teamId : null }
    : null;
}

export function readPasitoWinners(value: unknown, legacyWinner?: unknown): PasitoWinner[] {
  const winners = Array.isArray(value) ? value : [legacyWinner];
  return winners.map(readPasitoWinner).filter((winner): winner is PasitoWinner => winner !== null);
}

export function readPasitoReplies(value: unknown): PasitoReply[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((entry) => {
    const data = asRecord(entry);
    return typeof data.ownerId === "string" && typeof data.name === "string"
      ? [{ ownerId: data.ownerId, name: data.name, value: typeof data.value === "string" ? data.value : null, pass: data.pass === true }]
      : [];
  });
}

export function evaluatePasitoClue(roster: string[], answers: PasitoAnswer[], solution: string) {
  const expected = new Set(roster);
  const responses = answers.filter(({ ownerId, submittedAt }) => expected.has(ownerId) && submittedAt > 0);
  const accepted = normalizeRoundAnswer(solution);
  const winners = accepted ? responses
    .filter((answer) => !answer.pass && normalizeRoundAnswer(answer.value) === accepted)
    .sort((a, b) => a.submittedAt - b.submittedAt || a.id.localeCompare(b.id)) : [];
  const answered = new Set(responses.map(({ ownerId }) => ownerId)).size;
  return { winners, answered, complete: expected.size > 0 && answered === expected.size };
}

export function readExactNumber(value: string) {
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d{1,})$/.test(text)) return null;
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) ? number : null;
}

export function readPrompts(value: string) {
  return value.split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
}

export function readTabooCard(value: string) {
  const [word, ...forbidden] = value.split("|").map((part) => part.trim());
  return { word, forbidden: [...new Set(forbidden.filter(Boolean))] };
}

export function cardsPerTeam(kind: string, prompts: number, teams: number) {
  const fullRounds = Math.floor(prompts / Math.max(1, teams));
  if (kind === "drawing") return fullRounds;
  return kind === "mime" || kind === "taboo" ? Math.max(1, Math.min(3, fullRounds)) : 1;
}

export function performancePromptError(content: string, teamCount: number, kind: string) {
  if (teamCount === 0) return "Esta prueba necesita al menos un equipo.";
  const minimum = kind === "drawing" ? MIN_DRAWING_CARDS : 1;
  const missing = minimum * teamCount - readPrompts(content).length;
  if (missing <= 0) return "";
  return `Para ${teamCount} ${teamCount === 1 ? "equipo" : "equipos"}, ${missing === 1 ? "añade 1 consigna más" : `añade ${missing} consignas más`} en Studio.`;
}

export function readSilhouette(value: string) {
  try {
    const data: unknown = JSON.parse(value);
    const record = asRecord(data);
    return {
      silhouetteUrl: readString(record.silhouetteUrl),
      blurredUrl: readString(record.blurredUrl),
      solutionUrl: readString(record.solutionUrl),
    };
  } catch {
    return { silhouetteUrl: "", blurredUrl: "", solutionUrl: "" };
  }
}

export function normalizeRoundAnswer(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function readTopTen(value: string) {
  return readPrompts(value).map((line) => line.split("|").map((name) => name.trim()).filter(Boolean)).filter((names) => names.length > 0);
}

export function roundContentError(test: RoundContent) {
  if (isAdvancedRound(test.mechanicId) || test.mechanicId === "taboo") return advancedContentError(test);
  switch (test.mechanicId) {
    case "multiple_choice": {
      const { question, answers, images } = readMultipleChoiceContent(test.content);
      const complete = MULTIPLE_CHOICE_OPTIONS.every((letter) => answers[letter].trim() || images?.[letter]);
      return complete && question.trim() && MULTIPLE_CHOICE_OPTIONS.some((letter) => letter === test.solution)
        ? "" : "Escribe la pregunta, completa las cuatro opciones y elige la correcta.";
    }
    case "riddle":
      return (test.content.trim() || (test.mediaUrl && test.mediaType.startsWith("image/"))) && test.solution.trim()
        ? "" : "Añade el texto o la imagen de la adivinanza y escribe su solución.";
    case "number":
      return test.content.trim() && readExactNumber(test.solution) !== null ? "" : "Escribe el problema y su resultado numérico.";
    case "last_standing":
      return standingImagesReady(readStandingImages(test.content)) ? "" : "Configura al menos dos imágenes distintas con sus respuestas.";
    case "drawing_telephone":
      return readTelephoneEntry("word", test.content) ? "" : "Escribe una palabra o frase inicial de hasta 100 caracteres.";
    case "drawing":
    case "mime": {
      const prompts = readPrompts(test.content);
      if (test.mechanicId === "drawing" && prompts.length < MIN_DRAWING_CARDS) {
        return "Añade al menos tres palabras o frases por equipo, una por línea.";
      }
      return prompts.length && prompts.every((prompt) => prompt.length <= 300)
        && new Set(prompts.map(normalizeRoundAnswer)).size === prompts.length
        ? "" : "Añade consignas distintas de hasta 300 caracteres, una por línea.";
    }
    case "silhouette": {
      const images = readSilhouette(test.content);
      return images.silhouetteUrl && images.blurredUrl && images.solutionUrl && test.solution.trim()
        ? "" : "A?ade la silueta, la imagen borrosa, la original y el nombre de la soluci?n.";
    }
    case "top_ten": {
      const list = readTopTen(test.solution);
      const aliases = list.flatMap((names) => [...new Set(names.map(normalizeRoundAnswer).filter(Boolean))]);
      return test.content.trim() && list.length === TOP_TEN_SIZE && list.every(([name]) => normalizeRoundAnswer(name)) && aliases.length === new Set(aliases).size
        ? "" : "Añade la temática y diez respuestas distintas. Cada variante debe identificar una sola respuesta.";
    }
    default:
      return "";
  }
}

export function silhouettePointsForClue(clueIndex: number) {
  return clueIndex === 0 ? 2 : 1;
}

export function projectRound(test: RoundContent, phase: LivePhase, clueIndex: number) {
  if (isAdvancedRound(test.mechanicId)) return projectAdvancedRound(test, phase);
  const reveal = phase === "solution";
  const playing = phase === "test";
  const solution = reveal ? { solution: test.solution } : {};
  switch (test.mechanicId) {
    case "multiple_choice":
    case "number":
      return { content: playing || reveal ? test.content : "", ...solution };
    case "top_ten":
      return { content: playing || reveal || phase === "answers" ? test.content : "", ...solution };
    case "riddle":
      return {
        content: playing || reveal ? test.content : "",
        ...((playing || reveal) && test.mediaType.startsWith("image/") ? { mediaUrl: test.mediaUrl, mediaType: test.mediaType } : {}),
        ...solution,
      };
    case "silhouette": {
      const images = readSilhouette(test.content);
      return {
        content: "",
        points: silhouettePointsForClue(clueIndex),
        pasitoClueIndex: clueIndex,
        pasitoClueId: String(clueIndex),
        mediaType: "image/webp",
        mediaUrl: reveal ? images.solutionUrl : playing ? (clueIndex === 0 ? images.silhouetteUrl : images.blurredUrl) : "",
        ...solution,
      };
    }
    case "last_standing":
    case "drawing_telephone":
    case "drawing":
    case "mime":
    case "taboo":
      return { content: "" };
    default:
      return null;
  }
}

export type TopTenResult = { teamId: string; name: string; hits: number; points: number; correctAnswers?: string[] };

export function readTopTenResults(value: unknown): TopTenResult[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const data = asRecord(entry);
    return typeof data.teamId === "string" && typeof data.name === "string" && typeof data.hits === "number" && typeof data.points === "number"
      ? [{
          teamId: data.teamId, name: data.name, hits: data.hits, points: data.points,
          ...(Array.isArray(data.correctAnswers) ? {
            correctAnswers: data.correctAnswers.filter((answer): answer is string => typeof answer === "string" && Boolean(answer.trim())),
          } : {}),
        }]
      : [];
  });
}

export function collectTopTenHits(list: string[][], answers: { teamId: string | null; value: string }[]) {
  const positions = new Map(list.flatMap((names, index) => names.map((name) => [normalizeRoundAnswer(name), index + 1] as const)));
  const foundByTeam = new Map<string, Map<number, string>>();
  for (const answer of answers) {
    const position = positions.get(normalizeRoundAnswer(answer.value));
    if (!answer.teamId || position === undefined) continue;
    const found = foundByTeam.get(answer.teamId) ?? new Map<number, string>();
    found.set(position, list[position - 1][0]);
    foundByTeam.set(answer.teamId, found);
  }
  return foundByTeam;
}

export function rankTopTen(
  list: string[][],
  teams: { id: string; name: string }[],
  answers: { teamId: string | null; value: string }[],
  fullPoints = TOP_TEN_FULL_POINTS,
): TopTenResult[] {
  const foundByTeam = collectTopTenHits(list, answers);
  const counts = teams.map((team) => {
    const correctAnswers = [...(foundByTeam.get(team.id)?.values() ?? [])];
    return { teamId: team.id, name: team.name, hits: correctAnswers.length, correctAnswers };
  });
  const best = Math.max(0, ...counts.map(({ hits }) => hits));
  const winningPoints = best === TOP_TEN_SIZE ? fullPoints : fullPoints === 3 ? 2 : TOP_TEN_BEST_POINTS;
  return counts.map((result) => ({
    ...result,
    points: best > 0 && result.hits === best ? winningPoints : 0,
  })).sort((first, second) => second.hits - first.hits || first.name.localeCompare(second.name, "es"));
}

export type PerformanceTurn = {
  card: number;
  cards: number;
  id: string;
  teamId: string;
  teamName: string;
  performerUid: string;
  performerName: string;
  endsAt: number;
};

export type PerformanceRound = {
  hits: number[];
  teamIds: string[];
  completed: number;
  turn: PerformanceTurn | null;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function readString(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function readPerformanceRound(value: unknown): PerformanceRound | null {
  const data = asRecord(value);
  if (!Array.isArray(data.teamIds) || typeof data.completed !== "number") return null;
  const teamIds = data.teamIds.filter((id): id is string => typeof id === "string");
  const turn = asRecord(data.turn);
  const endsAt = readTimestampMillis(turn.endsAt);
  return {
    teamIds,
    hits: Array.isArray(data.hits) ? data.hits.map(n => Number(n) || 0) : [],
    completed: data.completed,
    turn: turn.id ? {
      card: Number(turn.card) || 0, cards: Number(turn.cards) || 1,
      id: readString(turn.id),
      teamId: readString(turn.teamId),
      teamName: readString(turn.teamName),
      performerUid: readString(turn.performerUid),
      performerName: readString(turn.performerName),
      endsAt,
    } : null,
  };
}
