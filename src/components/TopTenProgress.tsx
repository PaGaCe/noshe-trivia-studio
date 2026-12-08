import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { ParticipationMode } from "@/lib/domain";
import { collectTopTenHits, readTopTen, TOP_TEN_SIZE } from "@/lib/rounds";

function progressDocument(sessionId: string, testId: string, mode: "individual" | "team", ownerId: string) {
  return doc(db, "sessions", sessionId, "topTen", testId, mode === "individual" ? "players" : "teams", ownerId);
}

export function usePublishTopTenProgress({ sessionId, testId, mode, solution, answers }: {
  sessionId: string;
  testId: string;
  mode: ParticipationMode;
  solution: string;
  answers: { authUid: string; teamId: string | null; value: string }[];
}) {
  const published = useRef<{ scope: string; hits: Map<string, Map<number, string>> } | null>(null);

  useEffect(() => {
    if (!sessionId || !testId || !solution || mode === "oral") return;
    const scope = `${sessionId}/${testId}/${mode}`;
    if (published.current?.scope !== scope) published.current = { scope, hits: new Map() };
    const previous = published.current.hits;
    const targetMode = mode;
    const hits = collectTopTenHits(readTopTen(solution), mode === "individual"
      ? answers.map((answer) => ({ ...answer, teamId: answer.authUid }))
      : answers);

    let cancelled = false;
    let retry: number | undefined;
    async function publish() {
      const results = await Promise.allSettled(Array.from(hits, async ([ownerId, positions]) => {
        const sent = previous.get(ownerId) ?? new Map<number, string>();
        const pending = Array.from(positions).filter(([rank, name]) => sent.get(rank) !== name);
        if (!pending.length) return;
        // Merge each rank so updates from another Host tab cannot remove an earlier hit.
        await setDoc(progressDocument(sessionId, testId, targetMode, ownerId), { hits: Object.fromEntries(pending) }, { merge: true });
        for (const [rank, name] of pending) sent.set(rank, name);
        previous.set(ownerId, sent);
      }));
      if (!cancelled && results.some((result) => result.status === "rejected")) retry = window.setTimeout(publish, 3000);
    }

    void publish();
    return () => {
      cancelled = true;
      window.clearTimeout(retry);
    };
  }, [sessionId, testId, mode, solution, answers]);
}

export function TopTenProgress({ sessionId, testId, mode, ownerId }: {
  sessionId: string;
  testId: string;
  mode: "individual" | "team";
  ownerId: string;
}) {
  const [hits, setHits] = useState<Record<string, unknown>>({});
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!ownerId) return;
    return onSnapshot(progressDocument(sessionId, testId, mode, ownerId), (snapshot) => {
      setHits(snapshot.data()?.hits ?? {});
      setLoadError(false);
    }, () => setLoadError(true));
  }, [sessionId, testId, mode, ownerId]);

  const positions = Array.from({ length: TOP_TEN_SIZE }, (_, index) => {
    const name = hits[index + 1];
    return typeof name === "string" ? name.trim() : "";
  });
  const found = positions.filter(Boolean).length;
  return (
    <section className="mt-4 rounded-xl bg-white/90 p-3 text-[#173F32]" aria-label="Puestos del Top 10">
      <p role="status" className="mb-2 text-sm font-black">
        {loadError ? "No se pudieron cargar los puestos." : `${found}/${TOP_TEN_SIZE} acertados · Faltan ${TOP_TEN_SIZE - found}`}
      </p>
      <ol className="grid grid-cols-2 gap-1.5">
        {positions.map((name, index) => (
          <li key={index} className={`flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs ${name ? "bg-[#DCE9DF] font-black" : "bg-[#F6EEDC] text-[#536859]"}`}>
            <span className="w-5 shrink-0 text-right font-black tabular-nums">{index + 1}.</span>
            <span className="wrap-anywhere">{name || "Por descubrir"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
