import { readLetterSequence } from "@/lib/domain";

type LetterSequencePresentationProps = {
  value: string;
  className?: string;
};

export function LetterSequencePresentation({
  value,
  className = "",
}: LetterSequencePresentationProps) {
  const letters = readLetterSequence(value);

  return (
    <div
      className={`noshe-word-chain noshe-letter-sequence ${className}`}
      aria-label={`Orden: ${letters.join(", ")}`}
    >
      {letters.map((letter, index) => (
        <span key={`${index}-${letter}`} className="contents">
          {index > 0 && (
            <span className="noshe-word-chain__connector" aria-hidden="true">
              →
            </span>
          )}
          <span className="noshe-word-chain__word">{letter}</span>
        </span>
      ))}
    </div>
  );
}
