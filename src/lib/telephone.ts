export const TELEPHONE_MIN_PLAYERS = 3;
export const TELEPHONE_MAX_PLAYERS = 10;
export const TELEPHONE_MAX_WORD = 100;
export const TELEPHONE_MAX_STROKES = 48;
export const TELEPHONE_BOARD = { width: 800, height: 500 };

export type TelephoneEntry =
  | { kind: "word"; text: string }
  | { kind: "drawing"; paths: string[] };
export type TelephonePlayer = { id: string; name: string };
export type TelephoneChain = { players: TelephonePlayer[]; cursor: number; entries: { author: string; entry: TelephoneEntry }[]; durationMs?: number; endsAt?: number };
export type TelephoneProgress = { id: string; cursor: number; count: number; actorId: string; name: string; kind: TelephoneEntry["kind"] | "done"; endsAt?: number };

export function telephoneProgress(id: string, chain: TelephoneChain): TelephoneProgress {
  const player = chain.players[chain.cursor];
  const last = chain.entries.at(-1)?.entry;
  return { id, cursor: chain.cursor, count: chain.players.length, actorId: player?.id ?? "", name: player?.name ?? "",
    kind: player ? (last?.kind === "drawing" ? "word" : "drawing") : "done", ...(player && chain.endsAt ? { endsAt: chain.endsAt } : {}) };
}

export function readTelephoneEntry(kind: TelephoneEntry["kind"], value: unknown): TelephoneEntry | null {
  if (kind === "word") {
    const text = typeof value === "string" ? value.trim() : "";
    return text && text.length <= TELEPHONE_MAX_WORD && !/[\r\n]/.test(text) ? { kind, text } : null;
  }
  if (!Array.isArray(value) || !value.length || value.length > TELEPHONE_MAX_STROKES) return null;
  const stroke = /^M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3}){1,39}$/;
  return value.every(path => typeof path === "string" && stroke.test(path)) ? { kind, paths: value } : null;
}
