import { readLetterSequence } from "@/lib/domain";
import type { OrderingVideo } from "@/lib/domain";

type LetterSequencePresentationProps = {
  value: string;
  className?: string;
  orderingItems?: OrderingVideo[];
};

export function LetterSequencePresentation({
  value,
  className = "",
  orderingItems,
}: LetterSequencePresentationProps) {
  const letters = readLetterSequence(value);
  const yearsByLetter = new Map<OrderingVideo["letter"], string>();
  orderingItems?.forEach((item) =>
    yearsByLetter.set(item.letter, item.year),
  );

  return (
    <div
      className={`noshe-word-chain noshe-letter-sequence ${className}`}
      aria-label={`Orden: ${letters
        .map((letter) => {
          const year = yearsByLetter.get(letter);
          return year ? `${letter}, ${year}` : letter;
        })
        .join(", ")}`}
    >
      {letters.map((letter, index) => (
        <span key={`${index}-${letter}`} className="contents">
          {index > 0 && (
            <span className="noshe-word-chain__connector" aria-hidden="true">
              →
            </span>
          )}
          <span className="noshe-word-chain__word flex-col">
            <span>{letter}</span>
            {yearsByLetter.get(letter) && (
              <span className="text-[0.42em] font-bold leading-none">
                {yearsByLetter.get(letter)}
              </span>
            )}
          </span>
        </span>
      ))}
    </div>
  );
}
