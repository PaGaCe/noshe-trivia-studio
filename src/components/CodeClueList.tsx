import { readCodeClues } from "@/lib/advanced-rounds";

export function CodeClueList({ content, projection = false }: { content: string; projection?: boolean }) {
  return (
    <ol className={projection
      ? "mx-auto grid max-w-5xl list-decimal gap-2 pl-6 text-left md:grid-cols-2 md:gap-x-8"
      : "grid list-decimal gap-2 rounded-xl bg-[#F6EEDC] py-3 pl-9 pr-3 text-sm font-bold text-[#173F32]"}>
      {readCodeClues(content).map(({ text, imageUrl, imageAlt }, index) => (
        <li key={index} className={projection ? "rounded-xl bg-white/90 p-3 font-bold text-[#173F32]" : undefined}>
          {text.trim() && <p className="whitespace-pre-wrap wrap-anywhere">{text}</p>}
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt={imageAlt.trim() || `Imagen del acertijo ${index + 1}`}
              className={`mx-auto w-auto max-w-full rounded-lg object-contain ${text.trim() ? "mt-2 " : ""}${projection ? "max-h-[22dvh]" : "max-h-64"}`} />
          )}
        </li>
      ))}
    </ol>
  );
}
