import { Brain, Sparkles } from "lucide-react";
import type { Contest } from "./types";

type AiLabViewProps = {
  featured?: Contest;
  aiTopic: string;
  aiMechanic: string;
  aiDifficulty: string;
  aiCount: string;
  aiOutput: string;
  aiMechanicIdea: string;
  aiTemplate: string;
  aiError: string;
  aiMessage: string;
  aiReview: string;
  aiBusy: boolean;
  aiMechanicBusy: boolean;
  aiTemplateBusy: boolean;
  aiReviewBusy: boolean;
  onTopicChange: (value: string) => void;
  onMechanicChange: (value: string) => void;
  onDifficultyChange: (value: string) => void;
  onCountChange: (value: string) => void;
  onOutputChange: (value: string) => void;
  onGenerateDraft: () => void;
  onInventMechanic: () => void;
  onGenerateTemplate: () => void;
  onCopyDraft: () => void;
  onReviewDraft: () => void;
  onSaveDraftAsTest: () => void;
  onSaveMechanicAsTest: () => void;
  onSaveQuestionsAsTests: () => void;
};

export function AiLabView({
  featured,
  aiTopic,
  aiMechanic,
  aiDifficulty,
  aiCount,
  aiOutput,
  aiMechanicIdea,
  aiTemplate,
  aiError,
  aiMessage,
  aiReview,
  aiBusy,
  aiMechanicBusy,
  aiTemplateBusy,
  aiReviewBusy,
  onTopicChange,
  onMechanicChange,
  onDifficultyChange,
  onCountChange,
  onOutputChange,
  onGenerateDraft,
  onInventMechanic,
  onGenerateTemplate,
  onCopyDraft,
  onReviewDraft,
  onSaveDraftAsTest,
  onSaveMechanicAsTest,
  onSaveQuestionsAsTests,
}: AiLabViewProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-[#173F32] p-7 text-[#F6EEDC] md:p-9">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8BE50] text-[#173F32]">
            <Sparkles size={28} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#9BB6A0]">
              Laboratorio IA
            </p>
            <h2 className="mt-2 text-3xl font-black">Inventa una prueba</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D7E1D8]">
              Genera un borrador para revisar. La IA propone contenido, pero la
              decisión final siempre es del presentador.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="rounded-3xl bg-white/80 p-6">
          <h3 className="text-xl font-black">Define la idea</h3>
          <label className="mt-5 block text-sm font-bold">
            Tema
            <textarea
              value={aiTopic}
              onChange={(event) => onTopicChange(event.target.value)}
              placeholder="Ej. Cine español de los años 90"
              className="mt-2 min-h-28 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm outline-none focus:border-[#173F32]"
            />
          </label>
          <label className="mt-4 block text-sm font-bold">
            Mecánica
            <select
              value={aiMechanic}
              onChange={(event) => onMechanicChange(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm"
            >
              <option>Preguntas de respuesta libre</option>
              <option>Verdadero o falso</option>
              <option>Elección múltiple</option>
              <option>Ordenar elementos</option>
            </select>
          </label>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Dificultad
              <select
                value={aiDifficulty}
                onChange={(event) => onDifficultyChange(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm"
              >
                <option>Fácil</option>
                <option>Intermedia</option>
                <option>Difícil</option>
              </select>
            </label>
            <label className="text-sm font-bold">
              Preguntas
              <select
                value={aiCount}
                onChange={(event) => onCountChange(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm"
              >
                {[3, 5, 8, 10].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="button"
            onClick={onGenerateDraft}
            disabled={aiBusy || aiTopic.trim().length < 3}
            className="mt-6 w-full rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {aiBusy ? "Generando borrador..." : "Generar borrador"}
          </button>
          <button
            type="button"
            onClick={onInventMechanic}
            disabled={aiMechanicBusy || aiTopic.trim().length < 3}
            className="mt-3 w-full rounded-xl border border-[#173F32]/15 px-5 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {aiMechanicBusy ? "Inventando mecánica..." : "Inventar mecánica"}
          </button>
          <button
            type="button"
            onClick={onGenerateTemplate}
            disabled={aiTemplateBusy || aiTopic.trim().length < 3}
            className="mt-3 w-full rounded-xl border border-[#173F32]/15 px-5 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {aiTemplateBusy ? "Diseñando plantilla..." : "Diseñar plantilla"}
          </button>
          <p className="mt-3 text-xs leading-relaxed text-[#829487]">
            Necesita `OPENAI_API_KEY` configurada en las variables de entorno
            del servidor.
          </p>
          {aiMechanicIdea && (
            <div className="mt-5 rounded-2xl bg-[#F6EEDC] p-4 text-sm leading-relaxed whitespace-pre-wrap">
              <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#96732D]">
                Mecánica propuesta
              </p>
              {aiMechanicIdea}
              <button
                type="button"
                onClick={onSaveMechanicAsTest}
                disabled={!featured}
                className="mt-4 rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white disabled:opacity-40"
              >
                Usar en una prueba
              </button>
            </div>
          )}
          {aiTemplate && (
            <div className="mt-5 rounded-2xl bg-[#EEF3F0] p-4 text-sm leading-relaxed whitespace-pre-wrap">
              <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#37664B]">
                Plantilla propuesta
              </p>
              {aiTemplate}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white/80 p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-black">Borrador para revisar</h3>
              <p className="mt-1 text-xs text-[#829487]">
                No se guardará automáticamente en tu concurso.
              </p>
            </div>
            <Brain size={24} className="text-[#E77D62]" />
          </div>
          {aiError && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-[#FBE5DF] p-4 text-sm font-bold text-[#9B4E3D]"
            >
              {aiError}
            </p>
          )}
          {aiOutput ? (
            <>
              <textarea
                value={aiOutput}
                onChange={(event) => onOutputChange(event.target.value)}
                aria-label="Borrador generado por IA"
                className="mt-5 min-h-80 w-full resize-y rounded-2xl bg-[#F6EEDC] p-5 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-[#E8BE50]"
              />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onCopyDraft}
                  className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white"
                >
                  Copiar borrador
                </button>
                <button
                  type="button"
                  onClick={onReviewDraft}
                  disabled={aiReviewBusy}
                  className="rounded-xl border border-[#173F32]/15 px-4 py-2 text-xs font-black text-[#173F32] disabled:opacity-40"
                >
                  {aiReviewBusy ? "Revisando..." : "Revisar calidad"}
                </button>
                <button
                  type="button"
                  onClick={onSaveDraftAsTest}
                  disabled={!featured}
                  className="rounded-xl bg-[#E8BE50] px-4 py-2 text-xs font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Usar en una prueba
                </button>
                <button
                  type="button"
                  onClick={onSaveQuestionsAsTests}
                  disabled={!featured}
                  className="rounded-xl border border-[#E8BE50] px-4 py-2 text-xs font-black text-[#96732D] disabled:opacity-40"
                >
                  Separar preguntas
                </button>
                {aiMessage && (
                  <span
                    role="status"
                    className="text-xs font-bold text-[#37664B]"
                  >
                    {aiMessage}
                  </span>
                )}
              </div>
              {aiReview && (
                <div className="mt-4 rounded-2xl border border-[#E8BE50]/60 bg-[#FFF8E6] p-5 text-sm leading-relaxed whitespace-pre-wrap">
                  <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#96732D]">
                    Informe de revisión
                  </p>
                  {aiReview}
                </div>
              )}
            </>
          ) : (
            <div className="mt-5 flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-[#173F32]/15 bg-[#F6EEDC] p-6 text-center text-sm text-[#829487]">
              Configura un tema y genera un borrador para empezar.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
