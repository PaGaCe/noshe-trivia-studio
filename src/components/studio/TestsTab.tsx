import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Library, Plus, Trash2 } from "lucide-react";
import { LibraryView } from "./LibraryView";
import { participationModeLabel } from "./data";
import type { Contest, Test } from "./types";

type TestsTabProps = {
  featured?: Contest;
  tests: Test[];
  adding: boolean;
  catalogActionBusy: boolean;
  deletingTestId: number | null;
  cloningTestId: number | null;
  clonedTestId?: number;
  librarySearch: string;
  showNewTestForm: boolean;
  newTestName: string;
  onToggleNewTestForm: () => void;
  onLibrarySearchChange: (value: string) => void;
  onAddLibraryTest: (test: Test) => void;
  onNewTestNameChange: (value: string) => void;
  onAddTest: () => void;
  onDeleteTest: (id: number) => void;
  onCloneTest: (test: Test) => void;
  onMoveTest: (index: number, direction: number) => void;
  onEditTest: (test: Test) => void;
};

export function TestsTab({
  featured,
  tests,
  adding,
  catalogActionBusy,
  deletingTestId,
  cloningTestId,
  clonedTestId,
  librarySearch,
  showNewTestForm,
  newTestName,
  onToggleNewTestForm,
  onLibrarySearchChange,
  onAddLibraryTest,
  onNewTestNameChange,
  onAddTest,
  onDeleteTest,
  onCloneTest,
  onMoveTest,
  onEditTest,
}: TestsTabProps) {
  const [showLibrary, setShowLibrary] = useState(false);
  const cloning = cloningTestId !== null;
  const cloned = tests.find((test) => test.id === clonedTestId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-black">Pruebas del concurso</h3>
          <p className="mt-1 text-sm text-[#829487]">
            {tests.length} pruebas · Organiza el orden de juego.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowLibrary((visible) => !visible)}
            className="flex items-center gap-2 rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm font-black text-[#173F32] hover:bg-[#F6EEDC]"
          >
            <Library size={18} />
            {showLibrary ? "Ocultar biblioteca" : "Añadir desde biblioteca"}
          </button>
          <button
            type="button"
            onClick={onToggleNewTestForm}
            disabled={cloning}
            className="flex items-center gap-2 rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] hover:bg-[#F1D27B] disabled:opacity-40"
          >
            <Plus size={18} />
            Crear prueba
          </button>
        </div>
      </div>

      {cloned && !cloning && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#DCE9DF] px-4 py-3 text-sm">
          <p role="status">Prueba clonada.</p>
          <button type="button" onClick={() => onEditTest(cloned)} className="font-bold underline underline-offset-2">
            Editar copia
          </button>
        </div>
      )}

      {showLibrary && (
        <LibraryView
          featured={featured}
          contestTests={tests}
          librarySearch={librarySearch}
          catalogActionBusy={catalogActionBusy || cloning}
          onSearchChange={onLibrarySearchChange}
          onAddTest={onAddLibraryTest}
        />
      )}

      {showNewTestForm && (
        <div className="rounded-2xl border border-[#E8BE50] bg-white/80 p-5">
          <h4 className="font-black">Nueva prueba</h4>

          <p className="mb-3 mt-1 text-xs text-[#829487]">
            Primero vamos a darle un nombre. Después podremos configurar su
            mecánica y contenido.
          </p>

          <input
            autoFocus
            disabled={adding || cloning}
            value={newTestName}
            onChange={(event) => onNewTestNameChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !adding && !cloning) onAddTest();
            }}
            placeholder="Ej. Adivina la canción..."
            className="w-full rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] px-4 py-3 text-sm outline-none focus:border-[#173F32] disabled:opacity-60"
          />

          <div className="mt-4 flex gap-2">
            <button
              onClick={onToggleNewTestForm}
              disabled={adding}
              className="rounded-xl border border-[#173F32]/15 px-4 py-2 text-sm font-bold disabled:opacity-40"
            >
              Cancelar
            </button>

            <button
              onClick={onAddTest}
              disabled={!newTestName.trim() || adding || cloning}
              className="rounded-xl bg-[#173F32] px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            >
              {adding ? "Creando..." : "Crear prueba"}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {tests.map((test, index) => (
          <article
            key={test.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#173F32]/10 bg-white/80 p-4 transition hover:shadow-md"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6EEDC] text-xl">
              {test.icon}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#829487]">
                PRUEBA {String(index + 1).padStart(2, "0")}
              </p>

              <h4 className="mt-1 font-black">{test.name}</h4>

              <p className="mt-1 text-xs text-[#829487]">
                {test.type}
                {test.participationMode
                  ? ` · ${participationModeLabel(test.participationMode)}`
                  : ""}
                {" · "}
                {test.points} {test.points === 1 ? "punto" : "puntos"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                onClick={() => onMoveTest(index, -1)}
                disabled={index === 0 || cloning}
                title="Mover arriba"
                className="rounded-lg p-2 text-[#718176] hover:bg-[#F6EEDC] disabled:opacity-20"
              >
                <ArrowUp size={17} />
              </button>

              <button
                onClick={() => onMoveTest(index, 1)}
                disabled={index === tests.length - 1 || cloning}
                title="Mover abajo"
                className="rounded-lg p-2 text-[#718176] hover:bg-[#F6EEDC] disabled:opacity-20"
              >
                <ArrowDown size={17} />
              </button>

              <button
                onClick={() => onDeleteTest(test.id)}
                disabled={deletingTestId !== null || cloning}
                title={
                  deletingTestId === test.id
                    ? "Eliminando prueba..."
                    : "Eliminar prueba"
                }
                className="rounded-lg p-2 text-[#C76D5B] hover:bg-[#FBE5DF] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 size={17} />
              </button>

              <button
                type="button"
                onClick={() => onCloneTest(test)}
                disabled={cloning || adding || catalogActionBusy || deletingTestId !== null}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold hover:bg-[#F6EEDC] disabled:opacity-40"
              >
                <Copy size={15} aria-hidden="true" />
                {cloningTestId === test.id ? "Clonando…" : "Clonar"}
              </button>

              <button
                onClick={() => onEditTest(test)}
                disabled={cloning}
                className="ml-1 rounded-lg bg-[#173F32] px-4 py-2 text-xs font-bold text-white hover:bg-[#245642] disabled:opacity-40"
              >
                Editar
              </button>
            </div>
          </article>
        ))}
      </div>

      {tests.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-[#A9B8AA] p-12 text-center">
          <span className="text-4xl">🎯</span>
          <p className="mt-3 font-black">¡Todavía no hay pruebas!</p>
          <p className="mt-1 text-sm text-[#829487]">
            Añade tu primera prueba para empezar.
          </p>
        </div>
      )}
    </div>
  );
}
