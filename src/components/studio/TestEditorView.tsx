import { testParticipationOptions } from "./data";
import { TestPresentationTitle } from "@/components/TestPresentationTitle";
import { contrastInk, presentationBackdrop, presentationBackgroundImage } from "@/lib/contest-look";
import { PresentationScenery } from "@/components/PresentationScenery";
import { PresentationPlayback } from "@/components/PresentationPlayback";
import { getPresentationScene, isPresentationScene } from "@/lib/presentation-scenes";
import { initialTests, readMechanicTitle } from "./data";
import { AdvancedRoundEditor } from "./AdvancedRoundEditor";
import { isAdvancedRound } from "@/lib/advanced-rounds";
import { isPerformanceRound, TOP_TEN_FULL_POINTS, TOP_TEN_INSTRUCTIONS, TOP_TEN_ROUND_MS } from "@/lib/rounds";
import { SilhouetteEditor } from "./SilhouetteEditor";
import { MediaField } from "./MediaField";
import { PasitoCluesEditor } from "./PasitoCluesEditor";
import { useState } from "react";
import type { User } from "firebase/auth";
import { contestRequest } from "@/lib/contest-generator/client";

const CATALOG_GENERATOR_IDS = new Set([1, 3, 4, 7, 9, 11, 12, 13, 15, 17, 19, 20, 22, 24, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]);
import type { PresentationSettings } from "@/lib/domain";
import {
  ALTO_EL_LAPIZ_LETTERS,
  LA_UNION_LETTERS,
  LA_UNION_NUMBERS,
  MULTIPLE_CHOICE_OPTIONS,
  TEST_MECHANICS,
  PRESENTATION_FONTS,
  WHAT_NEXT_OPTIONS,
  areDistinctWhatNextOptions,
  defaultImageGuessPrompt,
  imageGuessKind,
  isGeoGuessrTest,
  isAlPieDeLaLetraTest,
  isAltoElLapizTest,
  isAnagramTest,
  isCinemaTest,
  isCommonSenseTest,
  isImageGuessTest,
  isTestMechanicId,
  isLaPeruanadaTest,
  isLaListaTest,
  isLaUnionTest,
  isMilOjosTest,
  isMovieEmojiTest,
  isOrderingTest,
  isPasitoAPasitoTest,
  isSongGuessTest,
  isElPrecioJustoTest,
  isUnoArribaUnoAbajoTest,
  isWhatNextTest,
  isWordChainTest,
  readAltoElLapizPrompt,
  readAlPieDeLaLetraKaraoke,
  readMilOjosQuestions,
  readMilOjosSolutions,
  readLaUnionPairs,
  readLaUnionLabels,
  readGeoGuessrAnswers,
  readPriceProducts,
  priceProductsTotal,
  readWhatNextOptions,
  readMultipleChoiceContent,
  readWordChainWords,
  singleWord,
  writeMilOjosQuestions,
  writeMilOjosSolutions,
  writeLaUnionPairs,
  writeGeoGuessrAnswers,
  writePriceProducts,
  writeAltoElLapizPrompt,
  writeAlPieDeLaLetraKaraoke,
  writeWhatNextOptions,
  writeMultipleChoiceContent,
  writeWordChainWords,
} from "@/lib/domain";
import type {
  CinemaClip,
  OrderingVideo,
  PriceProduct,
  TestMechanicId,
} from "@/lib/domain";
import type { MediaAsset, Test, TestParticipationMode, UploadMedia } from "./types";

type TestEditorViewProps = {
  user: User | null;
  selectedTest?: Test;
  testNumber: number;
  saving: boolean;
  uploadingMedia: boolean;
  testTab: string;
  editingTestName: string;
  editingTestMechanicId: TestMechanicId;
  editingTestDescription: string;
  editingTestDuration: string;
  editingTestPoints: string;
  editingTestContent: string;
  editingTestSolution: string;
  editingTestParticipationMode: TestParticipationMode;
  editingPresentation: PresentationSettings;
  presentationAccentColor: string;
  presentationContestColor: string;
  presentationMotionEnabled: boolean;
  onEditingPresentationChange: (value: PresentationSettings) => void;
  editingTestMediaUrl: string;
  editingTestMediaName: string;
  editingTestMediaType: string;
  editingWhatNextPreviewUrl: string;
  editingWhatNextPreviewName: string;
  editingLogoMysteryImageUrl: string;
  editingLogoMysteryImageName: string;
  editingLogoSolutionImageUrl: string;
  editingLogoSolutionImageName: string;
  editingOrderingItems: OrderingVideo[];
  editingCinemaItems: CinemaClip[];
  mediaAssets: MediaAsset[];
  onTestTabChange: (tab: string) => void;
  onEditingTestNameChange: (value: string) => void;
  onEditingTestMechanicIdChange: (value: TestMechanicId) => void;
  onEditingTestDescriptionChange: (value: string) => void;
  onEditingTestDurationChange: (value: string) => void;
  onEditingTestPointsChange: (value: string) => void;
  onEditingTestContentChange: (value: string) => void;
  onEditingTestSolutionChange: (value: string) => void;
  onEditingTestParticipationModeChange: (
    value: TestParticipationMode,
  ) => void;
  onEditingTestMediaChange: (asset: MediaAsset | null) => void;
  onEditingWhatNextPreviewChange: (asset: MediaAsset | null) => void;
  onEditingLogoMysteryImageChange: (asset: MediaAsset | null) => void;
  onEditingLogoSolutionImageChange: (asset: MediaAsset | null) => void;
  onEditingOrderingItemsChange: (items: OrderingVideo[]) => void;
  onEditingCinemaItemsChange: (items: CinemaClip[]) => void;
  onUploadMedia: UploadMedia;
  onBack: () => void;
  onSave: () => void;
  onDiscard: () => void;
};

function PriceProductsEditor({
  products,
  mediaAssets,
  total,
  onChange,
  onUploadMedia,
  uploadingMedia,
}: {
  products: PriceProduct[];
  mediaAssets: MediaAsset[];
  total: number | null;
  onChange: (products: PriceProduct[]) => void;
  onUploadMedia: UploadMedia;
  uploadingMedia: boolean;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-[#829487]">
        Elige imágenes de productos y configura sus precios. Los importes no se mostrarán hasta revelar la solución.
      </p>
      {products.map((product, index) => (
        <div key={index} className="grid items-start gap-2 rounded-xl border border-[#173F32]/10 bg-white/70 p-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
          <MediaField label={`Imagen del producto ${index + 1}`}
            value={product.mediaUrl}
            savedName={product.mediaName}
            kind="image"
            assets={mediaAssets}
            onUpload={onUploadMedia}
            onChange={(asset) => {
              onChange(
                products.map((current, currentIndex) =>
                  currentIndex === index
                    ? {
                        ...current,
                        mediaUrl: asset?.url || "",
                        mediaName: asset?.name || "",
                      }
                    : current,
                ),
              );
            }}
          />
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={product.price}
            onChange={(event) =>
              onChange(
                products.map((current, currentIndex) =>
                  currentIndex === index
                    ? { ...current, price: event.target.value }
                    : current,
                ),
              )
            }
            placeholder="Precio (€)"
            aria-label={`Precio del producto ${index + 1}`}
            className="rounded-lg border p-2 text-sm"
          />
          <button
            type="button"
            disabled={uploadingMedia}
            onClick={() =>
              onChange(products.filter((_, currentIndex) => currentIndex !== index))
            }
            className="rounded-lg px-3 py-2 text-xs font-bold text-[#9B4E3D] disabled:opacity-40"
          >
            Quitar
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={uploadingMedia}
          onClick={() =>
            onChange([
              ...products,
              { mediaUrl: "", mediaName: "", price: "" },
            ])
          }
          className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40"
        >
          + Añadir producto
        </button>
        <p className="text-sm font-black text-[#173F32]">
          Total: {total === null
            ? "Completa imágenes y precios"
            : new Intl.NumberFormat("es-ES", {
                style: "currency",
                currency: "EUR",
              }).format(total)}
        </p>
      </div>
    </div>
  );
}

export function TestEditorView({
  user,
  selectedTest,
  testNumber,
  saving,
  uploadingMedia,
  testTab,
  editingTestName,
  editingTestMechanicId,
  editingTestDescription,
  editingTestDuration,
  editingTestPoints,
  editingTestContent,
  editingTestSolution,
  editingTestParticipationMode,
  editingPresentation,
  presentationAccentColor,
  presentationContestColor,
  presentationMotionEnabled,
  onEditingPresentationChange,
  editingTestMediaUrl,
  editingTestMediaName,
  editingTestMediaType,
  editingWhatNextPreviewUrl,
  editingWhatNextPreviewName,
  editingLogoMysteryImageUrl,
  editingLogoMysteryImageName,
  editingLogoSolutionImageUrl,
  editingLogoSolutionImageName,
  editingOrderingItems,
  editingCinemaItems,
  mediaAssets,
  onTestTabChange,
  onEditingTestNameChange,
  onEditingTestMechanicIdChange,
  onEditingTestDescriptionChange,
  onEditingTestDurationChange,
  onEditingTestPointsChange,
  onEditingTestContentChange,
  onEditingTestSolutionChange,
  onEditingTestParticipationModeChange,
  onEditingTestMediaChange,
  onEditingWhatNextPreviewChange,
  onEditingLogoMysteryImageChange,
  onEditingLogoSolutionImageChange,
  onEditingOrderingItemsChange,
  onEditingCinemaItemsChange,
  onUploadMedia,
  onBack,
  onSave,
  onDiscard,
}: TestEditorViewProps) {
  const [presentationReplay, setPresentationReplay] = useState(0);
  const [generatingCatalog, setGeneratingCatalog] = useState(false);
  const [catalogDifficulty, setCatalogDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [catalogMessage, setCatalogMessage] = useState("");
  const mechanicTitle = selectedTest ? readMechanicTitle(selectedTest.mechanicTitle, selectedTest.name, selectedTest.libraryId) : editingTestName;
  const previewBackground = presentationBackdrop(presentationContestColor, editingPresentation);
  const previewInk = editingPresentation.backgroundImageUrl ? "#FFFFFF" : contrastInk(previewBackground);
  const previewAnimation = presentationMotionEnabled && editingPresentation.animation !== "ninguna";
  const imageGuess = imageGuessKind(mechanicTitle, editingTestMechanicId);
  const movieEmoji = isMovieEmojiTest(mechanicTitle);
  const laPeruanada = isLaPeruanadaTest(mechanicTitle);
  const laLista = isLaListaTest(mechanicTitle);
  const laUnion = isLaUnionTest(mechanicTitle, editingTestMechanicId);
  const catalogLibraryId = selectedTest?.libraryId != null && CATALOG_GENERATOR_IDS.has(selectedTest.libraryId)
    ? selectedTest.libraryId : null;
  const pasitoAPasito = isPasitoAPasitoTest(mechanicTitle);
  const mapRound = editingTestMechanicId === "geo_pin";
  const advertRound = editingTestMechanicId === "hidden_ad";
  const advanced = isAdvancedRound(editingTestMechanicId) || editingTestMechanicId === "taboo";
  const geoGuessr = !advanced && isGeoGuessrTest(mechanicTitle);
  const unoArribaUnoAbajo = isUnoArribaUnoAbajoTest(mechanicTitle);
  const elPrecioJusto = isElPrecioJustoTest(mechanicTitle);
  const milOjos = isMilOjosTest(mechanicTitle);
  const wordChain = isWordChainTest(mechanicTitle);
  const orderingTest = isOrderingTest(mechanicTitle, editingTestMechanicId);
  const altoElLapiz = isAltoElLapizTest(mechanicTitle);
  const anagram = isAnagramTest(mechanicTitle);
  const cinemaTest = isCinemaTest(mechanicTitle);
  const songGuess = isSongGuessTest(mechanicTitle, editingTestMechanicId);
  const multipleChoice =
    editingTestMechanicId === "multiple_choice";
  const performance = isPerformanceRound(editingTestMechanicId);
  const riddle = editingTestMechanicId === "riddle";
  const commonSense = isCommonSenseTest(mechanicTitle) &&
    (editingTestMechanicId === "short_answer" || editingTestMechanicId === "custom");
  const mathRound = editingTestMechanicId === "number";
  const silhouette = editingTestMechanicId === "silhouette";
  const topTen = editingTestMechanicId === "top_ten";
  const alPieDeLaLetra = isAlPieDeLaLetraTest(mechanicTitle);
  const whatNext = isWhatNextTest(mechanicTitle);
  const chainWords = readWordChainWords(editingTestContent);
  const altoPrompt = readAltoElLapizPrompt(editingTestContent);
  const whatNextOptions = readWhatNextOptions(editingTestContent);
  const multipleChoiceContent =
    readMultipleChoiceContent(editingTestContent);
  const milOjosQuestions = readMilOjosQuestions(editingTestContent);
  const milOjosSolutions = readMilOjosSolutions(editingTestSolution);
  const laUnionPairs = readLaUnionPairs(editingTestSolution);
  const laUnionLabels = readLaUnionLabels(editingTestContent);
  async function fillCatalogTest() {
    if (!user || user.isAnonymous || generatingCatalog || catalogLibraryId === null) return;
    const usesLogoBank = catalogLibraryId === 1 || catalogLibraryId === 2;
    const hasExistingContent = editingTestSolution.trim() || (editingTestContent.trim() && editingTestContent !== selectedTest?.content)
      || (usesLogoBank && (editingLogoMysteryImageUrl || editingLogoSolutionImageUrl));
    if (hasExistingContent && !window.confirm(usesLogoBank
      ? "¿Sustituir las dos imágenes y la solución actuales por una pareja del banco?"
      : "¿Sustituir el contenido y la solución actuales de esta prueba?")) return;
    setGeneratingCatalog(true);
    setCatalogMessage("");
    try {
      const generated = await contestRequest<{
        content: string; solution: string; logoImages?: { mystery: MediaAsset; solution: MediaAsset };
      }>(
        user, "/api/generador/plantilla",
        { libraryId: catalogLibraryId, difficulty: catalogDifficulty, seed: crypto.randomUUID() },
      );
      if (usesLogoBank && !generated.logoImages) throw new Error("No se pudieron cargar las dos imágenes.");
      onEditingTestContentChange(generated.content);
      onEditingTestSolutionChange(generated.solution);
      if (generated.logoImages) {
        onEditingLogoMysteryImageChange(generated.logoImages.mystery);
        onEditingLogoSolutionImageChange(generated.logoImages.solution);
      }
      setCatalogMessage(usesLogoBank
        ? "Las dos imágenes y la solución están preparadas. Guarda la prueba para aplicar los cambios."
        : "Contenido y solución preparados. Revísalos y guarda la prueba cuando estén listos.");
    } catch (error) {
      setCatalogMessage(error instanceof Error ? error.message : "No se pudo preparar la prueba.");
    } finally {
      setGeneratingCatalog(false);
    }
  }
  const geoGuessrAnswers = readGeoGuessrAnswers(editingTestSolution);
  const priceProducts = readPriceProducts(editingTestContent);
  const priceTotal = priceProductsTotal(priceProducts);
  const karaokeAudio = readAlPieDeLaLetraKaraoke(editingTestContent);
  const primaryMediaKind = songGuess || alPieDeLaLetra ? "audio"
    : milOjos || advertRound || whatNext ? "video"
    : riddle || commonSense || geoGuessr || mapRound || movieEmoji ? "image" : undefined;

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        disabled={uploadingMedia}
        className="text-sm font-bold text-[#829487] hover:text-[#173F32] disabled:opacity-40"
      >
        ← Volver a las pruebas
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#829487]">
            {testNumber ? `PRUEBA ${String(testNumber).padStart(2, "0")}` : "EDITOR DE PRUEBA"}
          </p>
          <h2 className="mt-1 text-3xl font-black">
            {selectedTest?.name || "Nueva prueba"}
          </h2>
        </div>

        <button type="button" onClick={onDiscard} disabled={saving || uploadingMedia} className="rounded-xl border border-[#173F32]/20 px-5 py-3 text-sm font-bold disabled:opacity-40">Descartar cambios</button>
        <button
          onClick={onSave}
          disabled={saving || uploadingMedia}
          className="rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#173F32]/10 pb-4">
        {["General", "Contenido", "Presentación"].map((tab) => (
          <button
            key={tab}
            disabled={uploadingMedia}
            onClick={() => onTestTabChange(tab)}
            className={`rounded-xl px-4 py-3 text-sm font-bold ${
              testTab === tab
                ? "bg-[#173F32] text-white"
                : "bg-white/60 text-[#718176]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {testTab === "Presentación" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl bg-white/70 p-6">
            <h3 className="text-xl font-black">Presentación de la prueba</h3>
            <label className="block text-sm font-bold">Estilo de presentación
              <select value={editingPresentation.scene ?? ""} onChange={(event) => {
                const scene = event.target.value;
                if (scene === "" || isPresentationScene(scene)) onEditingPresentationChange({ ...editingPresentation, scene: scene || null });
              }} className="mt-2 block w-full rounded-xl border bg-white p-3 text-sm">
                <option value="">Sin tema del catálogo</option>
                {initialTests.map((test) => {
                  const scene = getPresentationScene(test.name, test.mechanicId);
                  return scene && <option key={scene} value={scene}>{test.name}</option>;
                })}
              </select>
            </label>
            <p className="text-xs text-[#50665A]">El decorado, la mascota y el sonido temático se conservan al cambiar el título.</p>
            {!presentationMotionEnabled && <p className="text-xs text-[#50665A]">Las animaciones están desactivadas en Ambientación del concurso.</p>}
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-bold">Color del título<input type="color" value={editingPresentation.titleColor || previewInk} onChange={(event) => onEditingPresentationChange({ ...editingPresentation, titleColor: event.target.value })} className="ml-4 h-10 w-16 align-middle" /></label>
              <button type="button" onClick={() => onEditingPresentationChange({ ...editingPresentation, titleColor: "" })} className="text-xs font-bold underline">Color automático</button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-bold">Color de fondo
                <input type="color" value={previewBackground} onChange={(event) => onEditingPresentationChange({ ...editingPresentation, backgroundColor: event.target.value, useContestBackground: false })} className="ml-4 h-10 w-16 align-middle" />
              </label>
              <button type="button" onClick={() => onEditingPresentationChange({ ...editingPresentation, useContestBackground: !editingPresentation.useContestBackground, backgroundColor: previewBackground })} className="text-xs font-bold underline">
                {editingPresentation.useContestBackground ? "Fijar un fondo propio" : "Usar fondo del concurso"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-bold">
                Color del degradado
                <input
                  type="color"
                  value={editingPresentation.backgroundGradientColor || presentationAccentColor}
                  onChange={(event) => onEditingPresentationChange({ ...editingPresentation, backgroundGradientColor: event.target.value })}
                  className="ml-4 h-10 w-16 align-middle"
                />
              </label>
              {editingPresentation.backgroundGradientColor && (
                <button type="button" onClick={() => onEditingPresentationChange({ ...editingPresentation, backgroundGradientColor: "" })} className="text-xs font-bold underline">Usar degradado original</button>
              )}
            </div>
            <MediaField label="Imagen de fondo" emptyLabel="Sin imagen" value={editingPresentation.backgroundImageUrl}
              kind="image" assets={mediaAssets} onUpload={onUploadMedia}
              onChange={(asset) => onEditingPresentationChange({ ...editingPresentation, backgroundImageUrl: asset?.url || "" })} />
            <label className="block text-sm font-bold">Animación del título<select value={editingPresentation.animation} onChange={(event) => onEditingPresentationChange({ ...editingPresentation, animation: event.target.value as PresentationSettings["animation"] })} className="mt-2 w-full rounded-xl border p-3"><option value="tematica">Temática</option><option value="rebote">Rebote</option><option value="intercambio">Palabras en movimiento</option><option value="ninguna">Sin animación</option></select></label>
            <label className="block text-sm font-bold">Fuente del título<select value={editingPresentation.font} onChange={(event) => onEditingPresentationChange({ ...editingPresentation, font: event.target.value as PresentationSettings["font"] })} className="mt-2 w-full rounded-xl border p-3">{PRESENTATION_FONTS.map((option) => <option key={option.id} value={option.id} style={{ fontFamily: option.family }}>{option.label}</option>)}</select></label>
            <p className="text-xs text-[#829487]">Las fuentes disponibles dependen del dispositivo. Comprueba la elegida en la TV.</p>
            <label className="block text-sm font-bold">Tamaño del título: {editingPresentation.fontSize}%<input type="range" min="50" max="140" step="5" value={editingPresentation.fontSize} onChange={(event) => onEditingPresentationChange({ ...editingPresentation, fontSize: Number(event.target.value) })} className="mt-2 w-full" /></label>
            <label className="block text-sm font-bold">
              Sonido de presentación
              <select
                value={editingPresentation.soundMode}
                disabled={uploadingMedia}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "theme" || value === "silent" || value === "file") {
                    onEditingPresentationChange({ ...editingPresentation, soundMode: value, soundUrl: value === "file" ? editingPresentation.soundUrl : "" });
                  }
                }}
                className="mt-2 w-full rounded-xl border p-3"
              >
                <option value="theme">Efecto temático</option>
                <option value="silent">Sin sonido</option>
                <option value="file">Audio propio</option>
              </select>
            </label>
            {editingPresentation.soundMode === "file" && (
              <MediaField label="Audio de presentación" value={editingPresentation.soundUrl} kind="audio" assets={mediaAssets}
                onUpload={onUploadMedia} onChange={(asset) => onEditingPresentationChange({ ...editingPresentation, soundUrl: asset?.url || "" })} />
            )}
          </div>
          <div data-presentation-root>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold">Vista previa de introducción</p>
              <PresentationPlayback
                key={`${editingTestName}-${editingPresentation.scene}-${editingPresentation.soundMode}-${editingPresentation.soundUrl}-${editingPresentation.animation}`}
                title={editingTestName}
                mechanicId={editingTestMechanicId}
                settings={editingPresentation}
                animate={previewAnimation}
                onReplay={() => setPresentationReplay((value) => value + 1)}
              />
            </div>
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl p-4 text-center text-white" style={{ backgroundColor: previewBackground, color: previewInk, backgroundImage: presentationBackgroundImage(editingPresentation), backgroundSize: "cover", backgroundPosition: "center" }}>
              <PresentationScenery
                key={`scenery-${presentationReplay}`}
                title={editingTestName}
                mechanicId={editingTestMechanicId}
                selectedScene={editingPresentation.scene}
                animate={previewAnimation}
                accentColor={presentationAccentColor}
                backgroundGradientColor={editingPresentation.backgroundGradientColor}
              />
              <div className="relative min-w-0">
                <TestPresentationTitle key={presentationReplay} title={editingTestName || "Nombre de la prueba"} mechanicId={editingTestMechanicId} selectedScene={editingPresentation.scene} mechanicTitle={mechanicTitle} type="" level="h2" animate={previewAnimation} animation={editingPresentation.animation} font={editingPresentation.font} fontSize={editingPresentation.fontSize} titleColor={editingPresentation.titleColor || previewInk} accentColor={presentationAccentColor} className="text-3xl" hero />
              </div>
            </div>
          </div>
        </div>
      )}
      {testTab === "General" && (
        <div className="space-y-4 rounded-2xl bg-white/70 p-6">
          <div>
            <label className="mb-2 block text-sm font-bold">
              Nombre de la prueba
            </label>
            <input
              value={editingTestName}
              onChange={(event) => onEditingTestNameChange(event.target.value)}
              className="w-full rounded-xl border p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              Tipo de mecánica
            </label>
            <select
              value={editingTestMechanicId}
              onChange={(event) => {
                if (!isTestMechanicId(event.target.value)) return;
                onEditingTestMechanicIdChange(event.target.value);
              }}
              className="w-full rounded-xl border p-3 text-sm"
            >
              {TEST_MECHANICS.map((mechanic) => (
                <option key={mechanic.id} value={mechanic.id}>
                  {mechanic.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[#829487]">
              El formato elegido define los campos y cómo responderán los participantes.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              Instrucciones
            </label>
            <textarea
              value={editingTestDescription}
              onChange={(event) =>
                onEditingTestDescriptionChange(event.target.value)
              }
              placeholder="Explica cómo se juega esta prueba..."
              className="min-h-28 w-full rounded-xl border p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold">
              {performance ? "Duración por turno" : editingTestMechanicId === "auction" ? "Duración del reto" : "Duración"} (segundos)
              <input type="number" min="0" step="any" value={editingTestDuration}
                placeholder={editingTestMechanicId === "hot_potato" ? "Aleatoria de 25 a 50 segundos"
                  : editingTestMechanicId === "auction" ? "30 segundos"
                  : topTen ? `${TOP_TEN_ROUND_MS / 1000} segundos` : "Sin límite de tiempo"}
                onChange={(event) => onEditingTestDurationChange(event.target.value)}
                className="mt-2 w-full rounded-xl border p-3 text-sm" />
            </label>
            <p className="mt-1 text-xs text-[#50665A]">
              {editingTestMechanicId === "hot_potato"
                ? "Vacío para un tiempo aleatorio. Escribe 0 para terminar la ronda manualmente."
                : editingTestMechanicId === "auction" ? "Déjalo vacío para usar 30 segundos. Escribe 0 para jugar sin límite."
                  : topTen ? `Déjalo vacío para usar ${TOP_TEN_ROUND_MS / 1000} segundos. Escribe 0 para jugar sin límite.`
                  : pasitoAPasito ? "En el móvil, el tiempo se aplica a cada pista. Al agotarse, quienes falten pueden pasar. Deja vacío o usa 0 para jugar sin límite."
                    : "Déjalo vacío o escribe 0 para jugar sin límite."}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              Valor de la prueba (puntos)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={topTen ? TOP_TEN_FULL_POINTS : editingTestPoints}
              disabled={topTen}
              onChange={(event) =>
                onEditingTestPointsChange(event.target.value)
              }
              className="w-full rounded-xl border p-3 text-sm"
            />
            <p className="mt-1 text-xs text-[#829487]">
              {topTen ? TOP_TEN_INSTRUCTIONS : "Se mostrará durante la prueba. El presentador seguirá asignando los puntos manualmente."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#173F32]/10 bg-[#F6EEDC]/50 p-4">
            <p className="text-sm font-bold">Modalidad de participación</p>
            <p className="mt-1 text-xs text-[#829487]">
              Esta prueba puede usar su propia modalidad. Si eliges «Según el
              concurso», se aplicará la configuración general de Participantes.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {testParticipationOptions.map((option) => (
                <button
                  key={option.value || "inherit"}
                  type="button"
                  aria-pressed={editingTestParticipationMode === option.value}
                  onClick={() =>
                    onEditingTestParticipationModeChange(option.value)
                  }
                  className={`rounded-xl border p-3 text-left transition ${
                    editingTestParticipationMode === option.value
                      ? "border-[#173F32] bg-[#173F32] text-white"
                      : "border-[#173F32]/10 bg-white/70 hover:bg-white"
                  }`}
                >
                  <span className="text-xl">{option.icon}</span>
                  <span className="mt-2 block text-sm font-black">
                    {option.label}
                  </span>
                  <span
                    className={`mt-1 block text-xs leading-relaxed ${
                      editingTestParticipationMode === option.value
                        ? "text-[#D7E1D8]"
                        : "text-[#829487]"
                    }`}
                  >
                    {option.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {testTab === "Contenido" && (
        <div className="space-y-4 rounded-2xl bg-white/70 p-6">
          {catalogLibraryId !== null && <div className="space-y-2 rounded-xl bg-[#DCE9DF] p-4 text-sm text-[#37664B]">
            <div className="flex flex-wrap items-center gap-3">
              <label>Dificultad
                <select className="ml-2 rounded-lg border border-[#173F32]/20 bg-white px-2 py-1" value={catalogDifficulty}
                  onChange={event => setCatalogDifficulty(event.target.value as typeof catalogDifficulty)}>
                  <option value="easy">Fácil</option><option value="medium">Media</option><option value="hard">Difícil</option>
                </select>
              </label>
              <button type="button" disabled={!user || user.isAnonymous || generatingCatalog || saving}
                onClick={() => void fillCatalogTest()}
                className="rounded-lg bg-[#173F32] px-3 py-2 font-bold text-white disabled:opacity-50">
                {generatingCatalog ? "Preparando…" : "Generar contenido"}
              </button>
            </div>
            {catalogMessage && <p role="status">{catalogMessage}</p>}
          </div>}
          <div>
            {!advanced && !silhouette && !performance && !topTen && !mathRound && !riddle && !commonSense && !multipleChoice && !pasitoAPasito && <label className="mb-2 block text-sm font-bold">
              {movieEmoji
                ? "Emoticonos de la película"
                : laPeruanada
                  ? "Título latinoamericano"
                : wordChain
                  ? "Palabras que verán los equipos"
                  : orderingTest
                    ? "Instrucciones"
                    : alPieDeLaLetra
                      ? "Canción completa para karaoke"
                    : songGuess
                    ? "Cómo funciona"
                    : altoElLapiz
                      ? "Letra y temática"
                      : whatNext
                        ? "Opciones A–D"
                        : anagram
                          ? "Letras desordenadas"
                          : laLista
                            ? "Temática"
                          : milOjos
                            ? "Preguntas sobre el vídeo"
                            : laUnion
                              ? "Instrucciones"
                            : geoGuessr
                              ? "Instrucciones"
                            : unoArribaUnoAbajo
                              ? "Pregunta numérica"
                            : elPrecioJusto
                              ? "Productos"
                            : cinemaTest
                              ? "Películas de cada fragmento"
                    : imageGuess
                      ? "Frase de la pregunta"
                      : "Pregunta o contenido"}
            </label>}
            {silhouette ? (
              <SilhouetteEditor key={selectedTest?.id} value={editingTestContent} onChange={onEditingTestContentChange} />
            ) : advanced ? (
              <AdvancedRoundEditor kind={editingTestMechanicId} content={editingTestContent} solution={editingTestSolution}
                setContent={onEditingTestContentChange} setSolution={onEditingTestSolutionChange}
                mediaAssets={mediaAssets} onUploadMedia={onUploadMedia} uploadingMedia={uploadingMedia} />
            ) : performance ? (
              <label className="block text-sm font-bold">
                {editingTestMechanicId === "drawing" ? "Palabras o frases para dibujar" : "Películas para representar"}
                <textarea value={editingTestContent} onChange={(event) => onEditingTestContentChange(event.target.value)} className="mt-2 min-h-28 w-full rounded-xl border p-3 text-sm" />
                <span className="block text-xs font-normal text-[#37664B]">
                  Escribe una por línea, en orden de turno. La partida toma una por equipo desde el principio de la lista.
                  Solo la persona elegida verá su consigna en el móvil.
                </span>
              </label>
            ) : topTen || mathRound || riddle || commonSense ? (
              <label className="block text-sm font-bold">
                {topTen ? "Temática del Top 10" : mathRound ? "Problema matemático" : riddle ? "Texto de la adivinanza" : "Texto de la pregunta (opcional si añades una imagen)"}
                <textarea value={editingTestContent} onChange={(event) => onEditingTestContentChange(event.target.value)} className="mt-2 min-h-24 w-full rounded-xl border p-3 text-sm" />
              </label>
            ) : multipleChoice ? (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-[#829487]">
                  Pregunta
                  <textarea
                    value={multipleChoiceContent.question}
                    onChange={(event) =>
                      onEditingTestContentChange(
                        writeMultipleChoiceContent({
                          ...multipleChoiceContent,
                          question: event.target.value,
                        }),
                      )
                    }
                    placeholder="Escribe la pregunta que verán los equipos..."
                    className="mt-1 min-h-20 w-full rounded-xl border p-3 text-sm"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {MULTIPLE_CHOICE_OPTIONS.map((option) => (
                    <div key={option} className="space-y-2">
                      <label className="block text-xs font-bold text-[#37664B]">
                        Opción {option}
                        <input
                          value={multipleChoiceContent.answers[option]}
                          onChange={(event) => onEditingTestContentChange(writeMultipleChoiceContent({
                            ...multipleChoiceContent,
                            answers: { ...multipleChoiceContent.answers, [option]: event.target.value },
                          }))}
                          placeholder={`Respuesta ${option}`}
                          className="mt-1 w-full rounded-xl border p-3 text-sm"
                        />
                      </label>
                      <MediaField label={`Imagen de la opción ${option}`} emptyLabel="Sin imagen"
                        value={multipleChoiceContent.images?.[option] || ""} kind="image" assets={mediaAssets} onUpload={onUploadMedia}
                        onChange={(asset) => onEditingTestContentChange(writeMultipleChoiceContent({
                          ...multipleChoiceContent,
                          images: { A: "", B: "", C: "", D: "", ...multipleChoiceContent.images, [option]: asset?.url || "" },
                        }))} />
                    </div>
                  ))}
                </div>
              </div>
            ) : alPieDeLaLetra ? (
              <div>
                <p className="mb-3 text-xs text-[#829487]">
                  Selecciona la canción completa para reproducir después de revelar la frase.
                </p>
                <MediaField label="Canción completa"
                  value={karaokeAudio.url}
                  savedName={karaokeAudio.name}
                  kind="audio"
                  assets={mediaAssets}
                  onUpload={onUploadMedia}
                  onChange={(asset) => {
                    onEditingTestContentChange(
                      writeAlPieDeLaLetraKaraoke({
                        url: asset?.url || "",
                        name: asset?.name || "",
                        type: asset?.contentType || "",
                      }),
                    );
                  }}
                />
              </div>
            ) : elPrecioJusto ? (
              <PriceProductsEditor
                products={priceProducts}
                mediaAssets={mediaAssets}
                total={priceTotal}
                onChange={(products) =>
                  onEditingTestContentChange(writePriceProducts(products))
                }
                onUploadMedia={onUploadMedia}
                uploadingMedia={uploadingMedia}
              />
            ) : pasitoAPasito ? (
              <PasitoCluesEditor content={editingTestContent} onChange={onEditingTestContentChange}
                mediaAssets={mediaAssets} onUploadMedia={onUploadMedia} uploadingMedia={uploadingMedia} />
            ) : laUnion ? (
              <p className="rounded-xl bg-[#DCE9DF] p-4 text-sm leading-relaxed text-[#37664B]">
                En el móvil, arrastra cada número a la fila de la letra elegida.
              </p>
            ) : laLista ? (
              <>
                <p className="mb-3 text-xs text-[#829487]">
                  Quienes participen añadirán palabras de esta temática una a una.
                </p>
                <textarea
                  required
                  value={editingTestContent}
                  onChange={(event) => onEditingTestContentChange(event.target.value)}
                  placeholder="Ej. Animales marinos"
                  className="min-h-24 w-full rounded-xl border p-3 text-sm"
                />
              </>
            ) : milOjos ? (
              <div className="grid gap-3">
                {(["first", "second"] as const).map((question, index) => (
                  <label key={question} className="text-xs font-bold text-[#829487]">
                    Pregunta {index + 1}
                    <textarea
                      required
                      value={milOjosQuestions[question]}
                      onChange={(event) =>
                        onEditingTestContentChange(
                          writeMilOjosQuestions({
                            ...milOjosQuestions,
                            [question]: event.target.value,
                          }),
                        )
                      }
                      placeholder={`Escribe la pregunta ${index + 1} sobre el vídeo...`}
                      className="mt-1 min-h-20 w-full rounded-xl border p-3 text-sm"
                    />
                  </label>
                ))}
              </div>
            ) : cinemaTest ? (
              <p className="rounded-xl bg-[#DCE9DF] p-4 text-sm leading-relaxed text-[#37664B]">
                Configura los siete fragmentos A–G y el título de cada película.
                Los participantes podrán responder cuando termine la secuencia.
              </p>
            ) : songGuess ? (
              <div className="space-y-3">
                <p className="rounded-xl bg-[#DCE9DF] p-4 text-sm leading-relaxed text-[#37664B]">
                  El audio se reproducirá en la TV durante la prueba. Los participantes responderán desde el móvil.
                </p>
                <textarea
                  value={editingTestContent}
                  onChange={(event) =>
                    onEditingTestContentChange(event.target.value)
                  }
                  placeholder="Pregunta o instrucciones para los equipos (opcional)"
                  className="min-h-24 w-full rounded-xl border p-3 text-sm"
                />
              </div>
            ) : altoElLapiz ? (
              <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
                <label className="text-xs font-bold text-[#829487]">
                  Letra
                  <select
                    value={altoPrompt.letter}
                    onChange={(event) =>
                      onEditingTestContentChange(
                        writeAltoElLapizPrompt(
                          ALTO_EL_LAPIZ_LETTERS.find(
                            (letter) => letter === event.target.value,
                          ) || "A",
                          altoPrompt.theme,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-xl border bg-white p-3 text-base font-black text-[#173F32]"
                  >
                    {ALTO_EL_LAPIZ_LETTERS.map((letter) => (
                      <option key={letter} value={letter}>{letter}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-[#829487]">
                  Temática
                  <input
                    value={altoPrompt.theme}
                    onChange={(event) =>
                      onEditingTestContentChange(
                        writeAltoElLapizPrompt(
                          altoPrompt.letter,
                          event.target.value,
                        ),
                      )
                    }
                    placeholder="Ej. Animales"
                    className="mt-1 w-full rounded-xl border p-3 text-sm"
                  />
                </label>
              </div>
            ) : anagram ? (
              <>
                <p className="mb-3 text-xs text-[#829487]">
                  Escribe las letras mezcladas que aparecerán en pantalla.
                  Si nadie encuentra la palabra objetivo, el presentador puede
                  valorar la palabra válida más larga formada con estas letras.
                </p>
                <textarea
                  value={editingTestContent}
                  onChange={(event) =>
                    onEditingTestContentChange(event.target.value)
                  }
                  placeholder="Ej. A R M O N I C..."
                  className="min-h-28 w-full rounded-xl border p-3 text-sm"
                />
              </>
            ) : whatNext ? (
              <div className="space-y-3">
                <p className="text-xs text-[#829487]">
                  Escribe cuatro opciones diferentes. Primero se verá el
                  fragmento; el presentador abrirá las opciones y después el
                  vídeo completo.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {WHAT_NEXT_OPTIONS.map((option) => (
                    <label key={option} className="text-xs font-bold text-[#829487]">
                      Opción {option}
                      <input
                        value={whatNextOptions[option]}
                        onChange={(event) =>
                          onEditingTestContentChange(
                            writeWhatNextOptions({
                              ...whatNextOptions,
                              [option]: event.target.value,
                            }),
                          )
                        }
                        placeholder={`Respuesta ${option}`}
                        className="mt-1 w-full rounded-xl border p-3 text-sm"
                      />
                    </label>
                  ))}
                </div>
                {!areDistinctWhatNextOptions(whatNextOptions) && (
                  <p className="rounded-xl bg-[#FBE5DF] p-3 text-xs font-bold text-[#9B4E3D]">
                    Completa las cuatro opciones con textos distintos.
                  </p>
                )}
              </div>
            ) : wordChain ? (
              <>
                <p className="mb-3 text-xs text-[#829487]">
                  Los equipos verán estas dos palabras e intentarán adivinar la
                  palabra que las conecta.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={chainWords.first}
                    onChange={(event) =>
                      onEditingTestContentChange(
                        writeWordChainWords(
                          singleWord(event.target.value),
                          chainWords.last,
                        ),
                      )
                    }
                    placeholder="Primera palabra"
                    className="w-full rounded-xl border p-3 text-sm"
                  />
                  <input
                    value={chainWords.last}
                    onChange={(event) =>
                      onEditingTestContentChange(
                        writeWordChainWords(
                          chainWords.first,
                          singleWord(event.target.value),
                        ),
                      )
                    }
                    placeholder="Segunda palabra"
                    className="w-full rounded-xl border p-3 text-sm"
                  />
                </div>
              </>
            ) : orderingTest ? (
              <>
                <p className="mb-3 text-xs text-[#829487]">
                  Indica qué deben ordenar; por ejemplo: «Ordena los fragmentos
                  de más antiguo a más nuevo».
                </p>
                <textarea
                  value={editingTestContent}
                  onChange={(event) =>
                    onEditingTestContentChange(event.target.value)
                  }
                  placeholder="Ordena los fragmentos de más antiguo a más nuevo."
                  className="min-h-28 w-full rounded-xl border p-3 text-sm"
                />
              </>
            ) : (
              <textarea
                value={editingTestContent}
                onChange={(event) =>
                  onEditingTestContentChange(event.target.value)
                }
                placeholder={
                  movieEmoji
                    ? "Escribe los emoticonos que representan la película, por ejemplo 🦁👑."
                    : laPeruanada
                      ? "Escribe el título utilizado en Latinoamérica..."
                    : imageGuess
                    ? defaultImageGuessPrompt(mechanicTitle, editingTestMechanicId)
                      : "Escribe aquí el contenido de la prueba..."
                }
                className="min-h-40 w-full rounded-xl border p-3 text-sm"
              />
            )}
          </div>
          {!advanced && !altoElLapiz && !cinemaTest && !elPrecioJusto && !performance && (
          <div>
            <label className="mb-2 block text-sm font-bold">
              {movieEmoji
                ? "Título de la película"
                : laPeruanada
                  ? "Título usado en España"
                : wordChain
                  ? "Palabra que conecta"
                  : orderingTest
                    ? "Combinación correcta (de más antiguo a más nuevo)"
                    : alPieDeLaLetra
                      ? "Frase que continúa la canción"
                    : songGuess
                      ? "Nombre de la canción"
                      : whatNext
                        ? "Opción correcta"
                        : milOjos
                          ? "Respuestas correctas"
                          : laUnion
                            ? "Relaciones correctas"
                            : geoGuessr
                              ? "Respuestas correctas"
                            : unoArribaUnoAbajo
                              ? "Resultado exacto"
                        : anagram
                          ? "Palabra objetivo"
                    : multipleChoice
                      ? "Respuesta correcta"
                    : "Solución"}
            </label>
            {multipleChoice ? (
              <select
                value={editingTestSolution}
                onChange={(event) =>
                  onEditingTestSolutionChange(event.target.value)
                }
                className="w-full rounded-xl border p-3 text-sm"
              >
                <option value="">Elige la respuesta correcta…</option>
                {MULTIPLE_CHOICE_OPTIONS.map((option) => (
                  <option
                    key={option}
                    value={option}
                    disabled={!multipleChoiceContent.answers[option].trim() && !multipleChoiceContent.images?.[option]}
                  >
                    {option} — {multipleChoiceContent.answers[option] || "Imagen"}
                  </option>
                ))}
              </select>
            ) : topTen ? (
              <div>
                <textarea value={editingTestSolution} onChange={(event) => onEditingTestSolutionChange(event.target.value)} rows={10} aria-label="Diez respuestas del Top 10" className="w-full rounded-xl border p-3 text-sm" />
                <p className="text-xs text-[#37664B]">Diez respuestas en orden, una por línea. Separa las variantes aceptadas con |.</p>
              </div>
            ) : mathRound ? (
              <input inputMode="decimal" value={editingTestSolution} onChange={(event) => onEditingTestSolutionChange(event.target.value)} placeholder="Resultado exacto" className="w-full rounded-xl border p-3 text-sm" />
            ) : unoArribaUnoAbajo ? (
              <input
                type="number"
                step="1"
                required
                value={editingTestSolution}
                onChange={(event) =>
                  onEditingTestSolutionChange(event.target.value)
                }
                placeholder="Resultado exacto"
                className="w-full rounded-xl border p-3 text-sm"
              />
            ) : geoGuessr ? (
              <div className="grid gap-3">
                <button type="button" className="justify-self-start rounded-xl bg-[#173F32] px-4 py-2 text-sm font-bold text-white" onClick={() => {
                  onEditingTestMechanicIdChange("geo_pin");
                  onEditingTestContentChange([geoGuessrAnswers.street, geoGuessrAnswers.neighborhood].filter(Boolean).join(" · "));
                  onEditingTestSolutionChange("");
                }}>Convertir a respuesta en el mapa</button>
                <label className="text-xs font-bold text-[#829487]">
                  Calle (3 puntos)
                  <input
                    required
                    value={geoGuessrAnswers.street}
                    onChange={(event) =>
                      onEditingTestSolutionChange(
                        writeGeoGuessrAnswers({
                          ...geoGuessrAnswers,
                          street: event.target.value,
                        }),
                      )
                    }
                    placeholder="Nombre de la calle"
                    className="mt-1 w-full rounded-xl border p-3 text-sm"
                  />
                </label>
                <label className="text-xs font-bold text-[#829487]">
                  Barrio (2 puntos)
                  <input
                    required
                    value={geoGuessrAnswers.neighborhood}
                    onChange={(event) =>
                      onEditingTestSolutionChange(
                        writeGeoGuessrAnswers({
                          ...geoGuessrAnswers,
                          neighborhood: event.target.value,
                        }),
                      )
                    }
                    placeholder="Nombre del barrio"
                    className="mt-1 w-full rounded-xl border p-3 text-sm"
                  />
                </label>
              </div>
            ) : laUnion ? (
              <div className="space-y-3">
                <p className="text-xs font-bold text-[#50665A]">Escribe el texto de cada opción. En TV, la letra o el número se añade automáticamente.</p>
                <div className="grid grid-cols-2 gap-3 sm:gap-5">
                  <div className="min-w-0 space-y-3">
                    {LA_UNION_LETTERS.map((key) => (
                      <label key={key} className="block text-xs font-bold">
                        Opción {key}
                        <input value={laUnionLabels.letters[key]}
                          onChange={(event) => onEditingTestContentChange(JSON.stringify({ ...laUnionLabels, letters: { ...laUnionLabels.letters, [key]: event.target.value } }))}
                          className="mt-1 w-full rounded-xl border p-3 text-sm" />
                      </label>
                    ))}
                  </div>
                  <div className="min-w-0 space-y-3">
                    {LA_UNION_NUMBERS.map((key) => (
                      <label key={key} className="block text-xs font-bold">
                        Opción {key}
                        <input value={laUnionLabels.numbers[key]}
                          onChange={(event) => onEditingTestContentChange(JSON.stringify({ ...laUnionLabels, numbers: { ...laUnionLabels.numbers, [key]: event.target.value } }))}
                          className="mt-1 w-full rounded-xl border p-3 text-sm" />
                      </label>
                    ))}
                  </div>
                </div>
                {LA_UNION_LETTERS.map((letter) => (
                  <label key={letter} className="flex items-center gap-3 text-sm font-bold">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#173F32] text-white">
                      {letter}
                    </span>
                    <span className="min-w-0 flex-1 wrap-anywhere">
                      {laUnionLabels.letters[letter] === letter ? "Se une con" : laUnionLabels.letters[letter] || "Se une con"}
                    </span>
                    <select
                      value={laUnionPairs[letter]}
                      onChange={(event) =>
                        onEditingTestSolutionChange(
                          writeLaUnionPairs({
                            ...laUnionPairs,
                            [letter]:
                              LA_UNION_NUMBERS.find(
                                (number) => number === event.target.value,
                              ) || "",
                          }),
                        )
                      }
                      className="max-w-[50%] rounded-xl border bg-white p-3"
                    >
                      <option value="">Elige…</option>
                      {LA_UNION_NUMBERS.map((number) => (
                        <option
                          key={number}
                          value={number}
                          disabled={LA_UNION_LETTERS.some(
                            (other) =>
                              other !== letter &&
                              laUnionPairs[other] === number,
                          )}
                        >
                          {laUnionLabels.numbers[number] && laUnionLabels.numbers[number] !== number
                            ? `${number} · ${laUnionLabels.numbers[number]}`
                            : number}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            ) : milOjos ? (
              <div className="grid gap-3">
                {(["first", "second"] as const).map((question, index) => (
                  <label key={question} className="text-xs font-bold text-[#829487]">
                    Respuesta correcta · pregunta {index + 1}
                    <input
                      required
                      value={milOjosSolutions[question]}
                      onChange={(event) =>
                        onEditingTestSolutionChange(
                          writeMilOjosSolutions({
                            ...milOjosSolutions,
                            [question]: event.target.value,
                          }),
                        )
                      }
                      placeholder={`Respuesta de la pregunta ${index + 1}...`}
                      className="mt-1 w-full rounded-xl border p-3 text-sm"
                    />
                  </label>
                ))}
              </div>
            ) : whatNext ? (
              <select
                value={editingTestSolution}
                onChange={(event) =>
                  onEditingTestSolutionChange(event.target.value)
                }
                className="w-full rounded-xl border p-3 text-sm"
              >
                <option value="">Elige la opción correcta…</option>
                {WHAT_NEXT_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option} — {whatNextOptions[option] || "Sin texto"}
                  </option>
                ))}
              </select>
            ) : orderingTest ? (
              <>
                <p className="mb-3 text-xs text-[#829487]">
                  Escribe las cinco letras en orden, separadas por guiones.
                  Ejemplo: C-A-E-B-D.
                </p>
                <input
                  value={editingTestSolution}
                  onChange={(event) =>
                    onEditingTestSolutionChange(event.target.value.toUpperCase())
                  }
                  placeholder="A-B-C-D-E"
                  className="w-full rounded-xl border p-3 text-sm"
                />
              </>
            ) : wordChain ? (
              <input
                value={editingTestSolution}
                onChange={(event) =>
                  onEditingTestSolutionChange(singleWord(event.target.value))
                }
                placeholder="Escribe una sola palabra..."
                className="w-full rounded-xl border p-3 text-sm"
              />
            ) : (
              <textarea
                value={editingTestSolution}
                onChange={(event) =>
                  onEditingTestSolutionChange(event.target.value)
                }
                placeholder={
                  movieEmoji
                    ? "Escribe el título que se revelará al final..."
                    : laPeruanada
                      ? "Escribe el título de la película en castellano..."
                    : songGuess
                      ? "Escribe el título correcto de la canción..."
                    : "Escribe aquí la respuesta correcta..."
                }
                className="min-h-28 w-full rounded-xl border p-3 text-sm"
              />
            )}
          </div>
          )}
          {orderingTest ? (
            <div className="space-y-4 rounded-2xl border border-[#E8BE50]/60 bg-[#F7EBCB]/50 p-4">
              <div>
                <h3 className="font-black">Cinco fragmentos de vídeo</h3>
                <p className="mt-1 text-xs text-[#829487]">Añade cada clip, el título de la canción y su año de lanzamiento.</p>
              </div>
              {editingOrderingItems.map((item) => (
                <div key={item.letter} className="grid items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem]">
                  <MediaField label={`Vídeo ${item.letter}`} value={item.mediaUrl} savedName={item.mediaName}
                    kind="video" assets={mediaAssets} onUpload={onUploadMedia}
                    onChange={(asset) => onEditingOrderingItemsChange(editingOrderingItems.map((current) =>
                      current.letter === item.letter
                        ? { ...current, mediaUrl: asset?.url || "", mediaName: asset?.name || "", mediaType: asset?.contentType || "" }
                        : current,
                    ))} />
                  <label className="block text-sm font-bold">
                    Nombre
                    <input type="text" aria-label={`Nombre del fragmento ${item.letter}`} placeholder="Título de la canción" value={item.label || ""}
                      onChange={(event) => onEditingOrderingItemsChange(editingOrderingItems.map((current) =>
                        current.letter === item.letter ? { ...current, label: event.target.value } : current,
                      ))}
                      className="mt-1 w-full rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm font-normal" />
                  </label>
                  <label className="block text-sm font-bold">
                    Año
                    <input type="text" inputMode="numeric" aria-label={`Año del fragmento ${item.letter}`} value={item.year}
                      onChange={(event) => onEditingOrderingItemsChange(editingOrderingItems.map((current) =>
                        current.letter === item.letter ? { ...current, year: event.target.value } : current,
                      ))}
                      className="mt-1 w-full rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm font-normal" />
                  </label>
                </div>
              ))}
            </div>
          ) : !imageGuess && (!advanced || mapRound || advertRound) && !wordChain && !altoElLapiz && !laLista && !anagram && !cinemaTest && !elPrecioJusto && !performance && !silhouette && !topTen && !mathRound && !multipleChoice ? (
            <div className="space-y-3">
              {whatNext && <p className="text-xs text-[#829487]">El vídeo completo se reproducirá después de que los equipos hayan elegido una opción.</p>}
              {milOjos && <p className="text-xs text-[#829487]">El vídeo se verá en TV. Los equipos responderán las dos preguntas desde el móvil.</p>}
              {songGuess && <p className="text-xs text-[#829487]">El fragmento se reproducirá en la TV durante la prueba.</p>}
              {alPieDeLaLetra && <p className="text-xs text-[#829487]">Elige el fragmento que se detendrá antes de la frase objetivo.</p>}
              {movieEmoji && <p className="text-xs text-[#829487]">La portada se mostrará en la solución junto con el título.</p>}
              <MediaField
                label={songGuess || alPieDeLaLetra ? "Fragmento de audio"
                  : milOjos ? "Vídeo para observar" : whatNext ? "Vídeo completo"
                  : movieEmoji ? "Portada de la película (solución)" : riddle ? "Imagen de la adivinanza"
                  : commonSense ? "Imagen de la pregunta"
                  : mapRound ? "Foto del lugar" : advertRound ? "Vídeo del anuncio editado" : "Archivo de la prueba"}
                value={editingTestMediaUrl} savedName={editingTestMediaName} kind={primaryMediaKind}
                assets={mediaAssets} onUpload={onUploadMedia} onChange={onEditingTestMediaChange} />
              {editingTestMediaUrl && editingTestMediaType.startsWith("image/") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={editingTestMediaUrl} alt={editingTestMediaName || "Imagen de la prueba"} className="max-h-44 max-w-full rounded-xl object-contain" />
              )}
            </div>
          ) : null}
          {cinemaTest && (
            <div className="space-y-4 rounded-2xl border border-[#E8BE50]/60 bg-[#F7EBCB]/50 p-4">
              <div>
                <h3 className="font-black">Siete fragmentos de película</h3>
                <p className="mt-1 text-xs text-[#829487]">Añade el título correcto de cada fragmento para que el presentador pueda revisar las respuestas.</p>
              </div>
              {editingCinemaItems.map((item) => (
                <div key={item.letter} className="grid items-start gap-2 sm:grid-cols-2">
                  <MediaField label={`Vídeo ${item.letter}`} value={item.mediaUrl} savedName={item.mediaName}
                    kind="video" assets={mediaAssets} onUpload={onUploadMedia}
                    onChange={(asset) => onEditingCinemaItemsChange(editingCinemaItems.map((current) =>
                      current.letter === item.letter
                        ? { ...current, mediaUrl: asset?.url || "", mediaName: asset?.name || "", mediaType: asset?.contentType || "" }
                        : current,
                    ))} />
                  <label className="block text-sm font-bold">
                    Película {item.letter}
                    <input value={item.movieTitle}
                      onChange={(event) => onEditingCinemaItemsChange(editingCinemaItems.map((current) =>
                        current.letter === item.letter ? { ...current, movieTitle: event.target.value } : current,
                      ))}
                      className="mt-1 w-full rounded-xl border border-[#173F32]/15 bg-white p-2.5 text-sm font-normal" />
                  </label>
                </div>
              ))}
            </div>
          )}
          {whatNext && (
            <div className="space-y-2 rounded-2xl border border-[#E8BE50]/60 bg-[#F7EBCB]/50 p-4">
              <p className="text-xs text-[#829487]">Este clip breve se mostrará antes de abrir las opciones.</p>
              <MediaField label="Fragmento inicial" value={editingWhatNextPreviewUrl} savedName={editingWhatNextPreviewName}
                kind="video" assets={mediaAssets} onUpload={onUploadMedia} onChange={onEditingWhatNextPreviewChange} />
            </div>
          )}
          {isImageGuessTest(mechanicTitle, editingTestMechanicId) && (
            <div className="grid gap-4 rounded-2xl border border-[#E8BE50]/60 bg-[#F7EBCB]/50 p-4 md:grid-cols-2">
              {[
                {
                  label: imageGuess === "logo" ? "Logo por descubrir" : "Imagen por descubrir",
                  hint: imageGuess === "logo"
                    ? "Se muestra durante la prueba, antes de responder."
                    : "Se muestra durante la prueba, antes de responder quién es.",
                  value: editingLogoMysteryImageUrl,
                  name: editingLogoMysteryImageName,
                  onChange: onEditingLogoMysteryImageChange,
                },
                {
                  label: imageGuess === "logo" ? "Logo real (solución)" : "Imagen de solución",
                  hint: "Se revela al final, junto con la respuesta correcta.",
                  value: editingLogoSolutionImageUrl,
                  name: editingLogoSolutionImageName,
                  onChange: onEditingLogoSolutionImageChange,
                },
              ].map((image) => (
                <div key={image.label} className="space-y-2">
                  <p className="text-xs text-[#829487]">{image.hint}</p>
                  <MediaField label={image.label} value={image.value} savedName={image.name}
                    kind="image" assets={mediaAssets} onUpload={onUploadMedia} onChange={image.onChange} />
                  {image.value && (
                    <div className="overflow-hidden rounded-xl bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.value} alt={image.name || image.label} className="h-36 w-full rounded-lg object-contain" />
                    </div>
                  )}
                </div>
              ))}
              <p className="text-xs font-bold text-[#6F5A20] md:col-span-2">
                Esta prueba se responde por equipos. Al contestar todos, la pantalla pasa a mostrar sus respuestas y después revela la solución.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
