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
