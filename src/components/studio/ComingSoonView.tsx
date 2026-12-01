import { Sparkles } from "lucide-react";

type ComingSoonViewProps = {
  title: string;
  onBackHome: () => void;
};

export function ComingSoonView({ title, onBackHome }: ComingSoonViewProps) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-[#173F32]/10 bg-white/50 p-8 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#E8BE50]">
        <Sparkles size={36} />
      </div>
      <h2 className="text-2xl font-black">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#829487]">
        Esta sección formará parte de tu Studio. Estamos construyendo sus
        herramientas paso a paso.
      </p>
      <button
        onClick={onBackHome}
        className="mt-6 rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white hover:bg-[#245642]"
      >
        Volver al inicio
      </button>
    </div>
  );
}
