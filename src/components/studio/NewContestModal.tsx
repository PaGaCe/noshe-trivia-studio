import { X } from "lucide-react";

type NewContestModalProps = {
  newName: string;
  busy: boolean;
  onNameChange: (value: string) => void;
  onClose: () => void;
  onCreate: () => void;
};

export function NewContestModal({
  newName,
  busy,
  onNameChange,
  onClose,
  onCreate,
}: NewContestModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102D24]/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-[#F6EEDC] p-7 shadow-2xl">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <span className="text-3xl">🎉</span>
            <h2 className="mt-3 text-2xl font-black">¡Nuevo concurso!</h2>
            <p className="mt-1 text-sm text-[#829487]">
              Vamos a ponerle nombre a esta aventura.
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded-xl p-2 hover:bg-black/5 disabled:opacity-40"
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>

        <label className="mb-2 block text-sm font-bold">
          Nombre del concurso
        </label>
        <input
          autoFocus
          disabled={busy}
          value={newName}
          onChange={(event) => onNameChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !busy) onCreate();
          }}
          placeholder="Ej. La noche de los cracks..."
          className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#173F32] disabled:opacity-60"
        />

        <div className="mt-7 flex gap-3">
          <button
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-xl border border-[#173F32]/15 px-4 py-3 text-sm font-bold hover:bg-white disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            onClick={onCreate}
            disabled={!newName.trim() || busy}
            className="flex-1 rounded-xl bg-[#173F32] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#245642] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Creando..." : "Crear concurso"}
          </button>
        </div>
      </div>
    </div>
  );
}
