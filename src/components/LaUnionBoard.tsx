import type { CSSProperties } from "react";
import { LA_UNION_LETTERS, LA_UNION_NUMBERS, readLaUnionPairs, type LaUnionLabels, type LaUnionPairs } from "@/lib/domain";

type Props = {
  labels: LaUnionLabels;
  solution?: LaUnionPairs;
  panelStyle: CSSProperties;
};

const column = "row-span-5 row-start-1 grid grid-rows-subgrid";
const card = "flex min-w-0 items-center gap-[.55em] px-[.55em] py-[.31em] text-left font-bold leading-tight";
const badge = "grid size-[1.65em] shrink-0 place-items-center rounded-[.38em] font-black";
const letterBadge = `bg-[var(--look-primary)] text-[color:var(--look-on-primary)] ${badge}`;
const numberBadge = `bg-[var(--look-background)] text-[color:var(--look-on-background)] ${badge}`;

export function LaUnionBoard({ labels, solution, panelStyle }: Props) {
  const numbers = solution ? LA_UNION_LETTERS.map((letter) => solution[letter]) : LA_UNION_NUMBERS;

  return (
    <section aria-label={solution ? "Uniones correctas" : "Opciones para unir"}
      className="mx-auto mt-5 grid max-w-6xl grid-cols-2 grid-rows-[repeat(5,auto)] gap-x-4 gap-y-2 text-[clamp(.875rem,2.2vw,2.25rem)] md:mt-7 md:gap-x-14 md:gap-y-3">
      <ol aria-label="Opciones de la izquierda" className={`col-start-1 ${column}`}>
        {LA_UNION_LETTERS.map((letter) => (
          <li key={letter} style={panelStyle} className={`relative ${card}`}>
            <span className={letterBadge}>{letter}</span>
            {labels.letters[letter].trim() !== letter && (
              <span className="min-w-0 wrap-anywhere">{labels.letters[letter]}</span>
            )}
            {solution && (
              <span aria-hidden="true" className="absolute top-1/2 left-full w-4 -translate-y-1/2 text-center md:w-14">→</span>
            )}
          </li>
        ))}
      </ol>
      <ol aria-label="Opciones de la derecha" className={`col-start-2 ${column}`}>
        {numbers.map((number, index) => (
          <li key={LA_UNION_LETTERS[index]} style={panelStyle} className={card}>
            <span className={numberBadge}>{number || "—"}</span>
            {number && labels.numbers[number].trim() !== number && (
              <span className="min-w-0 wrap-anywhere">{labels.numbers[number]}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LaUnionAnswers({ responses, panelStyle }: {
  responses: readonly { id: string; name: string; value: string }[];
  panelStyle: CSSProperties;
}) {
  return (
    <section aria-label="Respuestas de los equipos" className="mx-auto mt-5 flex flex-wrap justify-center gap-3 md:mt-7">
      {responses.length === 0 && <p className="text-center text-lg">Aún no hay respuestas.</p>}
      {responses.map(({ id, name, value }) => {
        const pairs = readLaUnionPairs(value);
        return (
          <article key={id} style={panelStyle} className="grid w-full max-w-[9.625rem] grid-rows-[1fr_auto] px-3 py-4 sm:max-w-[11.25rem]">
            <h2 className="self-center text-lg leading-tight font-black wrap-anywhere md:text-xl">{name}</h2>
            <ol className="mt-3 grid gap-1.5 text-xl leading-none font-black md:text-2xl">
              {LA_UNION_LETTERS.map((letter) => (
                <li key={letter} className="flex items-center justify-center gap-2 rounded-lg bg-black/10 p-1.5 md:gap-3">
                  <span className={letterBadge}>{letter}</span>
                  <span>→</span>
                  <span className={numberBadge}>{pairs[letter] || "—"}</span>
                </li>
              ))}
            </ol>
          </article>
        );
      })}
    </section>
  );
}
