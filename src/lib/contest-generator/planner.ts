import { hasCompleteLaUnionPairs, LA_UNION_LETTERS, MULTIPLE_CHOICE_OPTIONS, readLaUnionPairs, readLetterSequence, writeLaUnionPairs, type MultipleChoiceAnswers } from "@/lib/domain";
import { connectionGroups, connectionHits } from "@/lib/advanced-rounds";
import { normalizeRoundAnswer, readExactNumber, readTopTen, TOP_TEN_SIZE } from "@/lib/rounds";
import type { Round } from "./model";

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
