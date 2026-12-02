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
                onClick={() => onAddTest(test)}
                disabled={!featured || catalogActionBusy || alreadyAdded}
                className="mt-5 rounded-xl bg-[#173F32] px-4 py-3 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-40"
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
    </div>
  );
}
