export const HISTORY_ENTITY_KINDS = ["song","film","series","person","brand","location","other"] as const;
export type HistoryHints = {
  entities?: {kind:typeof HISTORY_ENTITY_KINDS[number]; id:string; aliases?:string[]}[];
  media?: Record<string,string>;
};

/** Formato privado de preparación. Guardarlo no implica que esté validado ni que sea jugable. */
export type ImportTest = {
  libraryId: number;
  content: string;
  solution: string;
  duration: string;
  points: number;
  participationMode: "team" | "individual" | "oral" | "inherit";
  assets: Record<string, string>;
  /** Datos específicos de la mecánica, serializados una vez como objeto JSON. */
  details?: string;
  history?: HistoryHints;
};

export type ImportParticipants = {
  mode: "team" | "individual" | "oral";
  teamSize: 2 | 3 | 4 | 5 | null;
  allowTeamCreation: boolean;
  requireName: boolean;
  showLeaderboard: boolean;
  allowLateJoin: boolean;
};

export type ImportManifest = {
  schemaVersion: 1;
  contest: { name: string; subtitle: string; surprise: boolean; participants?: ImportParticipants };
  pilot: { question: string; answers: Record<"A" | "B" | "C" | "D", string>; correctOption: "A" | "B" | "C" | "D"; duration: string; participationMode: "team" | "individual" | "oral" };
  tests: ImportTest[];
};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function keys(value: Record<string, unknown>, expected: string[]) {
  return Object.keys(value).every((key) => expected.includes(key)) && expected.every((key) => Object.hasOwn(value, key));
}
function testKeys(value: Record<string, unknown>) {
  const required = ["libraryId", "content", "solution", "duration", "points", "participationMode", "assets"];
  return required.every((key) => Object.hasOwn(value, key)) && Object.keys(value).every((key) => required.includes(key) || key === "details" || key === "history");
}
function text(value: unknown, limit: number) { return typeof value === "string" && value.length <= limit; }
function editorialId(value:unknown) {
  return typeof value === "string" && /^[a-z][a-z0-9._-]{0,31}:[^\s]{1,160}$/u.test(value);
}
function history(value:unknown, assets:Record<string,unknown>) {
  if (!record(value) || Object.keys(value).some(key=>key!=="entities" && key!=="media")) return false;
  if (value.media !== undefined && (!record(value.media) || !Object.entries(value.media)
      .every(([field,id])=>Object.hasOwn(assets,field) && editorialId(id)))) return false;
  return value.entities === undefined || (Array.isArray(value.entities) && value.entities.length <= 8 &&
    value.entities.every(entity=>record(entity) && Object.keys(entity).every(key=>["kind","id","aliases"].includes(key)) &&
      HISTORY_ENTITY_KINDS.some(kind=>entity.kind===kind) && editorialId(entity.id) &&
      (entity.aliases === undefined || (Array.isArray(entity.aliases) && entity.aliases.length <= 6 &&
        entity.aliases.every(alias=>text(alias,200) && alias.trim())))));
}
function duration(value: unknown) {
  return typeof value === "string" && (value === "" || (/^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value)) && Number(value) <= 1440));
}

export function readImportManifest(value: unknown): ImportManifest | null {
  if (!record(value) || !keys(value, ["schemaVersion", "contest", "pilot", "tests"]) || value.schemaVersion !== 1 || !record(value.contest) || !record(value.pilot) || !Array.isArray(value.tests)) return null;
  const c = value.contest, p = value.pilot;
  if (c.participants !== undefined) {
    const settings = c.participants;
    const flags = ["allowTeamCreation","requireName","showLeaderboard","allowLateJoin"];
    if (!record(settings) || !keys(settings, ["mode","teamSize",...flags]) ||
      typeof settings.mode !== "string" || !["team","individual","oral"].includes(settings.mode) ||
      !(settings.teamSize === null || (typeof settings.teamSize === "number" && [2,3,4,5].includes(settings.teamSize))) ||
      flags.some(key => typeof settings[key] !== "boolean")) return null;
  }
  if (!keys(c, ["name", "subtitle", "surprise", ...(c.participants === undefined ? [] : ["participants"])]) || !text(c.name, 120) || !(c.name as string).trim() || !text(c.subtitle, 200) || typeof c.surprise !== "boolean") return null;
  if (!keys(p, ["question", "answers", "correctOption", "duration", "participationMode"]) || !text(p.question, 500) || !record(p.answers) || !keys(p.answers, ["A", "B", "C", "D"]) || !Object.values(p.answers).every((answer) => text(answer, 500)) || typeof p.correctOption !== "string" || typeof p.participationMode !== "string" || !["A", "B", "C", "D"].includes(String(p.correctOption)) || !duration(p.duration) || !["team", "individual", "oral"].includes(String(p.participationMode))) return null;
  if (value.tests.length < 1 || value.tests.length > 38) return null;
  const ids = new Set<number>();
  let assetCount = 0;
  for (const test of value.tests) {
    if (!record(test) || !testKeys(test) || !Number.isInteger(test.libraryId) || (test.libraryId as number) < 1 || (test.libraryId as number) > 38 || ids.has(test.libraryId as number) || !text(test.content, 16000) || !text(test.solution, 16000) || !duration(test.duration) || !Number.isSafeInteger(test.points) || (test.points as number) < (test.libraryId === 38 ? 0 : 1) || (test.points as number) > 100 || typeof test.participationMode !== "string" || !["team", "individual", "oral", "inherit"].includes(String(test.participationMode)) || !record(test.assets)) return null;
    if (test.details !== undefined) {
      if (!text(test.details, 16000)) return null;
      try { if (!record(JSON.parse(test.details as string))) return null; } catch { return null; }
    }
    if (Object.keys(test.assets).length > 32 || !Object.entries(test.assets).every(([key, id]) => /^[a-zA-Z][a-zA-Z0-9._-]{0,80}$/.test(key) && typeof id === "string" && /^[a-f0-9]{64}$/.test(id))) return null;
    if (test.history !== undefined && !history(test.history,test.assets)) return null;
    assetCount += Object.keys(test.assets).length;
    if (assetCount > 128) return null;
    ids.add(test.libraryId as number);
  }
  return value as ImportManifest;
}
