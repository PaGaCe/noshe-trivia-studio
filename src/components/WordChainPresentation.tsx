import { readWordChainWords } from "@/lib/domain";

type WordChainPresentationProps = {
  content: string;
  solution: string;
  revealSolution: boolean;
  className?: string;
};

export function WordChainPresentation({
  content,
  solution,
  revealSolution,
  className = "",
}: WordChainPresentationProps) {
  const { first, last } = readWordChainWords(content);
  const words = revealSolution ? [first, solution.trim(), last] : [first, last];

  return (
    <div
      className={`noshe-word-chain${revealSolution ? " noshe-word-chain--solution" : ""} ${className}`}
      aria-label={
        revealSolution
          ? `${first}, ${solution}, ${last}`
          : `${first}, palabra por adivinar, ${last}`
      }
    >
      {words.map((word, index) => (
        <span key={`${index}-${word}`} className="contents">
          {index > 0 && (
            <span className="noshe-word-chain__connector" aria-hidden="true">
              {revealSolution ? "→" : "¿?"}
            </span>
          )}
          <span
            className={`noshe-word-chain__word${!revealSolution && index === 1 ? " noshe-word-chain__word--end" : ""}`}
          >
            {word || (index === 0 ? "Primera palabra" : "Segunda palabra")}
          </span>
        </span>
      ))}
    </div>
  );
}
