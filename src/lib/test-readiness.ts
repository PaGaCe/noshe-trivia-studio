import { isAdvancedRound } from "./advanced-rounds";
import { roundContentError } from "./rounds";
import {
  PASITO_CLUE_LIMIT,
  areDistinctWhatNextOptions,
  hasCompleteLaUnionPairs,
  isAlPieDeLaLetraTest,
  isAltoElLapizTest,
  isAnagramTest,
  isCinemaTest,
  isCompleteLetterSequence,
  isElPrecioJustoTest,
  isGeoGuessrTest,
  isImageGuessTest,
  isLaListaTest,
  isLaUnionTest,
  isMilOjosTest,
  isOrderingTest,
  isPasitoAPasitoTest,
  isSongGuessTest,
  isUnoArribaUnoAbajoTest,
  isWhatNextOption,
  isWhatNextTest,
  priceProductsTotal,
  readAlPieDeLaLetraKaraoke,
  readAltoElLapizPrompt,
  readCinemaItems,
  readGeoGuessrAnswers,
  readLaUnionPairs,
  readMilOjosQuestions,
  readMilOjosSolutions,
  readOrderingItems,
  readPlayablePasitoClues,
  readPriceProducts,
  readWhatNextOptions,
  type CinemaClip,
  type OrderingVideo,
  type TestMechanicId,
} from "./domain";

type ActivatableTest = {
  mechanicTitle: string;
  mechanicId: TestMechanicId;
  content: string;
  solution: string;
  mediaUrl?: string;
  mediaType?: string;
  logoMysteryImageUrl?: string;
  logoSolutionImageUrl?: string;
  orderingItems?: OrderingVideo[];
  cinemaItems?: CinemaClip[];
  whatNextPreviewUrl?: string;
  whatNextPreviewType?: string;
};

export function canActivateTest(test: ActivatableTest) {
  const { mediaUrl = "", mediaType = "", whatNextPreviewType = "" } = test;
  if (roundContentError({ ...test, mediaUrl, mediaType })) return false;
  if (isAdvancedRound(test.mechanicId) || test.mechanicId === "taboo") return true;
  const whatNextOptions = readWhatNextOptions(test.content);
  const altoPrompt = readAltoElLapizPrompt(test.content);
  const karaokeAudio = readAlPieDeLaLetraKaraoke(test.content);
  const milOjosQuestions = readMilOjosQuestions(test.content);
  const milOjosSolutions = readMilOjosSolutions(test.solution);
  const pasitoClues = readPlayablePasitoClues(test.content);
  const geoGuessrAnswers = readGeoGuessrAnswers(test.solution);
  const priceProducts = readPriceProducts(test.content);
  const laUnionPairs = readLaUnionPairs(test.solution);
  return !(
    (isImageGuessTest(test.mechanicTitle, test.mechanicId) &&
      (!test.logoMysteryImageUrl ||
        !test.logoSolutionImageUrl ||
        !test.solution.trim())) ||
    (isOrderingTest(test.mechanicTitle, test.mechanicId) &&
      (readOrderingItems(test.orderingItems).some((item) => !item.mediaUrl) ||
        !isCompleteLetterSequence(test.solution))) ||
    (isSongGuessTest(test.mechanicTitle, test.mechanicId) &&
      (!mediaUrl ||
        !mediaType.startsWith("audio/") ||
        !test.solution.trim())) ||
    (isAlPieDeLaLetraTest(test.mechanicTitle) &&
      (!mediaUrl ||
        !mediaType.startsWith("audio/") ||
        !karaokeAudio.url ||
        !karaokeAudio.type.startsWith("audio/") ||
        !test.solution.trim())) ||
    (isAltoElLapizTest(test.mechanicTitle) && !altoPrompt.theme.trim()) ||
    (isLaListaTest(test.mechanicTitle) && !test.content.trim()) ||
    (isGeoGuessrTest(test.mechanicTitle) &&
      (!mediaUrl ||
        !mediaType.startsWith("image/") ||
        !geoGuessrAnswers.street.trim() ||
        !geoGuessrAnswers.neighborhood.trim())) ||
    (isUnoArribaUnoAbajoTest(test.mechanicTitle) &&
      (!test.content.trim() ||
        !Number.isInteger(Number(test.solution)) ||
        !test.solution.trim())) ||
    (isPasitoAPasitoTest(test.mechanicTitle) &&
      (pasitoClues.length === 0 ||
        pasitoClues.length > PASITO_CLUE_LIMIT ||
        !test.solution.trim())) ||
    (isElPrecioJustoTest(test.mechanicTitle) &&
      priceProductsTotal(priceProducts) === null) ||
    (isLaUnionTest(test.mechanicTitle, test.mechanicId) && !hasCompleteLaUnionPairs(laUnionPairs)) ||
    (isWhatNextTest(test.mechanicTitle) &&
      (!mediaUrl ||
        !mediaType.startsWith("video/") ||
        !test.whatNextPreviewUrl ||
        !whatNextPreviewType.startsWith("video/") ||
        test.whatNextPreviewUrl === test.mediaUrl ||
        !areDistinctWhatNextOptions(whatNextOptions) ||
        !isWhatNextOption(test.solution))) ||
    (isAnagramTest(test.mechanicTitle) &&
      (!test.content.trim() || !test.solution.trim())) ||
    (isCinemaTest(test.mechanicTitle) &&
      readCinemaItems(test.cinemaItems).some((item) => !item.mediaUrl || !item.movieTitle.trim())) ||
    (isMilOjosTest(test.mechanicTitle) &&
      (!mediaUrl ||
        !mediaType.startsWith("video/") ||
        !milOjosQuestions.first.trim() ||
        !milOjosQuestions.second.trim() ||
        !milOjosSolutions.first.trim() ||
        !milOjosSolutions.second.trim()))
  );
}
