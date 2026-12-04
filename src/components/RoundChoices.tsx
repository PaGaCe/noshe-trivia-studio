import { MULTIPLE_CHOICE_OPTIONS, type MultipleChoiceContent, type MultipleChoiceOption } from "@/lib/domain";

export function RoundChoices({ content, correct, selected, disabled, onSelect }: {
  content: MultipleChoiceContent;
  correct?: string;
  selected?: string;
  disabled?: boolean;
  onSelect?: (letter: MultipleChoiceOption) => void;
}) {
  return (
    <div className="space-y-4">
      <p className="text-xl font-black md:text-3xl">{content.question}</p>
      <div className="grid grid-cols-2 gap-3">
        {MULTIPLE_CHOICE_OPTIONS.map((letter) => {
          const highlight = correct === letter || selected === letter;
          const className = `flex min-w-0 flex-col items-center gap-2 rounded-[var(--look-radius,1rem)] p-3 text-center font-bold ${highlight ? "bg-[var(--look-accent,#E8BE50)] text-[color:var(--look-on-accent,#173F32)]" : "bg-[var(--look-background,#F6EEDC)] text-[color:var(--look-on-background,#173F32)]"}`;
          const choice = <>
            <span className="rounded-lg bg-[var(--look-primary,#173F32)] px-3 py-1 text-lg font-black text-[color:var(--look-on-primary,#F6EEDC)]">{letter}</span>
            {content.images?.[letter] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={content.images[letter]} alt={content.answers[letter] ? "" : `Imagen de la opción ${letter}`} className="max-h-40 w-full rounded-lg object-contain" />
            )}
            {content.answers[letter] && <span className="wrap-break-word">{content.answers[letter]}</span>}
            {correct === letter && <span className="text-xs font-black uppercase">Solución</span>}
          </>;
          return onSelect ? (
            <button key={letter} type="button" className={`${className} disabled:opacity-60`} disabled={disabled} aria-pressed={selected === letter} onClick={() => onSelect(letter)}>{choice}</button>
          ) : <article key={letter} className={className}>{choice}</article>;
        })}
      </div>
    </div>
  );
}
