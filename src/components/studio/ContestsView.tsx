import { Copy } from "lucide-react";
import { CONTEST_STATUS_LABELS } from "@/lib/contest-opening";
import type { Contest } from "./types";

type ContestsViewProps = {
  contests: Contest[];
  search: string;
  onSearchChange: (value: string) => void;
  onOpenContest: (contest: Contest) => void;
  onCloneContest: (contest: Contest) => void;
  cloningDisabled: boolean;
};

export function ContestsView({
  contests,
  search,
  onSearchChange,
  onOpenContest,
  onCloneContest,
  cloningDisabled,
}: ContestsViewProps) {
  const visibleContests = contests.filter((contest) =>
    `${contest.name} ${contest.subtitle} ${contest.category}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-[#829487]">
            Tu espacio de trabajo
          </p>
          <h2 className="mt-2 text-3xl font-black">Mis concursos</h2>
          <p className="mt-2 text-sm text-[#718176]">
            Busca, abre y continúa editando tus concursos guardados.
          </p>
        </div>
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar concursos..."
          className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32] sm:w-64"
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleContests.map((contest) => (
          <article
            key={contest.id}
            className="flex flex-col rounded-3xl bg-white/80 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <button
              type="button"
              onClick={() => onOpenContest(contest)}
              aria-label={`Abrir concurso ${contest.name}`}
              className="group flex-1 rounded-3xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32]"
            >
              <span className={`flex h-24 items-center justify-between rounded-2xl ${contest.color} px-5 text-4xl`}>
                <span>{contest.icon}</span>
                <span className="rounded-full bg-white/60 px-3 py-1 text-[10px] font-black text-[#37664B]">
                  {contest.category}
                </span>
              </span>
              <span className="mt-5 block text-lg font-black group-hover:text-[#557665]">
                {contest.name}
              </span>
              <span className="mt-2 block min-h-10 text-sm leading-relaxed text-[#718176]">
                {contest.subtitle}
              </span>
              <span className="mt-4 flex items-center justify-between border-t border-[#173F32]/10 pt-4 text-xs font-bold">
                <span className="text-[#829487]">{contest.tests} pruebas</span>
                <span className={contest.status === "published" ? "text-[#37664B]" : "text-[#96732D]"}>
                  {CONTEST_STATUS_LABELS[contest.status]}
                </span>
              </span>
            </button>
            {contest.firestoreId && !contest.surprise && (
              <div className="px-5 pb-5">
                <button
                  type="button"
                  aria-label={`Clonar concurso ${contest.name}`}
                  onClick={() => onCloneContest(contest)}
                  disabled={cloningDisabled}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#173F32]/20 px-3 py-2 text-sm font-bold text-[#173F32] hover:bg-[#F6EEDC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173F32] disabled:opacity-40"
                >
                  <Copy size={16} aria-hidden="true" /> Clonar concurso
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      {visibleContests.length === 0 && (
        <div className="rounded-3xl border border-dashed border-[#A9B8AA] bg-white/50 p-10 text-center text-sm text-[#829487]">
          No hay concursos que coincidan con la búsqueda.
        </div>
      )}
    </div>
  );
}
