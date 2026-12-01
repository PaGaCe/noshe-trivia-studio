import { templates } from "./data";
import type { Contest, Template } from "./types";

type TemplatesViewProps = {
  featured?: Contest;
  templateSearch: string;
  catalogActionBusy: boolean;
  onSearchChange: (value: string) => void;
  onAddTemplate: (template: Template) => void;
};

export function TemplatesView({
  featured,
  templateSearch,
  catalogActionBusy,
  onSearchChange,
  onAddTemplate,
}: TemplatesViewProps) {
  const visibleTemplates = templates.filter((template) =>
    `${template.name} ${template.description}`
      .toLowerCase()
      .includes(templateSearch.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-[#829487]">
            Conjuntos listos para empezar
          </p>
          <h2 className="mt-2 text-3xl font-black">Plantillas</h2>
          <p className="mt-2 max-w-2xl text-sm text-[#718176]">
            Añade una estructura completa de pruebas y personalízala después en
            tu concurso.
          </p>
        </div>
        <input
          value={templateSearch}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar plantillas..."
          className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32] sm:w-64"
        />
      </div>
      {!featured && (
        <p className="rounded-2xl bg-[#F7EBCB] p-4 text-sm font-bold text-[#6F5A20]">
          Selecciona un concurso antes de usar una plantilla.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleTemplates.map((template) => (
          <article
            key={template.id}
            className="flex flex-col rounded-3xl bg-white/80 p-6 shadow-sm"
          >
            <span className="text-4xl">{template.icon}</span>
            <h3 className="mt-5 text-xl font-black">{template.name}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#718176]">
              {template.description}
            </p>
            <p className="mt-4 text-xs font-bold text-[#829487]">
              {template.tests.length} pruebas incluidas
            </p>
            <button
              type="button"
              onClick={() => onAddTemplate(template)}
              disabled={!featured || catalogActionBusy}
              className="mt-5 rounded-xl bg-[#E8BE50] px-4 py-3 text-xs font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {catalogActionBusy ? "Añadiendo..." : "Usar plantilla"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
