import { CONTEST_STATUS_LABELS } from "@/lib/contest-opening";
import type { Contest } from "./types";

type ContestsViewProps = {
  contests: Contest[];
  search: string;
  onSearchChange: (value: string) => void;
  onOpenContest: (contest: Contest) => void;
};

export function ContestsView({
  contests,
  search,
  onSearchChange,
  onOpenContest,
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
          <button
            type="button"
            key={contest.id}
            onClick={() => onOpenContest(contest)}
            className="group rounded-3xl bg-white/80 p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div
              className={`flex h-24 items-center justify-between rounded-2xl ${contest.color} px-5 text-4xl`}
            >
              <span>{contest.icon}</span>
              <span className="rounded-full bg-white/60 px-3 py-1 text-[10px] font-black text-[#37664B]">
                {contest.category}
              </span>
            </div>
            <h3 className="mt-5 text-lg font-black group-hover:text-[#557665]">
              {contest.name}
            </h3>
            <p className="mt-2 min-h-10 text-sm leading-relaxed text-[#718176]">
              {contest.subtitle}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#173F32]/10 pt-4 text-xs font-bold">
              <span className="text-[#829487]">{contest.tests} pruebas</span>
              <span
                className={
                  contest.status === "published"
                    ? "text-[#37664B]"
                    : "text-[#96732D]"
                }
              >
                {CONTEST_STATUS_LABELS[contest.status]}
              </span>
            </div>
          </button>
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
