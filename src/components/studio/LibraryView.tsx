import { BookOpen, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { libraryGuides } from "./library-guides";
import { initialTests, isCatalogTestInContest } from "./data";
import type { Contest, Test } from "./types";

type LibraryViewProps = {
  featured?: Contest;
  contestTests: Test[];
  librarySearch: string;
  catalogActionBusy: boolean;
  onSearchChange: (value: string) => void;
  onAddTest: (test: Test) => void;
};

export function LibraryView({
  featured,
  contestTests,
  librarySearch,
  catalogActionBusy,
  onSearchChange,
  onAddTest,
}: LibraryViewProps) {
  const [guideTest, setGuideTest] = useState<Test | null>(null);
  const guideDialog = useRef<HTMLDialogElement>(null);
  const guide = guideTest ? libraryGuides[guideTest.id] : undefined;

  useEffect(() => {
    const dialog = guideDialog.current;
    if (guideTest && dialog && !dialog.open) dialog.showModal();
  }, [guideTest]);

  const visibleTests = initialTests.filter((test) =>
    `${test.name} ${test.type} ${test.description}`
      .toLowerCase()
      .includes(librarySearch.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-[#829487]">
            Colección de mecánicas
          </p>
          <h2 className="mt-2 text-3xl font-black">Biblioteca de pruebas</h2>
          <p className="mt-2 max-w-2xl text-sm text-[#718176]">
            Añade una prueba de ejemplo a tu concurso y personalízala después
            desde el editor.
          </p>
        </div>
        <input
          value={librarySearch}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar pruebas..."
          className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32] sm:w-64"
        />
      </div>
      {!featured && (
        <p className="rounded-2xl bg-[#F7EBCB] p-4 text-sm font-bold text-[#6F5A20]">
          Selecciona un concurso desde “Mis concursos” para poder añadir
          pruebas.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleTests.map((test) => {
          const alreadyAdded = isCatalogTestInContest(test, contestTests);

          return (
            <article
              key={test.id}
              className="flex flex-col rounded-3xl bg-white/80 p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-3xl">{test.icon}</span>
                <span className="rounded-full bg-[#DCE9DF] px-2 py-1 text-[10px] font-black text-[#37664B]">
                  {test.type}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-black">{test.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#718176]">
                {test.description}
              </p>
              {alreadyAdded && (
                <p className="mt-4 rounded-lg bg-[#DCE9DF] px-3 py-2 text-xs font-bold text-[#37664B]">
                  Ya está en este concurso
                </p>
              )}
              <button
                type="button"
                onClick={() => setGuideTest(test)}
                aria-label={`Cómo funciona: ${test.name}`}
                aria-haspopup="dialog"
                className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#173F32]/20 px-4 py-3 text-xs font-black text-[#173F32] hover:bg-[#DCE9DF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32]"
              >
                <BookOpen size={16} aria-hidden="true" />
                Cómo funciona
              </button>
              <button
                type="button"
                onClick={() => onAddTest(test)}
                disabled={!featured || catalogActionBusy || alreadyAdded}
                className="mt-2 rounded-xl bg-[#173F32] px-4 py-3 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {alreadyAdded
                  ? "Ya añadida"
                  : catalogActionBusy
                    ? "Añadiendo..."
                    : "Añadir al concurso"}
              </button>
            </article>
          );
        })}
      </div>
      <dialog
        ref={guideDialog}
        onClose={() => setGuideTest(null)}
        aria-labelledby="library-guide-title"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[85dvh] overflow-y-auto rounded-3xl border-0 bg-[#F6EEDC] p-0 text-[#173F32] shadow-2xl backdrop:bg-[#173F32]/65"
      >
        {guideTest && guide && (
          <>
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#173F32]/10 bg-[#F6EEDC] px-5 py-4 sm:px-7">
              <div>
                <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#536859]">
                  <BookOpen size={16} aria-hidden="true" /> Cómo funciona
                </p>
                <h3 id="library-guide-title" className="mt-1 text-xl font-black sm:text-2xl">{guideTest.icon} {guideTest.name}</h3>
              </div>
              <button type="button" aria-label="Cerrar guía" onClick={() => guideDialog.current?.close()}
                className="rounded-full bg-white p-2 hover:bg-[#DCE9DF] focus-visible:outline-2 focus-visible:outline-[#173F32]">
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="space-y-4 p-5 text-sm leading-relaxed sm:p-7">
              <section className="rounded-2xl bg-white/80 p-4">
                <h4 className="mb-1 font-black">¿En qué consiste?</h4>
                <p>{guide.play}</p>
              </section>
              <section className="rounded-2xl bg-[#DCE9DF] p-4">
                <h4 className="mb-1 font-black">¿Cómo se puntúa?</h4>
                <p>{guide.scoring}</p>
              </section>
              <section className="rounded-2xl bg-white/80 p-4">
                <h4 className="mb-2 font-black">¿Cómo rellenar el contenido?</h4>
                <p className="mb-2 text-[#536859]">Añade la prueba a un concurso y abre su editor. En General puedes revisar la participación, el tiempo y los puntos cuando sean configurables.</p>
                <ol className="list-decimal space-y-2 pl-5">
                  {guide.content.map((step, index) => <li key={index}>{step}</li>)}
                </ol>
              </section>
              <section className="rounded-2xl bg-[#F7EBCB] p-4 text-[#5E4917]">
                <h4 className="mb-1 font-black">Ejemplo ilustrativo</h4>
                <p>{guide.example}</p>
                <p className="mt-2 text-xs font-bold">Es solo una demostración; no modifica ni muestra el contenido de tu concurso.</p>
              </section>
              <button type="button" onClick={() => guideDialog.current?.close()}
                className="w-full rounded-xl bg-[#173F32] px-4 py-3 font-black text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32]">
                Entendido
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
