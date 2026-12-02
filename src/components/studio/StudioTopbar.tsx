import { Search } from "lucide-react";
import type { User } from "firebase/auth";
import { navigation } from "./data";

type StudioTopbarProps = {
  activeSection: string;
  search: string;
  authUser: User | null;
  authBusy: boolean;
  onSearchChange: (value: string) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSelectSection: (section: string) => void;
  onOpenMedia: () => void;
};

export function StudioTopbar({
  activeSection,
  search,
  authUser,
  authBusy,
  onSearchChange,
  onSignIn,
  onSignOut,
  onSelectSection,
  onOpenMedia,
}: StudioTopbarProps) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#173F32]/10 px-5 py-5 md:px-10">
        <div>
          <p className="text-xs font-semibold text-[#829487]">
            ¡NOSHE DE TRIVIA! / STUDIO
          </p>
          <h1 className="mt-1 text-xl font-black md:text-2xl">
            {activeSection}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-xl border border-[#173F32]/10 bg-white/60 px-3 py-2 sm:flex">
            <Search size={16} className="text-[#829487]" />
            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Buscar concursos..."
              className="w-36 bg-transparent text-sm outline-none placeholder:text-[#9AA69C]"
            />
          </div>
          {authUser ? (
            <>
              <div className="flex items-center gap-2">
                <button
                  onClick={onSignOut}
                  disabled={authBusy}
                  title="Cerrar sesión"
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#E8BE50] text-sm font-black"
                >
                  {authUser.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName || "Usuario"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (authUser.displayName || authUser.email || "NT")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </button>
                <span className="text-sm font-medium text-[#E8BE50]">
                  {authUser.displayName || authUser.email || "Usuario"}
                </span>
              </div>
              <button
                onClick={onSignOut}
                disabled={authBusy}
                className="flex h-8 w-24 items-center justify-center gap-2 rounded-md bg-white/60 px-3 text-xs font-black text-[#E8BE50] hover:bg-[#E8BE50]/20 transition-colors disabled:opacity-50"
              >
                <span className="sr-only">Cerrar sesión</span>
                <Search size={12} className="hidden md:block" />
                Cerrar sesión
              </button>
            </>
          ) : (
            <button
              onClick={onSignIn}
              disabled={authBusy}
              className="rounded-xl bg-[#E8BE50] px-4 py-2.5 text-xs font-black text-[#173F32] disabled:opacity-50"
            >
              {authBusy ? "Conectando..." : "Entrar con Google"}
            </button>
          )}
        </div>
      </header>

      <nav
        aria-label="Navegación principal móvil"
        className="flex gap-2 overflow-x-auto border-b border-[#173F32]/10 px-5 py-3 md:hidden"
      >
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() =>
                item.label === "Recursos multimedia"
                  ? onOpenMedia()
                  : onSelectSection(item.label)
              }
              aria-current={activeSection === item.label ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
                activeSection === item.label
                  ? "bg-[#173F32] text-white"
                  : "bg-white/60 text-[#718176]"
              }`}
            >
              <Icon size={15} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
