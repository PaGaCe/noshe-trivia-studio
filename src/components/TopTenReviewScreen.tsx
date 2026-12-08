import type { TopTenResult } from "@/lib/rounds";

export function TopTenReviewScreen({ results, scored }: {
  results: TopTenResult[] | null;
  scored: boolean;
}) {
  if (!results) return <p role="status" className="font-bold">Calculando aciertos…</p>;
  if (!results.length) return <p className="font-bold">No hay resultados que mostrar.</p>;

  return (
    <ul className="grid gap-3 text-start sm:grid-cols-2 lg:grid-cols-3" aria-label="Aciertos del Top 10">
      {results.map((result) => (
        <li key={result.teamId} className="min-w-0 rounded-2xl bg-black/10 p-3 md:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="min-w-0 text-lg font-black wrap-anywhere md:text-xl">{result.name}</h3>
            <p className="shrink-0 text-base font-black tabular-nums">{result.hits}/10 aciertos</p>
          </div>
          {scored && <p className="mt-1 text-sm font-bold">+{result.points} {result.points === 1 ? "punto" : "puntos"}</p>}
          {result.correctAnswers?.length ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {result.correctAnswers.map((answer) => (
                <li key={answer} className="max-w-full rounded-lg bg-black/10 px-2 py-1 text-sm font-semibold wrap-anywhere">{answer}</li>
              ))}
            </ul>
          ) : result.hits === 0 && <p className="mt-2 text-sm">Sin aciertos</p>}
        </li>
      ))}
    </ul>
  );
}
