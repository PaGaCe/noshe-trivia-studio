import type { ContestStatus } from "./domain";

export const CONTEST_STATUS_LABELS: Record<ContestStatus, string> = {
  draft: "Borrador",
  published: "Publicado",
  archived: "Archivado",
};

export function readContestStatus(value: unknown): ContestStatus {
  return value === "published" || value === "archived" ? value : "draft";
}

export function readContestSubtitle(subtitle: unknown, legacyDescription?: unknown) {
  if (typeof subtitle === "string") return subtitle;
  return typeof legacyDescription === "string" ? legacyDescription : "";
}

export type OpeningScreen = "lobby" | "welcome" | "rules";

export const OPENING_TEST_COUNT = "{pruebas}";
export const DEFAULT_OPENING_RULES = [
  "Formad equipos",
  OPENING_TEST_COUNT,
  "Cero trampas",
  "El presentador anota los puntos",
  "Piloto sin puntos · responde el anfitrión",
].join("\n");

export function readOpeningScreen(value: unknown, legacyWelcome?: unknown): OpeningScreen {
  if (value === "lobby" || value === "welcome" || value === "rules") return value;
  return legacyWelcome === true ? "welcome" : "lobby";
}
