import type { Timestamp } from "firebase/firestore";
import { projectRound, roundParticipation, readTopTenDescription } from "@/lib/rounds";
import { isAltoElLapizTest, isAlPieDeLaLetraTest, isCinemaTest, isCommonSenseTest, isImageGuessTest, isElPrecioJustoTest, isLaListaTest, isLaUnionTest, isMilOjosTest, isMovieEmojiTest, isOrderingTest, isPasitoAPasitoTest, isSongGuessTest, isWhatNextTest, readPilotSettings, readPlayablePasitoClues, readAltoElLapizPrompt, readAlPieDeLaLetraKaraoke, readLaUnionLabels, readPriceProducts, priceProductCents, priceProductsTotal } from "@/lib/domain";
import type { CinemaClip, MobilePilotResponse, OrderingVideo } from "@/lib/domain";

export type HostTest = {
  id: string;
  name: string;
  mechanicTitle: string;
  type: string;
  mechanicId: import("@/lib/domain").TestMechanicId;
  presentation: import("@/lib/domain").PresentationSettings | null;
  order: number;
  mediaUrl: string;
  mediaName: string;
  mediaType: string;
  description: string;
  duration: string;
  points: number;
  numericScoringVersion?: number;
  potatoRulesVersion?: number;
  content: string;
  solution: string;
  logoMysteryImageUrl: string;
  logoMysteryImageName: string;
  logoSolutionImageUrl: string;
  logoSolutionImageName: string;
  participationMode: string;
  orderingItems: OrderingVideo[];
  whatNextPreviewUrl: string;
  whatNextPreviewName: string;
  whatNextPreviewType: string;
  cinemaItems: CinemaClip[];
};

type Phase = "introduction" | "test" | "answers" | "solution";
type WhatNextStage = "preview" | "question" | "fullVideo";

export function mobilePilotDataForPhase(
  phase: Phase,
  responses: MobilePilotResponse[] = [],
  pilot = readPilotSettings(null),
  deadline?: Timestamp,
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    name: pilot.question,
    pilotOptions: pilot.answers,
    type: "Pregunta piloto",
    points: 0,
    content: "",
    participationMode: pilot.participationMode,
    ...(deadline ? { answerDeadline: deadline } : {}),
    isMobilePilot: true,
  };

  if (phase === "solution") {
    data.solution = pilot.correctOption;
    data.pilotCorrectOption = pilot.correctOption;
    data.pilotResponses = responses;
  }

  return data;
}

export function stagedObservation(test: HostTest) {
  return isMilOjosTest(test.mechanicTitle) && test.mediaUrl.startsWith("/api/import/media?ref=");
}

export function publicTestForPhase(
  test: HostTest,
  phase: Phase,
  whatNextStage: WhatNextStage = "preview",
  karaokeStage = false,
  pasitoClueIndex = 0,
  answerDeadline?: Timestamp,
  observationQuestions = false,
) {
  if (phase === "introduction") return {
    name:test.name, mechanicTitle:test.mechanicTitle, type:test.type, description:test.description,
    mechanicId:test.mechanicId, points:test.points, content:"",
    participationMode:roundParticipation(test.mechanicId,test.participationMode),
    ...(test.presentation ? {presentation:test.presentation} : {}),
  };
  const round = projectRound(test, phase, pasitoClueIndex);
  if (round) return {
    name: test.name, mechanicTitle: test.mechanicTitle, type: test.type,
    description: test.mechanicId === "top_ten" ? readTopTenDescription(test.description) : test.description,
    points: test.points,
    mechanicId: test.mechanicId,
    participationMode: roundParticipation(test.mechanicId, test.participationMode),
    ...(test.presentation ? { presentation: test.presentation } : {}),
    ...(phase === "test" && answerDeadline ? { answerDeadline } : {}),
    ...round,
  };
  const movieEmojiTest = isMovieEmojiTest(test.mechanicTitle);
  const commonSenseImage = isCommonSenseTest(test.mechanicTitle) && test.mediaType.startsWith("image/");
  const orderingTest = isOrderingTest(test.mechanicTitle, test.mechanicId);
  const songGuessTest = isSongGuessTest(test.mechanicTitle, test.mechanicId);
  const altoElLapizTest = isAltoElLapizTest(test.mechanicTitle);
  const laListaTest = isLaListaTest(test.mechanicTitle);
  const whatNextTest = isWhatNextTest(test.mechanicTitle);
  const cinemaTest = isCinemaTest(test.mechanicTitle);
  const milOjosTest = isMilOjosTest(test.mechanicTitle);
  const staged = stagedObservation(test);
  const showingVideo = staged && !observationQuestions && phase !== "solution";
  const alPieTest = isAlPieDeLaLetraTest(test.mechanicTitle);
  const pasitoTest = isPasitoAPasitoTest(test.mechanicTitle);
  const pasitoClue = pasitoTest && phase === "test" ? readPlayablePasitoClues(test.content)[pasitoClueIndex] : undefined;
  const priceTest = isElPrecioJustoTest(test.mechanicTitle);
  const laUnionTest = isLaUnionTest(test.mechanicTitle, test.mechanicId);
  const priceProducts = readPriceProducts(test.content);
  const priceTotal = priceProductsTotal(priceProducts);
  const karaokeAudio = readAlPieDeLaLetraKaraoke(test.content);
  const altoPrompt = readAltoElLapizPrompt(test.content);
  const publicTest = {
    name: test.name,
    mechanicTitle: test.mechanicTitle,
    type: test.type,
    description: test.description,
    points: pasitoTest ? Math.max(1, 4 - pasitoClueIndex) : test.points,
    content: showingVideo || (whatNextTest && phase === "test" && whatNextStage !== "question") ||
      priceTest || alPieTest || laUnionTest
      ? ""
      : pasitoTest
        ? pasitoClue?.kind === "text" ? pasitoClue.text.trim() : ""
        : test.content,
    ...(pasitoTest && phase === "solution" ? { solution: test.solution } : {}),
    participationMode: roundParticipation(test.mechanicId, test.participationMode),
    mechanicId: test.mechanicId,
    ...(test.presentation ? { presentation: test.presentation } : {}),
    isImageGuess: isImageGuessTest(test.mechanicTitle, test.mechanicId),
    isMilOjos: milOjosTest,
    ...(staged ? { observationQuestions: !showingVideo } : {}),
    ...(laUnionTest ? { isLaUnion: true, laUnionLabels: readLaUnionLabels(test.content) } : {}),
    ...(pasitoTest
      ? {
          isPasitoAPasito: true,
          pasitoClueIndex,
          pasitoClueId: String(pasitoClueIndex),
        }
      : {}),
    ...(priceTest && phase !== "answers"
      ? {
          isElPrecioJusto: true,
          priceItems: priceProducts.map(({ mediaUrl, mediaName, price }) => ({
            mediaUrl,
            mediaName,
            ...(phase === "solution" && priceTotal !== null ? { price: priceProductCents(price) / 100 } : {}),
          })),
          ...(phase === "solution" && priceTotal !== null
            ? { priceTotal }
            : {}),
        }
      : {}),
    ...(pasitoClue?.kind === "image" ? {
      mediaUrl: pasitoClue.imageUrl,
      mediaName: pasitoClue.imageAlt.trim() || `Pista visual ${pasitoClueIndex + 1}`,
      mediaType: "image/*",
    } : (
      phase === "answers" || isImageGuessTest(test.mechanicTitle, test.mechanicId) ||
      orderingTest ||
      cinemaTest ||
      (whatNextTest && (phase !== "test" || whatNextStage !== "fullVideo")) ||
      (alPieTest && phase !== "test" && !karaokeStage) ||
      (milOjosTest && (phase !== "test" || (staged && !showingVideo))) ||
      (movieEmojiTest && phase !== "solution") ||
      (commonSenseImage && phase !== "test" && phase !== "solution") ||
      (songGuessTest && phase !== "test")
        ? {}
        : {
            mediaUrl: test.mediaUrl,
            mediaName: commonSenseImage ? "Imagen de la pregunta" : test.mediaName,
            mediaType: test.mediaType,
          }
    )),
    ...(orderingTest && phase === "test"
      ? {
          orderingItems: test.orderingItems.map((item) => ({
            letter: item.letter,
            mediaUrl: item.mediaUrl,
            mediaName: item.mediaName,
            mediaType: item.mediaType,
            label: item.label || "",
          })),
        }
      : orderingTest && phase === "solution"
        ? { orderingItems: test.orderingItems }
      : {}),
    ...(cinemaTest && phase === "test"
      ? {
          cinemaItems: test.cinemaItems.map((item) => ({
            letter: item.letter,
            mediaUrl: item.mediaUrl,
            mediaName: item.mediaName,
            mediaType: item.mediaType,
          })),
        }
      : cinemaTest && phase === "solution"
        ? { cinemaItems: test.cinemaItems }
        : {}),
    ...(altoElLapizTest
      ? {
          isAltoElLapiz: true,
          altoLetter: altoPrompt.letter,
          altoTheme: altoPrompt.theme,
        }
      : {}),
    ...(laListaTest
      ? {
          isLaLista: true,
        }
      : {}),
    ...(phase === "test" && answerDeadline ? { answerDeadline } : {}),
    ...(whatNextTest && phase === "test"
      ? {
          isWhatNext: true,
          whatNextStage,
          whatNextPreviewUrl: whatNextStage === "preview" ? test.whatNextPreviewUrl : "",
          whatNextPreviewName: test.whatNextPreviewName,
          whatNextPreviewType: test.whatNextPreviewType,
        }
      : {}),
    ...(alPieTest
      ? {
          isAlPieDeLaLetra: true,
          karaokeStage,
          ...(karaokeStage
            ? {
                mediaUrl: karaokeAudio.url,
                mediaName: karaokeAudio.name,
                mediaType: karaokeAudio.type,
              }
            : {}),
        }
      : {}),
    logoMysteryImageUrl: phase === "test" ? test.logoMysteryImageUrl : "",
    logoMysteryImageName: phase === "test" ? test.logoMysteryImageName : "",
  };
  return phase === "solution"
    ? {
        ...publicTest,
        solution: test.solution,
        logoSolutionImageUrl: test.logoSolutionImageUrl,
        logoSolutionImageName: test.logoSolutionImageName,
      }
    : publicTest;
}
