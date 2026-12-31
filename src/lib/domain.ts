import { getPresentationScene, isPresentationScene, type PresentationScene } from "./presentation-scenes";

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

export const PRESENTATION_FONTS = [
  { id: "sistema", label: "Original", family: "inherit" },
  { id: "serif", label: "Clásica · Georgia", family: "Georgia, 'Times New Roman', serif" },
  { id: "redondeada", label: "Redondeada · Trebuchet", family: "'Trebuchet MS', Arial, sans-serif" },
  { id: "monoespacio", label: "Máquina de escribir · Courier", family: "'Courier New', Courier, monospace" },
  { id: "impacto", label: "Cartel · Impact", family: "Impact, Haettenschweiler, 'Arial Narrow', sans-serif" },
  { id: "humanista", label: "Humanista · Verdana", family: "Verdana, Geneva, sans-serif" },
  { id: "elegante", label: "Elegante · Palatino", family: "Palatino, 'Palatino Linotype', 'Book Antiqua', serif" },
  { id: "editorial", label: "Editorial · Times", family: "'Times New Roman', Times, serif" },
  { id: "informal", label: "Informal · Comic Sans", family: "'Comic Sans MS', 'Chalkboard SE', cursive" },
  { id: "clasica-sans", label: "Clara · Arial", family: "Arial, Helvetica, sans-serif" },
] as const;
export type PresentationSettings = {
  scene?: PresentationScene | null;
  backgroundColor: string;
  useContestBackground: boolean;
  backgroundGradientColor: string;
  backgroundImageUrl: string;
  animation: "tematica" | "rebote" | "intercambio" | "ninguna";
  soundUrl: string;
  soundMode: "theme" | "silent" | "file";
  font: (typeof PRESENTATION_FONTS)[number]["id"];
  fontSize: number;
  titleColor: string;
};
export function readPresentationSettings(value: unknown): PresentationSettings {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const soundUrl = typeof data.soundUrl === "string" ? data.soundUrl : "";
  const backgroundColor = typeof data.backgroundColor === "string" && /^#[0-9a-f]{6}$/i.test(data.backgroundColor) ? data.backgroundColor : "#173F32";
  return {
    ...(data.scene === null || isPresentationScene(data.scene) ? { scene: data.scene } : {}),
    backgroundColor,
    useContestBackground: typeof data.useContestBackground === "boolean" ? data.useContestBackground : backgroundColor.toUpperCase() === "#173F32",
    backgroundGradientColor: typeof data.backgroundGradientColor === "string" && /^#[0-9a-f]{6}$/i.test(data.backgroundGradientColor) ? data.backgroundGradientColor : "",
    backgroundImageUrl: typeof data.backgroundImageUrl === "string" ? data.backgroundImageUrl : "",
    animation: data.animation === "rebote" || data.animation === "intercambio" || data.animation === "ninguna" ? data.animation : "tematica",
    soundUrl,
    soundMode: data.soundMode === "silent" ? "silent" : data.soundMode === "theme" ? "theme" : soundUrl ? "file" : "theme",
    font: PRESENTATION_FONTS.find((font) => font.id === data.font)?.id || "sistema",
    fontSize: typeof data.fontSize === "number" && Number.isFinite(data.fontSize) ? Math.min(140, Math.max(50, data.fontSize)) : 100,
    titleColor: typeof data.titleColor === "string" && /^#[0-9a-f]{6}$/i.test(data.titleColor) ? data.titleColor : "",
  };
}

export function readTestPresentation(value: unknown, originalTitle: string, mechanicId?: string) {
  const settings = readPresentationSettings(value);
  return { ...settings, scene: getPresentationScene(originalTitle, mechanicId, settings.scene) };
}

export const TEST_MECHANICS = [
  { id: "short_answer", label: "Respuesta corta" },
  { id: "image_guess", label: "Adivinar una imagen" },
  { id: "audio_guess", label: "Adivinar con audio" },
  { id: "multiple_choice", label: "Elegir entre cuatro opciones" },
  { id: "riddle", label: "Adivinanza de texto o imagen" },
  { id: "number", label: "Respuesta numérica exacta" },
  { id: "drawing", label: "Dibujo por turnos" },
  { id: "last_standing", label: "Eliminación por turnos con relojes de equipo" },
  { id: "drawing_telephone", label: "Cadena de dibujos y palabras" },
  { id: "mime", label: "Mímica por turnos" },
  { id: "silhouette", label: "Identificar con dos pistas visuales" },
  { id: "top_ten", label: "Lista de diez respuestas" },
  { id: "ordering", label: "Ordenar respuestas" },
  { id: "matching", label: "Unir respuestas" },
  { id: "taboo", label: "Tabú por turnos" },
  { id: "auction", label: "Subasta por equipos" },
  { id: "hot_potato", label: "Patata caliente por turnos" },
  { id: "connections", label: "Agrupar dieciséis palabras" },
  { id: "secret_code", label: "Resolver un código secreto" },
  { id: "hidden_ad", label: "Identificar un anuncio" },
  { id: "geo_pin", label: "Marcar una ubicación en el mapa" },
  { id: "custom", label: "Mecánica especializada" },
] as const;

export type TestMechanicId = (typeof TEST_MECHANICS)[number]["id"];

export function isTestMechanicId(value: unknown): value is TestMechanicId {
  return TEST_MECHANICS.some((mechanic) => mechanic.id === value);
}

export const MULTIPLE_CHOICE_OPTIONS = ["A", "B", "C", "D"] as const;
export type MultipleChoiceOption = (typeof MULTIPLE_CHOICE_OPTIONS)[number];
export type MultipleChoiceAnswers = Record<MultipleChoiceOption, string>;
export type MultipleChoiceContent = {
  question: string;
  answers: MultipleChoiceAnswers;
  images?: MultipleChoiceAnswers;
};

export function readMultipleChoiceAnswers(value: unknown): MultipleChoiceAnswers {
  const rawAnswers =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  return {
    A: typeof rawAnswers.A === "string" ? rawAnswers.A : "",
    B: typeof rawAnswers.B === "string" ? rawAnswers.B : "",
    C: typeof rawAnswers.C === "string" ? rawAnswers.C : "",
    D: typeof rawAnswers.D === "string" ? rawAnswers.D : "",
  };
}

export function isMultipleChoiceOption(
  value: unknown,
): value is MultipleChoiceOption {
  return MULTIPLE_CHOICE_OPTIONS.some((option) => option === value);
}

export function readMultipleChoiceContent(content: string): MultipleChoiceContent {
  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed !== "object" || parsed === null) {
      return { question: "", answers: { A: "", B: "", C: "", D: "" } };
    }

    const data = parsed as Record<string, unknown>;
    return {
      question: typeof data.question === "string" ? data.question : "",
      answers: readMultipleChoiceAnswers(data.answers),
      images: readMultipleChoiceAnswers(data.images),
    };
  } catch {
    return { question: content, answers: { A: "", B: "", C: "", D: "" } };
  }
}

export function writeMultipleChoiceContent(value: MultipleChoiceContent) {
  return JSON.stringify(value);
}

export const MOBILE_PILOT_TEST_ID = "mobile-answer-pilot";
export const MOBILE_PILOT_QUESTION = "¿Dónde suele dormir Eloy?";
export const MOBILE_PILOT_OPTIONS = ["A", "B", "C", "D"] as const;

export type MobilePilotOption = (typeof MOBILE_PILOT_OPTIONS)[number];

export type PilotSettings = {
  question: string; answers: MultipleChoiceAnswers; correctOption: MobilePilotOption;
  duration: string; participationMode: ParticipationMode;
};
export function readPilotSettings(value: unknown): PilotSettings {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const answers = readMultipleChoiceAnswers(data.answers);
  return {
    question: typeof data.question === "string" && data.question.trim() ? data.question : MOBILE_PILOT_QUESTION,
    answers: { A: answers.A || "A", B: answers.B || "B", C: answers.C || "C", D: answers.D || "D" },
    correctOption: isMobilePilotOption(data.correctOption) ? data.correctOption : "B",
    duration: typeof data.duration === "string" ? data.duration : "",
    participationMode: data.participationMode === "individual" || data.participationMode === "oral" ? data.participationMode : "team",
  };
}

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

export type ImageGuessKind = "logo" | "person" | "image";

export function imageGuessKind(
  name: string,
  mechanicId?: TestMechanicId,
): ImageGuessKind | null {
  if (mechanicId && mechanicId !== "custom") {
    return mechanicId === "image_guess" ? "image" : null;
  }
  const normalizedName = name.trim().toLocaleLowerCase("es");
  if (normalizedName === "tu logo me suena") return "logo";
  if (normalizedName === "tiene los ojos de la madre") return "person";
  return null;
}

export function isImageGuessTest(name: string, mechanicId?: TestMechanicId) {
  return imageGuessKind(name, mechanicId) !== null;
}

export function isMovieEmojiTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "adivina la pelicula" || normalizedName === "emojio enganao";
}

export function usesMoviePoster(name: string) {
  return isMovieEmojiTest(name) || isLaPeruanadaTest(name);
}

export function isLaPeruanadaTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "la peruanada";
}

export function isCommonSenseTest(name: string) {
  const normalizedName = name.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return normalizedName === "de sentido comun";
}

export function isSongGuessTest(name: string, mechanicId?: TestMechanicId) {
  if (mechanicId && mechanicId !== "custom") {
    return mechanicId === "audio_guess";
  }
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?]/g, "")
    .toLowerCase();
  return normalizedName === "como decia" || normalizedName === "batidora musical";
}

export function isAlPieDeLaLetraTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "al pie de la letra";
}

export type AlPieDeLaLetraKaraoke = {
  url: string;
  name: string;
  type: string;
};

export function readAlPieDeLaLetraKaraoke(content: string): AlPieDeLaLetraKaraoke {
  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed !== "object" || parsed === null) {
      return { url: "", name: "", type: "" };
    }
    const data = parsed as Record<string, unknown>;
    return {
      url: typeof data.url === "string" ? data.url : "",
      name: typeof data.name === "string" ? data.name : "",
      type: typeof data.type === "string" ? data.type : "",
    };
  } catch {
    return { url: "", name: "", type: "" };
  }
}

export function writeAlPieDeLaLetraKaraoke(
  audio: AlPieDeLaLetraKaraoke,
) {
  return JSON.stringify(audio);
}

export const ALTO_EL_LAPIZ_LETTERS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
  "N", "Ñ", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z",
] as const;

export type AltoElLapizLetter =
  (typeof ALTO_EL_LAPIZ_LETTERS)[number];

export type AltoElLapizPrompt = {
  letter: AltoElLapizLetter;
  theme: string;
};

export function isAltoElLapizTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "alto el lapiz";
}

export function isLaListaTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "la lista";
}

export function isPasitoAPasitoTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "pasito a pasito";
}

export const PASITO_CLUE_LIMIT = 4;

export type PasitoClue =
  | { kind: "text"; text: string }
  | { kind: "image"; imageUrl: string; imageName: string; imageAlt: string };

export function readPasitoClues(content: string): PasitoClue[] {
  try {
    const saved: unknown = JSON.parse(content);
    if (saved && typeof saved === "object" && "clues" in saved && Array.isArray(saved.clues)) {
      return saved.clues.flatMap((clue: unknown): PasitoClue[] => {
        if (!clue || typeof clue !== "object") return [];
        const data = clue as Record<string, unknown>;
        if (data.kind === "text" && typeof data.text === "string") {
          return [{ kind: "text", text: data.text }];
        }
        if (data.kind === "image" && typeof data.imageUrl === "string") {
          return [{
            kind: "image",
            imageUrl: data.imageUrl.trim(),
            imageName: typeof data.imageName === "string" ? data.imageName : "",
            imageAlt: typeof data.imageAlt === "string" ? data.imageAlt : "",
          }];
        }
        return [];
      });
    }
  } catch {
    // Older rounds store one text clue per line.
  }
  return content
    .split(/\r?\n/)
    .map((clue) => clue.trim())
    .filter(Boolean)
    .map((text) => ({ kind: "text", text }));
}

export function writePasitoClues(clues: PasitoClue[]) {
  return JSON.stringify({ clues });
}

export function readPlayablePasitoClues(content: string) {
  return readPasitoClues(content).filter((clue) => clue.kind === "image" ? clue.imageUrl : clue.text.trim());
}

export function normalizeAltoElLapizAnswer(value: string) {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es");
}

export const WHAT_NEXT_OPTIONS = ["A", "B", "C", "D"] as const;
export type WhatNextOption = (typeof WHAT_NEXT_OPTIONS)[number];
export type WhatNextOptions = Record<WhatNextOption, string>;

export function isWhatNextOption(value: unknown): value is WhatNextOption {
  return value === "A" || value === "B" || value === "C" || value === "D";
}

export function isWhatNextTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?]/g, "")
    .toLowerCase();
  return normalizedName === "que pasara";
}

export const LA_UNION_LETTERS = ["A", "B", "C", "D", "E"] as const;
export const LA_UNION_NUMBERS = ["1", "2", "3", "4", "5"] as const;
export type LaUnionLetter = (typeof LA_UNION_LETTERS)[number];
export type LaUnionNumber = (typeof LA_UNION_NUMBERS)[number];
export type LaUnionPairs = Record<LaUnionLetter, LaUnionNumber | "">;
export type LaUnionLabels = {
  letters: Record<LaUnionLetter, string>;
  numbers: Record<LaUnionNumber, string>;
};

export function defaultLaUnionLabels(): LaUnionLabels {
  return {
    letters: { A: "A", B: "B", C: "C", D: "D", E: "E" },
    numbers: { "1": "1", "2": "2", "3": "3", "4": "4", "5": "5" },
  };
}

export function readLaUnionLabels(content: unknown): LaUnionLabels {
  try {
    const parsed: unknown = typeof content === "string" ? JSON.parse(content) : content;
    if (!parsed || typeof parsed !== "object") return defaultLaUnionLabels();
    const raw = parsed as Record<string, unknown>;
    const letters = raw.letters && typeof raw.letters === "object" ? raw.letters as Record<string, unknown> : {};
    const numbers = raw.numbers && typeof raw.numbers === "object" ? raw.numbers as Record<string, unknown> : {};
    const defaults = defaultLaUnionLabels();
    return {
      letters: Object.fromEntries(LA_UNION_LETTERS.map((key) => [key, typeof letters[key] === "string" ? letters[key] : defaults.letters[key]])) as LaUnionLabels["letters"],
      numbers: Object.fromEntries(LA_UNION_NUMBERS.map((key) => [key, typeof numbers[key] === "string" ? numbers[key] : defaults.numbers[key]])) as LaUnionLabels["numbers"],
    };
  } catch {
    return defaultLaUnionLabels();
  }
}

export function isLaUnionTest(name: string, mechanicId?: TestMechanicId) {
  if (mechanicId && mechanicId !== "custom") {
    return mechanicId === "matching";
  }
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "la union" || normalizedName === "cada oveja con su pareja";
}

export type GeoGuessrAnswers = {
  street: string;
  neighborhood: string;
};

export function isGeoGuessrTest(name: string) {
  return name.trim().toLocaleLowerCase("es") === "geoguessr";
}

export function isUnoArribaUnoAbajoTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "uno arriba uno abajo";
}

export function isNumericAnswerWithinOne(value: string, solution: string) {
  if (!value.trim() || !solution.trim()) return false;
  const answerNumber = Number(value);
  const solutionNumber = Number(solution);
  return (
    Number.isInteger(answerNumber) &&
    Number.isInteger(solutionNumber) &&
    Math.abs(answerNumber - solutionNumber) <= 1
  );
}

export function numericCloseAnswerPoints(value: string, solution: string, points: number, version?: number) {
  if (!isNumericAnswerWithinOne(value, solution)) return 0;
  if (version !== 2) return points;
  return Number(value) === Number(solution) ? 3 : 2;
}

export type PriceProduct = {
  mediaUrl: string;
  mediaName: string;
  price: string;
};
export type PriceImage = Pick<PriceProduct, "mediaUrl" | "mediaName"> & { price?: number };

export function isElPrecioJustoTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "el precio justo";
}

export function readPriceProducts(content: string): PriceProduct[] {
  try {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item): PriceProduct[] => {
      if (typeof item !== "object" || item === null) return [];
      const product = item as Record<string, unknown>;
      return [{
        mediaUrl: typeof product.mediaUrl === "string" ? product.mediaUrl : "",
        mediaName: typeof product.mediaName === "string" ? product.mediaName : "",
        price:
          typeof product.price === "string" || typeof product.price === "number"
            ? String(product.price)
            : "",
      }];
    });
  } catch {
    return [];
  }
}

export function writePriceProducts(products: PriceProduct[]) {
  return JSON.stringify(products);
}

export function readPriceImages(value: unknown): PriceImage[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): PriceImage[] => {
    if (typeof item !== "object" || item === null) return [];
    const image = item as Record<string, unknown>;
    if (typeof image.mediaUrl !== "string" || !image.mediaUrl) return [];
    return [{
      mediaUrl: image.mediaUrl,
      mediaName: typeof image.mediaName === "string" ? image.mediaName : "",
      ...(typeof image.price === "number" && Number.isFinite(image.price) && image.price >= 0 ? { price: image.price } : {}),
    }];
  });
}

export function priceProductCents(price: string) {
  return Math.round(Number(price) * 100);
}

export function priceProductsTotal(products: PriceProduct[]): number | null {
  if (
    products.length === 0 ||
    products.some(
      (product) =>
        !product.mediaUrl ||
        !product.price.trim() ||
        !Number.isFinite(Number(product.price)) ||
        Number(product.price) < 0,
    )
  ) {
    return null;
  }
  const cents = products.reduce(
    (sum, product) => sum + priceProductCents(product.price),
    0,
  );
  return cents / 100;
}

export function closestPriceGuessTeamIds(
  answers: { teamId: string | null; value: string }[],
  total: number,
): string[] {
  const totalCents = Math.round(total * 100);
  const eligible = answers.flatMap((answer) => {
    const guess = Number(answer.value);
    if (!answer.teamId || !answer.value.trim() || !Number.isFinite(guess) || guess < 0) {
      return [];
    }
    const guessCents = Math.round(guess * 100);
    return guessCents <= totalCents
      ? [{ teamId: answer.teamId, guess: guessCents }]
      : [];
  });
  if (eligible.length === 0) return [];
  const winningGuess = Math.max(...eligible.map((answer) => answer.guess));
  return [...new Set(
    eligible
      .filter((answer) => answer.guess === winningGuess)
      .map((answer) => answer.teamId),
  )];
}

export function readGeoGuessrAnswers(value: string): GeoGuessrAnswers {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) {
      return { street: "", neighborhood: "" };
    }
    const answers = parsed as Record<string, unknown>;
    return {
      street: typeof answers.street === "string" ? answers.street : "",
      neighborhood:
        typeof answers.neighborhood === "string" ? answers.neighborhood : "",
    };
  } catch {
    return { street: "", neighborhood: "" };
  }
}

export function writeGeoGuessrAnswers(answers: GeoGuessrAnswers) {
  return JSON.stringify(answers);
}

export function emptyLaUnionPairs(): LaUnionPairs {
  return { A: "", B: "", C: "", D: "", E: "" };
}

export function readLaUnionPairs(value: string): LaUnionPairs {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) {
      return emptyLaUnionPairs();
    }
    const data = parsed as Record<string, unknown>;
    return {
      A: LA_UNION_NUMBERS.find((number) => number === data.A) || "",
      B: LA_UNION_NUMBERS.find((number) => number === data.B) || "",
      C: LA_UNION_NUMBERS.find((number) => number === data.C) || "",
      D: LA_UNION_NUMBERS.find((number) => number === data.D) || "",
      E: LA_UNION_NUMBERS.find((number) => number === data.E) || "",
    };
  } catch {
    return emptyLaUnionPairs();
  }
}

export function writeLaUnionPairs(pairs: LaUnionPairs) {
  return JSON.stringify(pairs);
}

export function hasCompleteLaUnionPairs(pairs: LaUnionPairs) {
  const numbers = LA_UNION_LETTERS.map((letter) => pairs[letter]);
  return (
    numbers.every((number) => number !== "") &&
    new Set(numbers).size === LA_UNION_NUMBERS.length
  );
}

export type MilOjosQuestions = {
  first: string;
  second: string;
};

export type MilOjosAnswers = MilOjosQuestions;

function readMilOjosPair(value: string): MilOjosQuestions {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) {
      return { first: "", second: "" };
    }
    const data = parsed as Record<string, unknown>;
    return {
      first: typeof data.first === "string" ? data.first : "",
      second: typeof data.second === "string" ? data.second : "",
    };
  } catch {
    return { first: "", second: "" };
  }
}

export function isMilOjosTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "mil ojos quiero";
}

export function readMilOjosQuestions(content: string): MilOjosQuestions {
  return readMilOjosPair(content);
}

export function writeMilOjosQuestions(questions: MilOjosQuestions) {
  return JSON.stringify(questions);
}

export function readMilOjosSolutions(solution: string): MilOjosAnswers {
  return readMilOjosPair(solution);
}

export function writeMilOjosSolutions(answers: MilOjosAnswers) {
  return JSON.stringify(answers);
}

export function readMilOjosResponse(value: string): MilOjosAnswers {
  return readMilOjosPair(value);
}

export function writeMilOjosResponse(answers: MilOjosAnswers) {
  return JSON.stringify(answers);
}

export function isAnagramTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "la palabreja";
}

export function readWhatNextOptions(content: string): WhatNextOptions {
  const emptyOptions: WhatNextOptions = { A: "", B: "", C: "", D: "" };
  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed !== "object" || parsed === null) return emptyOptions;
    const data = parsed as Record<string, unknown>;
    return {
      A: typeof data.A === "string" ? data.A : "",
      B: typeof data.B === "string" ? data.B : "",
      C: typeof data.C === "string" ? data.C : "",
      D: typeof data.D === "string" ? data.D : "",
    };
  } catch {
    return emptyOptions;
  }
}

export function areDistinctWhatNextOptions(options: WhatNextOptions) {
  const normalizedOptions = WHAT_NEXT_OPTIONS.map((letter) =>
    options[letter]
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es"),
  );
  return normalizedOptions.every((option) => option.length > 0)
    && new Set(normalizedOptions).size === WHAT_NEXT_OPTIONS.length;
}

export function writeWhatNextOptions(options: WhatNextOptions) {
  return JSON.stringify(options);
}

export function readAltoElLapizPrompt(content: string): AltoElLapizPrompt {
  const [rawLetter, ...themeLines] = content.split(/\r?\n/);
  const normalizedLetter = rawLetter.trim().toLocaleUpperCase("es");
  return {
    letter:
      ALTO_EL_LAPIZ_LETTERS.find(
        (candidate) => candidate === normalizedLetter,
      ) || "A",
    // Keep trailing spaces while the Studio input is controlled; trimming here
    // makes it impossible to type a space between words.
    theme: themeLines.join("\n"),
  };
}

export function writeAltoElLapizPrompt(
  letter: AltoElLapizLetter,
  theme: string,
) {
  return `${letter}\n${theme}`;
}

export function readTimestampMillis(value: unknown): number {
  if (
    typeof value === "object" &&
    value !== null &&
    "toMillis" in value &&
    typeof value.toMillis === "function"
  ) {
    const millis = value.toMillis();
    return Number.isFinite(millis) ? millis : 0;
  }
  return 0;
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
  year: string;
  label?: string;
};

export function isOrderingTest(name: string, mechanicId?: TestMechanicId) {
  if (mechanicId && mechanicId !== "custom") {
    return mechanicId === "ordering";
  }
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "el orden de los factores";
}

export const CINEMA_LETTERS = ["A", "B", "C", "D", "E", "F", "G"] as const;
export const CINEMA_CLIP_DURATION_MS = 20_000;
export type CinemaLetter = (typeof CINEMA_LETTERS)[number];

export function isCinemaTest(name: string) {
  const normalizedName = name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return normalizedName === "cinefilos";
}

export function readTestMechanicId(
  value: unknown,
  name: string,
): TestMechanicId {
  if (isTestMechanicId(value)) return value;
  if (isImageGuessTest(name)) return "image_guess";
  if (isSongGuessTest(name)) return "audio_guess";
  if (isOrderingTest(name)) return "ordering";
  if (isLaUnionTest(name)) return "matching";
  if (
    isMovieEmojiTest(name) ||
    isLaPeruanadaTest(name) ||
    isAlPieDeLaLetraTest(name) ||
    isAltoElLapizTest(name) ||
    isLaListaTest(name) ||
    isPasitoAPasitoTest(name) ||
    isWhatNextTest(name) ||
    isGeoGuessrTest(name) ||
    isUnoArribaUnoAbajoTest(name) ||
    isElPrecioJustoTest(name) ||
    isMilOjosTest(name) ||
    isAnagramTest(name) ||
    isWordChainTest(name) ||
    isCinemaTest(name)
  ) {
    return "custom";
  }
  return "short_answer";
}

export type CinemaClip = {
  letter: CinemaLetter;
  mediaUrl: string;
  mediaName: string;
  mediaType: string;
  movieTitle: string;
};

export type CinemaResponse = Partial<Record<CinemaLetter, string>>;

export function emptyCinemaItems(): CinemaClip[] {
  return CINEMA_LETTERS.map((letter) => ({
    letter,
    mediaUrl: "",
    mediaName: "",
    mediaType: "",
    movieTitle: "",
  }));
}

export function readCinemaItems(value: unknown): CinemaClip[] {
  if (!Array.isArray(value)) return emptyCinemaItems();
  const items = value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null,
  );
  return CINEMA_LETTERS.map((letter) => {
    const item = items.find((entry) => entry.letter === letter);
    return {
      letter,
      mediaUrl: typeof item?.mediaUrl === "string" ? item.mediaUrl : "",
      mediaName: typeof item?.mediaName === "string" ? item.mediaName : "",
      mediaType: typeof item?.mediaType === "string" ? item.mediaType : "",
      movieTitle: typeof item?.movieTitle === "string" ? item.movieTitle : "",
    };
  });
}

export function readCinemaResponse(value: string): CinemaResponse {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) return {};
    const data = parsed as Record<string, unknown>;
    const response: CinemaResponse = {};
    CINEMA_LETTERS.forEach((letter) => {
      if (typeof data[letter] === "string") {
        response[letter] = data[letter];
      }
    });
    return response;
  } catch {
    return {};
  }
}

export function writeCinemaResponse(response: CinemaResponse) {
  return JSON.stringify(Object.fromEntries(CINEMA_LETTERS.map(letter => [letter, response[letter]?.trim() ?? ""])));
}

export function readCinemaCorrectLetters(value: unknown): CinemaLetter[] {
  if (!Array.isArray(value)) return [];
  return CINEMA_LETTERS.filter((letter) => value.includes(letter));
}

export function cinemaAwardedPoints(correctCount: number) {
  const boundedCorrectCount = Math.min(
    CINEMA_LETTERS.length,
    Math.max(0, correctCount),
  );
  const netCorrect = boundedCorrectCount - (CINEMA_LETTERS.length - boundedCorrectCount);
  if (netCorrect >= 7) return 3;
  if (netCorrect >= 4) return 2;
  if (netCorrect >= 2) return 1;
  return 0;
}

export function emptyOrderingItems(): OrderingVideo[] {
  return orderingLetters.map((letter) => ({
    letter,
    mediaUrl: "",
    mediaName: "",
    mediaType: "",
    year: "",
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
      year: typeof item?.year === "string" ? item.year : "",
      label: typeof item?.label === "string" ? item.label : "",
    };
  });
}

export function readLetterSequence(value: string) {
  const parsedLetters = [...new Set(value.toUpperCase().match(/[A-E]/g) || [])];
  return parsedLetters.filter(
    (letter): letter is (typeof orderingLetters)[number] =>
      orderingLetters.some((candidate) => candidate === letter),
  ).slice(0, 5);
}

export function isCompleteLetterSequence(value: string) {
  const letters = value.toUpperCase().match(/[A-E]/g) || [];
  return letters.length === 5 && new Set(letters).size === 5;
}

export function readTestPoints(value: unknown, minimum = 1) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum
    ? value
    : minimum;
}

export function defaultImageGuessPrompt(
  name: string,
  mechanicId?: TestMechanicId,
) {
  const kind = imageGuessKind(name, mechanicId);
  return kind === "logo"
    ? "¿Qué marca es?"
    : kind === "person"
      ? "¿Quién es esta persona?"
      : "¿Qué aparece en la imagen?";
}

export type FirestoreDate = string;

export type ContestDocument = {
  id: string;
  ownerId: string;
  name: string;
  subtitle: string;
  description?: string;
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
  contestName?: string;
  contestSubtitle?: string;
  contestTestCount?: number;
  openingScreen?: import("./contest-opening").OpeningScreen;
  hostId: string;
  accessCode: string;
  status: SessionStatus;
  activeTestId: string | null;
  activePhase: LivePhase | null;
  testProgress?: import("./contest-progress").ContestTestProgress | null;
  intermissionNextTestId?: string | null;
  intermissionShown?: boolean;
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
