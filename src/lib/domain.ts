/**
 * Modelo de dominio compartido por Studio y las interfaces en directo.
 *
 * Estos tipos no conectan Firebase todavía. Describen la forma de los
 * documentos que podremos guardar en Firestore sin mezclar datos de edición
 * con el estado temporal de una sesión.
 */

export type ContestStatus = "draft" | "published" | "archived";

export type ParticipationMode = "team" | "individual" | "oral";

export type SessionStatus = "waiting" | "live" | "finished";

export type LivePhase = "introduction" | "test" | "answers" | "solution";

export const MOBILE_PILOT_TEST_ID = "mobile-answer-pilot";
export const MOBILE_PILOT_QUESTION = "¿Dónde suele dormir Eloy?";
export const MOBILE_PILOT_OPTIONS = ["A", "B", "C", "D"] as const;

export type MobilePilotOption = (typeof MOBILE_PILOT_OPTIONS)[number];

export type MobilePilotResponse = {
  teamId: string;
  teamName: string;
  option: MobilePilotOption;
};

export function isMobilePilotOption(value: unknown): value is MobilePilotOption {
  return value === "A" || value === "B" || value === "C" || value === "D";
}

export function readMobilePilotResponses(value: unknown): MobilePilotResponse[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const response = entry as Record<string, unknown>;
    if (
      typeof response.teamId !== "string" ||
      typeof response.teamName !== "string" ||
      !isMobilePilotOption(response.option)
    ) {
      return [];
    }

    return [{
      teamId: response.teamId,
      teamName: response.teamName,
      option: response.option,
    }];
  });
}

export type ImageGuessKind = "logo" | "person";

export function imageGuessKind(name: string): ImageGuessKind | null {
  const normalizedName = name.trim().toLocaleLowerCase("es");
  if (normalizedName === "tu logo me suena") return "logo";
  if (normalizedName === "tiene los ojos de la madre") return "person";
  return null;
}

export function isImageGuessTest(name: string) {
  return imageGuessKind(name) !== null;
}

export function isMovieEmojiTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "adivina la pelicula";
}

export function isWordChainTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "reaccion en cadena";
}

export type WordChainWords = {
  first: string;
  last: string;
};

export function readWordChainWords(content: string): WordChainWords {
  const lines = content.split(/\r?\n/);
  if (lines.length > 1) {
    return { first: lines[0].trim(), last: lines[1].trim() };
  }

  const segments = content
    .split(/\s*(?:→|->)\s*/)
    .map((word) => word.trim())
    .filter(Boolean);

  if (segments.length >= 3) {
    return { first: segments[0].replace(/[¿?]/g, "").trim(), last: segments[2].replace(/[¿?]/g, "").trim() };
  }
  if (segments.length === 2) {
    return { first: segments[0], last: segments[1] };
  }

  return { first: content.trim(), last: "" };
}

export function writeWordChainWords(first: string, last: string) {
  return `${first}\n${last}`;
}

export function singleWord(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

export const orderingLetters = ["A", "B", "C", "D", "E"] as const;
export const ORDERING_CLIP_DURATION_MS = 20_000;

export type OrderingVideo = {
  letter: (typeof orderingLetters)[number];
  mediaUrl: string;
  mediaName: string;
  mediaType: string;
};

export function isOrderingTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "el orden de los factores";
}

export function emptyOrderingItems(): OrderingVideo[] {
  return orderingLetters.map((letter) => ({
    letter,
    mediaUrl: "",
    mediaName: "",
    mediaType: "",
  }));
}

export function readOrderingItems(value: unknown): OrderingVideo[] {
  if (!Array.isArray(value)) return emptyOrderingItems();

  const items = value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null,
  );

  return orderingLetters.map((letter) => {
    const item = items.find((entry) => entry.letter === letter);
    return {
      letter,
      mediaUrl: typeof item?.mediaUrl === "string" ? item.mediaUrl : "",
      mediaName: typeof item?.mediaName === "string" ? item.mediaName : "",
      mediaType: typeof item?.mediaType === "string" ? item.mediaType : "",
    };
  });
}

export function readLetterSequence(value: string) {
  return [...new Set(value.toUpperCase().match(/[A-E]/g) || [])].slice(0, 5);
}

export function isCompleteLetterSequence(value: string) {
  const letters = value.toUpperCase().match(/[A-E]/g) || [];
  return letters.length === 5 && new Set(letters).size === 5;
}

export function readTestPoints(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1
    ? value
    : 1;
}

export function defaultImageGuessPrompt(name: string) {
  return imageGuessKind(name) === "logo"
    ? "¿Qué marca es?"
    : "¿Quién es esta persona?";
}

export type FirestoreDate = string;

export type ContestDocument = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  status: ContestStatus;
  testIds: string[];
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
};

export type TestPhase = {
  title: string;
  instructions: string;
  content: string;
  solution: string;
  visualStyle: string;
};

export type TestDocument = {
  id: string;
  contestId: string;
  name: string;
  mechanicId: string;
  description: string;
  durationSeconds: number;
  participationMode: ParticipationMode;
  phases: Record<LivePhase, TestPhase>;
  order: number;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
};

export type SessionSettings = {
  allowLateJoin: boolean;
  showLeaderboard: boolean;
  showScoresOnTv: boolean;
  maxTeamSize: number | null;
};

export type SessionDocument = {
  id: string;
  contestId: string;
  hostId: string;
  accessCode: string;
  status: SessionStatus;
  activeTestId: string | null;
  activePhase: LivePhase | null;
  settings: SessionSettings;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
};

export type TeamDocument = {
  id: string;
  sessionId: string;
  name: string;
  score: number;
  createdAt: FirestoreDate;
};

export type ParticipantDocument = {
  id: string;
  sessionId: string;
  displayName: string;
  teamId: string | null;
  connected: boolean;
  joinedAt: FirestoreDate;
};

export type AnswerDocument = {
  id: string;
  sessionId: string;
  testId: string;
  participantId: string | null;
  teamId: string | null;
  value: string;
  submittedAt: FirestoreDate;
  reviewed: boolean;
};

export type ScoreEntryDocument = {
  id: string;
  sessionId: string;
  testId: string;
  teamId: string | null;
  participantId: string | null;
  points: number;
  note: string;
  assignedBy: string;
  createdAt: FirestoreDate;
};
