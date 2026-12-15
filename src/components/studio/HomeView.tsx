import { CONTEST_STATUS_LABELS } from "@/lib/contest-opening";
import {
  Brain,
  ChevronRight,
  Clock,
  Gamepad2,
  LayoutTemplate,
  Pencil,
  Pin,
  Plus,
  WandSparkles,
} from "lucide-react";
import type { Contest } from "./types";

type HomeViewProps = {
  featured?: Contest;
  otherContests: Contest[];
  onCreateContest: () => void;
  onOpenEditor: () => void;
  onOpenContests: () => void;
  onSelectContest: (contest: Contest) => void;
  onOpenContest: (contest: Contest) => void;
  onOpenAi: () => void;
  onOpenTemplates: () => void;
};

export function HomeView({
  featured,
  otherContests,
  onCreateContest,
  onOpenEditor,
  onOpenContests,
  onSelectContest,
  onOpenContest,
  onOpenAi,
  onOpenTemplates,
}: HomeViewProps) {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-[#829487]">
            TU CENTRO DE OPERACIONES
          </p>
          <h2 className="text-3xl font-black tracking-tight md:text-4xl">
            ¡A jugar se ha dicho!
          </h2>
          <p className="mt-2 text-sm text-[#718176]">
            Prepara tu próxima noche de preguntas, retos y diversión.
          </p>
        </div>
        <button
          onClick={onCreateContest}
          className="flex items-center gap-2 rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#173F32]/10 transition hover:-translate-y-0.5 hover:bg-[#245642]"
        >
          <Plus size={18} />
          Crear concurso
        </button>
      </div>

      {featured && (
        <div className="relative mb-10 overflow-hidden rounded-[28px] bg-[#173F32] text-[#F6EEDC] shadow-xl shadow-[#173F32]/10">
          <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-48 h-64 w-64 rounded-full bg-[#E8BE50]/10 blur-2xl" />

          <div className="relative grid md:grid-cols-[1.4fr_0.8fr]">
            <div className="p-7 md:p-10">
              <div className="mb-7 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#E8BE50] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#173F32]">
                  ★ Concurso destacado
                </span>
                <span className="rounded-full border border-white/20 px-3 py-1 text-[10px] font-semibold text-[#D6E1D8]">
                  {CONTEST_STATUS_LABELS[featured.status]}
                </span>
              </div>

              <p className="text-sm font-semibold text-[#B9C9BD]">
                TU PRÓXIMA GRAN NOCHE
              </p>
              <h3 className="mt-2 max-w-xl text-4xl font-black leading-tight md:text-5xl">
                {featured.name}
              </h3>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#D6E1D8]">
                {featured.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap gap-5 text-xs font-semibold text-[#D6E1D8]">
                <span className="flex items-center gap-2">
                  <Gamepad2 size={16} className="text-[#E8BE50]" />
                  {featured.tests} pruebas
                </span>
                <span className="flex items-center gap-2">
                  <Clock size={16} className="text-[#E8BE50]" />
                  Último proyecto
                </span>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  onClick={onOpenEditor}
                  className="flex items-center gap-2 rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] transition hover:bg-[#F1D27B]"
                >
                  <Pencil size={16} />
                  {featured.surprise ? "Abrir concurso sorpresa" : "Continuar editando"}
                </button>
              </div>
            </div>

            <div className="flex min-h-[220px] items-center justify-center p-8 md:min-h-full">
              <div className="relative flex h-48 w-48 rotate-[-5deg] items-center justify-center rounded-[42px] border border-white/20 bg-[#E8BE50] text-8xl shadow-2xl shadow-black/20 md:h-56 md:w-56">
                {featured.icon}
                <span className="absolute -right-5 -top-5 flex h-16 w-16 rotate-12 items-center justify-center rounded-full bg-[#E77D62] text-3xl shadow-lg">
                  ✨
                </span>
                <span className="absolute -bottom-5 -left-5 flex h-14 w-14 -rotate-12 items-center justify-center rounded-2xl bg-[#9BB6A0] text-3xl shadow-lg">
                  🎯
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-black">Tus concursos</h3>
          <p className="mt-1 text-sm text-[#829487]">
            Todas tus ideas, listas para convertirse en juego.
          </p>
        </div>
        <button
          onClick={onOpenContests}
          className="flex items-center gap-1 text-sm font-bold text-[#557665] hover:text-[#173F32]"
        >
          Ver todos <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {otherContests.map((contest) => (
          <article
            key={contest.id}
            className="group overflow-hidden rounded-2xl border border-[#173F32]/10 bg-white/75 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#173F32]/10"
          >
            <div
              className={`relative flex h-36 items-center justify-center ${contest.color}`}
            >
              <span className="text-7xl transition duration-300 group-hover:scale-110">
                {contest.icon}
              </span>
              <span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-[10px] font-black text-[#173F32]">
                {contest.category}
              </span>
              <button
                onClick={() => onSelectContest(contest)}
                title="Destacar concurso"
                className="absolute right-3 top-3 rounded-full bg-white/80 p-2 text-[#173F32] opacity-0 transition hover:bg-white group-hover:opacity-100"
              >
                <Pin size={16} />
              </button>
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-black">{contest.name}</h4>
                <button
                  onClick={() => onOpenContest(contest)}
                  aria-label={`Abrir ${contest.name}`}
                  title="Abrir concurso"
                  className="rounded-lg p-1 text-[#829487] hover:bg-[#F6EEDC] hover:text-[#173F32]"
                >
                  <ChevronRight size={19} />
                </button>
              </div>
              <p className="mt-2 min-h-10 text-xs leading-relaxed text-[#829487]">
                {contest.subtitle}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-[#173F32]/10 pt-4">
                <span className="text-xs font-semibold text-[#718176]">
                  {contest.tests} pruebas
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                    contest.status === "published"
                      ? "bg-[#DCE9DF] text-[#37664B]"
                      : "bg-[#F7EBCB] text-[#96732D]"
                  }`}
                >
                  {CONTEST_STATUS_LABELS[contest.status]}
                </span>
              </div>
            </div>
          </article>
        ))}

        <button
          onClick={onCreateContest}
          className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#A9B8AA] bg-white/30 p-6 text-center transition hover:border-[#173F32] hover:bg-white/60"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8BE50] text-[#173F32]">
            <Plus size={27} />
          </div>
          <span className="font-black">Crear otro concurso</span>
          <span className="mt-2 text-xs text-[#829487]">
            Empieza una nueva aventura.
          </span>
        </button>
      </div>

      <div className="mt-12">
        <h3 className="text-xl font-black">¿Qué vamos a preparar hoy?</h3>
        <p className="mt-1 text-sm text-[#829487]">
          Herramientas rápidas para poner en marcha tus ideas.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <button
            onClick={onOpenAi}
            className="flex items-center gap-4 rounded-2xl bg-[#E8BE50] p-5 text-left transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/50">
              <WandSparkles size={24} />
            </div>
            <div>
              <p className="font-black">Inventar una prueba</p>
              <p className="mt-1 text-xs text-[#5D573C]">
                Crear una mecánica desde una idea.
              </p>
            </div>
          </button>

          <button
            onClick={onOpenAi}
            className="flex items-center gap-4 rounded-2xl bg-[#E77D62] p-5 text-left text-white transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
              <Brain size={24} />
            </div>
            <div>
              <p className="font-black">Generar preguntas</p>
              <p className="mt-1 text-xs text-white/80">
                Crear contenido con ayuda de IA.
              </p>
            </div>
          </button>

          <button
            onClick={onOpenTemplates}
            className="flex items-center gap-4 rounded-2xl bg-[#9BB6A0] p-5 text-left transition hover:-translate-y-1 hover:shadow-lg sm:col-span-2 xl:col-span-1"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/40">
              <LayoutTemplate size={24} />
            </div>
            <div>
              <p className="font-black">Ver plantillas</p>
              <p className="mt-1 text-xs text-[#405B49]">
                Usar una estructura reutilizable.
              </p>
            </div>
          </button>
        </div>
      </div>
    </>
  );
}
