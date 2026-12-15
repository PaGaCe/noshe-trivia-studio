import type { LaUnionLabels, MultipleChoiceAnswers, orderingLetters } from "@/lib/domain";

export const generatorSection = "Concursos autónomos guardados";
export const mechanics = {
  multiple_choice: "Elegir entre cuatro opciones",
  number: "Respuesta numérica exacta",
  secret_code: "El código secreto",
  matching: "La unión",
  ordering: "Ordenar respuestas",
  short_answer: "Respuesta corta",
  riddle: "Adivinanza de texto",
  top_ten: "Top 10",
  connections: "La conexión oculta",
  silhouette: "Identificar con dos pistas visuales",
  image_guess: "Adivinar una imagen",
  audio_guess: "Adivinar con audio",
  what_next: "¿Qué pasará?",
} as const;
export type Mechanic = keyof typeof mechanics;
export const factTopics = { astronomy: "Astronomía", science: "Ciencia y medidas" } as const;
export type FactTopic = keyof typeof factTopics;
export type Source = {
  name: string;
  url: string;
  referenceDate?: string;
  author?: string;
  license?: { name: string; url: string };
};
export const formats = ["text", "image", "audio", "video"] as const;
export const difficulties = ["easy", "medium", "hard"] as const;
export const personalities = ["Gamberra", "Televisiva", "Andaluza", "Andaluza y gamberra", "Épica", "Formal"] as const;
export type Format = typeof formats[number];
export type Difficulty = typeof difficulties[number];

export type Settings = {
  name: string;
  minutes: number;
  theme: string;
  audience: string;
  contentTopics?: FactTopic[];
  reuseQuestions?: boolean;
  difficulties: Record<Difficulty, number>;
  formats: Record<Format, number>;
  required: Mechanic[];
  excluded: Mechanic[];
  breaks: number;
  points: number;
  participation: "alternating" | "team" | "individual";
  provider: "local" | "ai";
  requestLimit: number;
  voice: boolean;
  personality: typeof personalities[number];
  rate: number;
  volume: number;
  voiceName: string;
  subtitles: boolean;
};

export const defaults: Settings = {
  name: "", minutes: 90, theme: "Variada", audience: "Amigos",
  difficulties: { easy: 9, medium: 15, hard: 6 },
  formats: { text: 12, image: 10, audio: 4, video: 4 },
  contentTopics: ["astronomy", "science"], reuseQuestions: false,
  required: [], excluded: [], breaks: 1, points: 2, participation: "alternating",
  provider: "local", requestLimit: 2, voice: true, personality: "Gamberra",
  rate: 1, volume: 0.85, voiceName: "", subtitles: true,
};

export type Resource = { kind: Exclude<Format, "text">; elements: number[] };
export type PublicRound = {
  question: string;
  options?: MultipleChoiceAnswers;
  resource?: Resource;
  clues?: string[];
  connections?: string[];
  matching?: LaUnionLabels;
  ordering?: Record<typeof orderingLetters[number], string>;
};
export type VideoSegment = "preview" | "reveal";
type VideoClip = { mp4: string; durationMs: number; width: number; height: number };
export type Photo = { url: string; width: number; height: number };
export type VisualClues = { silhouetteUrl: string; blurredUrl: string; solutionUrl: string };
export type Round = {
  mechanic: Mechanic;
  participation: "team" | "individual";
  difficulty?: Difficulty;
  pilot?: true;
  duration: number;
  points: number;
  public: PublicRound;
  solution: string;
  explanation: string;
  factId?: string;
  visual?: VisualClues;
  photo?: Photo;
  audio?: { mp3: string; durationMs: number };
  video?: Record<VideoSegment, VideoClip>;
  aliases?: string[];
  source?: Source;
};

export type JobSummary = {
  id: string;
  name: string;
  total: number;
  generated: number;
  resources: number;
  documented: number;
  estimatedSeconds: number;
  status: "pending" | "running" | "completed" | "retry" | "cancelled" | "deleting";
  issue?: string;
  canResume: boolean;
};

export type Phase = "waiting" | "welcome" | "intro" | "preview" | "play" | "solution" | "break" | "finished";
export type Standing = { name: string; points: number };
export type Game = {
  name: string;
  phase: Phase;
  index: number;
  total: number;
  deadline: number;
  startedAt?: number;
  pausedAt?: number | null;
  pausedMs: number | null;
  revision: number;
  standings: Standing[];
  voice: Pick<Settings, "voice" | "personality" | "rate" | "volume" | "voiceName" | "subtitles">;
  mechanic?: Mechanic;
  participation?: Round["participation"];
  round?: PublicRound;
  solution?: string;
  explanation?: string;
  source?: Source;
  visual?: { url: string; clue: 0 | 1 | null; points: number };
  photo?: Photo;
  recording?: { durationMs: number };
  video?: { segment: VideoSegment; durationMs: number; width: number; height: number };
  connectionGroups?: { label: string; words: string[] }[];
  connectionResults?: { name: string; points: number; detail: string }[];
  topTenResults?: { name: string; hits: number; points: number }[];
  narration?: string;
};

export const totalRounds = (settings: Settings) => Object.values(settings.formats).reduce((a, b) => a + b, 0);
export const WELCOME_SECONDS = 20;
export const INTRO_SECONDS = 16;
export const SOLUTION_SECONDS = 18;
export const BREAK_SECONDS = 120;
export const EXTENDED_PLAY_SECONDS = 120;
export const extendedMechanics = ["top_ten", "connections"] as const;

export function needsExtendedPlay(mechanic: Mechanic) {
  return extendedMechanics.some(id => mechanic === id);
}
export function requiredMediaFormat(mechanic: Mechanic): Exclude<Format, "text"> | null {
  if (mechanic === "silhouette" || mechanic === "image_guess") return "image";
  if (mechanic === "audio_guess") return "audio";
  if (mechanic === "what_next") return "video";
  return null;
}

export function isOptInMechanic(mechanic: Mechanic) {
  return needsExtendedPlay(mechanic) || requiredMediaFormat(mechanic) !== null;
}

export function multipleChoiceFormats(settings: Settings) {
  return settings.formats.image + settings.formats.audio + settings.formats.video - settings.required.filter(requiredMediaFormat).length;
}

export const MIN_PLAY_SECONDS = 30;

export function settingsError(settings: Settings) {
  const count = totalRounds(settings);
  const numbers = [...Object.values(settings.difficulties), ...Object.values(settings.formats)];
  if (!settings.name.trim()) return "Escribe un nombre para el concurso.";
  if (numbers.some(value => !Number.isInteger(value) || value < 0 || value > 40) || count < 1 || count > 40)
    return "Configura entre 1 y 40 pruebas.";
  if (Object.values(settings.difficulties).reduce((a, b) => a + b, 0) !== count)
    return "Las distribuciones de dificultad y formato deben sumar lo mismo.";
  if (settings.required.some(id => settings.excluded.includes(id))) return "Cada mecánica debe ser obligatoria, opcional o excluida.";
  if (settings.formats.image < settings.required.filter(id => requiredMediaFormat(id) === "image").length)
    return "Reserva una prueba de imágenes para cada mecánica de imagen obligatoria.";
  if (settings.required.includes("audio_guess") && !settings.formats.audio)
    return "Reserva una prueba de audio para identificar el sonido.";
  if (settings.required.includes("what_next") && !settings.formats.video)
    return "Reserva una prueba de vídeo para ¿Qué pasará?";
  const choiceFormats = multipleChoiceFormats(settings);
  const requiredText = settings.required.filter(id => !requiredMediaFormat(id) && (id !== "multiple_choice" || choiceFormats === 0)).length;
  if (settings.formats.text < requiredText)
    return "Reserva al menos una prueba de texto para cada mecánica obligatoria de texto.";
  if (settings.excluded.includes("multiple_choice") && choiceFormats > 0)
    return "Las pruebas multimedia necesitan la mecánica de cuatro opciones.";
  const textMechanics = (Object.keys(mechanics) as Mechanic[]).filter(id =>
    !requiredMediaFormat(id) && !settings.excluded.includes(id) && (!needsExtendedPlay(id) || settings.required.includes(id)));
  if (settings.formats.text > 0 && !textMechanics.length) return "Selecciona alguna mecánica de texto.";
  if (settings.required.includes("top_ten") && !settings.contentTopics?.includes("science"))
    return "Activa Ciencia y medidas para incluir el Top 10 documentado.";
  if (textMechanics.every(needsExtendedPlay) && settings.formats.text > textMechanics.length)
    return "Activa otra mecánica para completar las pruebas de texto. Top 10 y La conexión oculta se programan una vez cada una.";
  const seconds = settings.minutes * 60 - WELCOME_SECONDS - settings.breaks * BREAK_SECONDS
    - count * (INTRO_SECONDS + SOLUTION_SECONDS);
  const extendedCount = settings.required.filter(needsExtendedPlay).length;
  const minimum = count * MIN_PLAY_SECONDS + extendedCount * (EXTENDED_PLAY_SECONDS - MIN_PLAY_SECONDS);
  if (!Number.isInteger(settings.minutes) || settings.minutes > 180 || seconds < minimum)
    return "Aumenta la duración o reduce el número de pruebas o descansos.";
  if (settings.breaks >= count) return "Debe haber más pruebas que descansos.";
  return "";
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
