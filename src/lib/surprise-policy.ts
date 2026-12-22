import type { LivePhase } from "./domain";
import type { ImportManifest } from "./import-manifest";

// Only the isolated, explicitly enabled QA server can create or operate this subset.
export function surpriseEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.CONTEST_SURPRISE_QA === "true" &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === "demo-noshe-generador" &&
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET === "demo-noshe-generador.appspot.com" &&
    process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8188" &&
    process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9198" &&
    process.env.FIREBASE_STORAGE_EMULATOR_HOST === "127.0.0.1:9298";
}

// A field added to the conventional projection must not automatically become
// available to a surprise client. Only opt in after testing every substage.
const question = ["content"];
const media = ["mediaUrl","mediaType"];
const illustrated = [...question,...media];

const fieldsByTest:Record<number,readonly string[]> = {
  1: ["isImageGuess"],
  2: ["isImageGuess"],
  3: question,
  4: question,
  5: ["orderingItems","clipsPlaying"],
  6: media,
  7: ["content","isAltoElLapiz","altoLetter","altoTheme"],
  8: [...illustrated,"isWhatNext","whatNextStage","whatNextPreviewUrl"],
  9: question,
  10: ["cinemaItems","clipsPlaying"],
  11: question,
  12: illustrated,
  13: question,
  14: [...illustrated,"isMilOjos","observationQuestions"],
  15: ["content","isLaLista"],
  16: media,
  17: illustrated,
  18: [...media,"isAlPieDeLaLetra","karaokeStage"],
  19: ["isLaUnion","laUnionLabels"],
  20: ["content","isPasitoAPasito","pasitoClueIndex","mediaUrl","mediaType"],
  21: media,
  22: question,
  23: ["isElPrecioJusto","priceItems"],
  24: question,
  25: question,
  26: illustrated,
  27: question,
  28: [],
  29: [],
  30: [...media,"pasitoClueIndex","pasitoClueId"],
  31: question,
  32: [],
  33: question,
  34: question,
  35: question,
  36: question,
  37: media,
  38: [],
  39: [],
};
export const verifiedTests = Object.keys(fieldsByTest).map(Number);

export function projectedFields(libraryId:number|null, phase:LivePhase, source:Record<string,unknown>) {
  const keys = ["name","type","mechanicTitle","description","mechanicId","points","participationMode"];
  if (libraryId === null) {
    if (phase === "introduction") throw new Error("La piloto se abre desde las normas.");
    keys.push("isMobilePilot","pilotOptions");
    if (phase === "solution") keys.push("pilotCorrectOption","pilotResponses");
  } else {
    if (!verifiedTests.includes(libraryId)) throw new Error("Prueba sin contrato de proyección.");
    if (phase !== "introduction") keys.push(...fieldsByTest[libraryId]);
    if (libraryId === 1 || libraryId === 2) {
      if (phase === "test") keys.push("logoMysteryImageUrl");
      if (phase === "solution") keys.push("logoSolutionImageUrl");
    }

    if (phase === "solution" && libraryId === 23) keys.push("priceTotal");
  }
  if (phase === "solution") keys.push("solution");
  return Object.fromEntries(keys.filter(field => source[field] !== undefined).map(field => [field,source[field]]));
}

export function surpriseIssues(manifest: ImportManifest) {
  if (!surpriseEnabled()) return [{code:"surprise_mode_not_ready"}];
  const settings = manifest.contest.participants;
  if (settings && (settings.mode !== "team" || !settings.allowTeamCreation))
    return [{code:"surprise_participation_unsupported"}];
  return manifest.tests.flatMap(({libraryId,participationMode},testIndex) =>
    !verifiedTests.includes(libraryId) || (libraryId === 20 && participationMode === "oral") ||
      (libraryId === 34 && participationMode !== "oral")
      ? [{code:"surprise_unsupported",testIndex}] : []);
}
