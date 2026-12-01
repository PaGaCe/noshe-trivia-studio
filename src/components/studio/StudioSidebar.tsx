import { Settings, Trophy } from "lucide-react";
import { navigation } from "./data";

type StudioSidebarProps = {
  activeSection: string;
  onSelectSection: (section: string) => void;
  onOpenMedia: () => void;
};

export function StudioSidebar({
  activeSection,
  onSelectSection,
  onOpenMedia,
}: StudioSidebarProps) {
  return (
    <aside className="hidden w-[255px] shrink-0 flex-col bg-[#173F32] px-5 py-7 text-[#F6EEDC] md:flex">
      <div className="mb-12">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8BE50] text-2xl">
            🎉
          </div>
          <div>
            <p className="text-lg font-black leading-tight">¡Noshe de</p>
            <p className="text-lg font-black leading-tight text-[#E8BE50]">
              Trivia!
            </p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#B9C9BD]">
              Studio
            </p>
          </div>
        </div>
      </div>

      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#9BB6A0]">
        Espacio de trabajo
      </p>

      <nav className="flex flex-col gap-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.label;

          return (
            <button
              key={item.label}
              onClick={() =>
                item.label === "Recursos multimedia"
                  ? onOpenMedia()
                  : onSelectSection(item.label)
              }
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                active
                  ? "bg-[#F6EEDC] text-[#173F32]"
                  : "text-[#D7E1D8] hover:bg-white/10"
              }`}
            >
              <Icon size={18} />
              {item.label}
              {item.label === "Laboratorio IA" && (
                <span className="ml-auto rounded-full bg-[#E8BE50] px-2 py-0.5 text-[9px] font-black text-[#173F32]">
                  IA
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-white/15 bg-white/5 p-4">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8BE50] text-[#173F32]">
          <Trophy size={19} />
        </div>
        <p className="text-sm font-bold">¡Que empiece el juego!</p>
        <p className="mt-1 text-xs leading-relaxed text-[#C2D0C5]">
          Tus mejores ideas pueden convertirse en grandes concursos.
        </p>
      </div>

      <button
        onClick={() => onSelectSection("Configuración")}
        className="mt-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#D7E1D8] hover:bg-white/10"
      >
        <Settings size={18} />
        Configuración
      </button>
    </aside>
  );
}
