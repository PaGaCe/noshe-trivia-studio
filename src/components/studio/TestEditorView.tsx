import { testParticipationOptions } from "./data";
import {
  defaultImageGuessPrompt,
  imageGuessKind,
  isImageGuessTest,
  isMovieEmojiTest,
  isOrderingTest,
  isWordChainTest,
  readWordChainWords,
  singleWord,
  writeWordChainWords,
} from "@/lib/domain";
import type { OrderingVideo } from "@/lib/domain";
import type { MediaAsset, Test, TestParticipationMode } from "./types";

type TestEditorViewProps = {
  selectedTest?: Test;
  saving: boolean;
  testTab: string;
  editingTestName: string;
  editingTestType: string;
  editingTestDescription: string;
  editingTestDuration: string;
  editingTestPoints: string;
  editingTestContent: string;
  editingTestSolution: string;
  editingTestParticipationMode: TestParticipationMode;
  editingTestMediaUrl: string;
  editingLogoMysteryImageUrl: string;
  editingLogoMysteryImageName: string;
  editingLogoSolutionImageUrl: string;
  editingLogoSolutionImageName: string;
  editingOrderingItems: OrderingVideo[];
  mediaAssets: MediaAsset[];
  onTestTabChange: (tab: string) => void;
  onEditingTestNameChange: (value: string) => void;
  onEditingTestTypeChange: (value: string) => void;
  onEditingTestDescriptionChange: (value: string) => void;
  onEditingTestDurationChange: (value: string) => void;
  onEditingTestPointsChange: (value: string) => void;
  onEditingTestContentChange: (value: string) => void;
  onEditingTestSolutionChange: (value: string) => void;
  onEditingTestParticipationModeChange: (
    value: TestParticipationMode,
  ) => void;
  onEditingTestMediaChange: (asset: MediaAsset | null) => void;
  onEditingLogoMysteryImageChange: (asset: MediaAsset | null) => void;
  onEditingLogoSolutionImageChange: (asset: MediaAsset | null) => void;
  onEditingOrderingItemsChange: (items: OrderingVideo[]) => void;
  onOpenMedia: () => void;
  onBack: () => void;
  onSave: () => void;
};

export function TestEditorView({
  selectedTest,
  saving,
  testTab,
  editingTestName,
  editingTestType,
  editingTestDescription,
  editingTestDuration,
  editingTestPoints,
  editingTestContent,
  editingTestSolution,
  editingTestParticipationMode,
  editingTestMediaUrl,
  editingLogoMysteryImageUrl,
  editingLogoMysteryImageName,
  editingLogoSolutionImageUrl,
  editingLogoSolutionImageName,
  editingOrderingItems,
  mediaAssets,
  onTestTabChange,
  onEditingTestNameChange,
  onEditingTestTypeChange,
  onEditingTestDescriptionChange,
  onEditingTestDurationChange,
  onEditingTestPointsChange,
  onEditingTestContentChange,
  onEditingTestSolutionChange,
  onEditingTestParticipationModeChange,
  onEditingTestMediaChange,
  onEditingLogoMysteryImageChange,
  onEditingLogoSolutionImageChange,
  onEditingOrderingItemsChange,
  onOpenMedia,
  onBack,
  onSave,
}: TestEditorViewProps) {
  const imageGuess = imageGuessKind(editingTestName);
  const movieEmoji = isMovieEmojiTest(editingTestName);
  const wordChain = isWordChainTest(editingTestName);
  const orderingTest = isOrderingTest(editingTestName);
  const chainWords = readWordChainWords(editingTestContent);
  const orderingVideoAssets = mediaAssets.filter((asset) =>
    asset.contentType.startsWith("video/"),
  );
  const availableMediaAssets = movieEmoji
    ? mediaAssets.filter((asset) => asset.contentType.startsWith("image/"))
    : mediaAssets;

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="text-sm font-bold text-[#829487] hover:text-[#173F32]"
      >
        ← Volver a las pruebas
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#829487]">
            EDITOR DE PRUEBA
          </p>
          <h2 className="mt-1 text-3xl font-black">
            {selectedTest?.name || "Nueva prueba"}
          </h2>
        </div>

        <button
          onClick={onSave}
          disabled={saving}
          className="rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#173F32]/10 pb-4">
        {["General", "Contenido", "Presentación", "Ambientación"].map((tab) => (
          <button
            key={tab}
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
            <input
              value={editingTestType}
              onChange={(event) => onEditingTestTypeChange(event.target.value)}
              placeholder="Ej. Emojis, ordenar, imágenes..."
              className="w-full rounded-xl border p-3 text-sm"
            />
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
            <label className="mb-2 block text-sm font-bold">
              Duración (minutos)
            </label>
            <input
              type="number"
              min="1"
              value={editingTestDuration}
              onChange={(event) =>
                onEditingTestDurationChange(event.target.value)
              }
              className="w-full rounded-xl border p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              Valor de la prueba (puntos)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={editingTestPoints}
              onChange={(event) =>
                onEditingTestPointsChange(event.target.value)
              }
              className="w-full rounded-xl border p-3 text-sm"
            />
            <p className="mt-1 text-xs text-[#829487]">
              Se mostrará durante la prueba. El presentador seguirá asignando
              los puntos manualmente.
            </p>
          </div>

          <div className="rounded-2xl border border-[#173F32]/10 bg-[#F6EEDC]/50 p-4">
            <p className="text-sm font-bold">Modalidad de participación</p>
            <p className="mt-1 text-xs text-[#829487]">
              Esta prueba puede usar su propia modalidad. Si eliges «Según el
              concurso», se aplicará la configuración general de Participantes.
            </p>
            {isImageGuessTest(editingTestName) || orderingTest ? (
              <p className="mt-3 rounded-xl bg-[#DCE9DF] p-3 text-sm font-black text-[#37664B]">
                {orderingTest
                  ? "👥 Por equipos — cada equipo ordena las cinco letras antes de revelar la combinación correcta."
                  : "👥 Por equipos — cada grupo responde antes de revelar la imagen y la solución."}
              </p>
            ) : (
              <>
                {wordChain && (
                  <p className="mt-3 rounded-xl bg-[#DCE9DF] p-3 text-sm font-black text-[#37664B]">
                    💬 Cada respuesta debe ser una sola palabra.
                  </p>
                )}
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {testParticipationOptions.map((option) => (
                    <button
                      key={option.value || "inherit"}
                      type="button"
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
              </>
            )}
          </div>
        </div>
      )}

      {testTab === "Contenido" && (
        <div className="space-y-4 rounded-2xl bg-white/70 p-6">
          <div>
            <label className="mb-2 block text-sm font-bold">
              {movieEmoji
                ? "Emoticonos de la película"
                : wordChain
                  ? "Palabras que verán los equipos"
                  : orderingTest
                    ? "Instrucciones"
                    : imageGuess
                      ? "Frase de la pregunta"
                      : "Pregunta o contenido"}
            </label>
            {wordChain ? (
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
                    : imageGuess
                      ? defaultImageGuessPrompt(editingTestName)
                      : "Escribe aquí el contenido de la prueba..."
                }
                className="min-h-40 w-full rounded-xl border p-3 text-sm"
              />
            )}
          </div>
          <div>
            <label className="mb-2 block text-sm font-bold">
              {movieEmoji
                ? "Título de la película"
                : wordChain
                  ? "Palabra que conecta"
                  : orderingTest
                    ? "Combinación correcta (de más antiguo a más nuevo)"
                    : "Solución"}
            </label>
            {orderingTest ? (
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
                    : "Escribe aquí la respuesta correcta..."
                }
                className="min-h-28 w-full rounded-xl border p-3 text-sm"
              />
            )}
          </div>
          {orderingTest ? (
            <div className="space-y-4 rounded-2xl border border-[#E8BE50]/60 bg-[#F7EBCB]/50 p-4">
              <div>
                <h3 className="font-black">Cinco fragmentos de vídeo</h3>
                <p className="mt-1 text-xs text-[#829487]">
                  Selecciona un clip corto para cada letra. Los vídeos se
                  mostrarán juntos durante la prueba.
                </p>
              </div>
              {editingOrderingItems.map((item) => (
                <label key={item.letter} className="grid gap-2 sm:grid-cols-[5rem_1fr] sm:items-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173F32] text-lg font-black text-white">
                    {item.letter}
                  </span>
                  <select
                    value={item.mediaUrl}
                    onChange={(event) => {
                      const asset = orderingVideoAssets.find(
                        (media) => media.url === event.target.value,
                      );
                      onEditingOrderingItemsChange(
                        editingOrderingItems.map((current) =>
                          current.letter === item.letter
                            ? {
                                letter: item.letter,
                                mediaUrl: asset?.url || "",
                                mediaName: asset?.name || "",
                                mediaType: asset?.contentType || "",
                              }
                            : current,
                        ),
                      );
                    }}
                    className="w-full rounded-xl border border-[#173F32]/15 bg-white p-3 text-sm"
                  >
                    <option value="">Selecciona el vídeo {item.letter}…</option>
                    {orderingVideoAssets.map((asset) => (
                        <option key={asset.url} value={asset.url}>
                          {asset.name}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
              {orderingVideoAssets.length === 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 p-3 text-xs text-[#829487]">
                  <span>
                    Sube primero los cinco vídeos a la Biblioteca multimedia.
                  </span>
                  <button
                    type="button"
                    onClick={onOpenMedia}
                    className="font-bold text-[#173F32] underline"
                  >
                    Abrir biblioteca
                  </button>
                </div>
              )}
            </div>
          ) : !wordChain ? (
            <div>
            <label className="mb-2 block text-sm font-bold">
              {movieEmoji ? "Portada de la película (solución)" : "Recurso multimedia"}
            </label>
            {movieEmoji && (
              <p className="mb-3 text-xs text-[#829487]">
                La portada se mostrará únicamente durante la solución, junto
                con el título. Durante la prueba solo aparecerán los emoticonos.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onEditingTestMediaChange(null)}
                className={`flex items-center gap-3 rounded-2xl border bg-white p-3 text-left transition hover:border-[#E8BE50] ${
                  editingTestMediaUrl === ""
                    ? "border-[#173F32] ring-2 ring-[#E8BE50]/60"
                    : "border-[#173F32]/15"
                }`}
              >
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#F1EBDD] text-2xl">
                  ✕
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">
                    {movieEmoji ? "Sin portada" : "Sin recurso"}
                  </span>
                  <span className="mt-1 block text-xs text-[#829487]">
                    {movieEmoji ? "Se revelará solo el título" : "Solo texto"}
                  </span>
                </span>
              </button>
              {availableMediaAssets.map((asset) => {
                const isSelected = editingTestMediaUrl === asset.url;
                const isImage = asset.contentType.startsWith("image/");
                const isAudio = asset.contentType.startsWith("audio/");

                return (
                  <button
                    type="button"
                    key={asset.url}
                    onClick={() => onEditingTestMediaChange(asset)}
                    className={`relative flex items-center gap-3 rounded-2xl border bg-white p-3 text-left transition hover:border-[#E8BE50] ${
                      isSelected
                        ? "border-[#173F32] ring-2 ring-[#E8BE50]/60"
                        : "border-[#173F32]/15"
                    }`}
                  >
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F1EBDD] text-2xl">
                      {isImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span aria-hidden="true">
                          {isAudio ? "🎵" : "🎬"}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 pr-5">
                      <span
                        className="block truncate font-bold"
                        title={asset.name}
                      >
                        {asset.name}
                      </span>
                      <span className="mt-1 block text-xs text-[#829487]">
                        {isImage ? "Imagen" : isAudio ? "Audio" : "Vídeo"}
                      </span>
                    </span>
                    {isSelected && (
                      <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#173F32] text-xs font-black text-white">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {availableMediaAssets.length === 0 && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#F1EBDD] px-3 py-2 text-xs text-[#829487]">
                <span>
                  {movieEmoji
                    ? "Sube una imagen de portada a la Biblioteca multimedia para poder seleccionarla aquí."
                    : "Sube recursos desde la Biblioteca multimedia para poder seleccionarlos aquí."}
                </span>
                <button
                  type="button"
                  onClick={onOpenMedia}
                  className="shrink-0 font-bold text-[#173F32] underline"
                >
                  Abrir biblioteca
                </button>
              </div>
            )}
          </div>
          ) : null}
          {isImageGuessTest(editingTestName) && (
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
              ].map((image) => {
                const imageAssets = mediaAssets.filter((asset) =>
                  asset.contentType.startsWith("image/"),
                );
                return (
                  <div key={image.label}>
                    <label className="block text-sm font-black">{image.label}</label>
                    <p className="mt-1 text-xs text-[#829487]">{image.hint}</p>
                    <select
                      value={image.value}
                      onChange={(event) =>
                        image.onChange(
                          imageAssets.find((asset) => asset.url === event.target.value) || null,
                        )
                      }
                      className="mt-3 w-full rounded-xl border border-[#173F32]/15 bg-white p-3 text-sm"
                    >
                      <option value="">Selecciona una imagen…</option>
                      {imageAssets.map((asset) => (
                        <option key={asset.url} value={asset.url}>{asset.name}</option>
                      ))}
                    </select>
                    {image.value && (
                      <div className="mt-3 overflow-hidden rounded-xl bg-white p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.value}
                          alt={image.name || image.label}
                          className="h-36 w-full rounded-lg object-contain"
                        />
                      </div>
                    )}
                    {imageAssets.length === 0 && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9B4E3D]">
                        <span>Sube primero las imágenes a la Biblioteca multimedia.</span>
                        <button type="button" onClick={onOpenMedia} className="font-bold underline">
                          Abrir biblioteca
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <p className="text-xs font-bold text-[#6F5A20] md:col-span-2">
                Esta prueba se responde por equipos. Al contestar todos, la pantalla pasa a mostrar sus respuestas y después revela la solución.
              </p>
            </div>
          )}
        </div>
      )}

      {testTab === "Presentación" && (
        <div className="grid gap-4 md:grid-cols-3">
          {["1. Introducción", "2. Prueba", "3. Solución"].map((phase) => (
            <div key={phase} className="rounded-2xl bg-white/70 p-6">
              <span className="text-2xl">🎬</span>
              <h3 className="mt-3 font-black">{phase}</h3>
              <p className="mt-2 text-xs text-[#829487]">
                Aquí configuraremos el contenido visual de esta fase.
              </p>
            </div>
          ))}
        </div>
      )}

      {testTab === "Ambientación" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            "Animaciones",
            "Música",
            "Efectos de sonido",
            "Fondos y vídeos",
          ].map((item) => (
            <div key={item} className="rounded-2xl bg-white/70 p-6">
              <span className="text-2xl">✨</span>
              <h3 className="mt-3 font-black">{item}</h3>
              <p className="mt-2 text-xs text-[#829487]">
                Próximamente podrás personalizar este apartado.
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
