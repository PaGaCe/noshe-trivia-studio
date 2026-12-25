export const TELEPHONE_MIN_PLAYERS = 2;
export const TELEPHONE_MAX_PLAYERS = 10;
export const TELEPHONE_MAX_WORD = 100;
export const TELEPHONE_MAX_STROKES = 48;
export const TELEPHONE_BOARD = { width: 800, height: 500 };

export type TelephoneEntry =
  | { kind: "word"; text: string }
  | { kind: "drawing"; paths: string[] };
export type TelephonePlayer = { id: string; name: string; teamId?: string | null };
export type TelephoneContribution = { author: string; entry: TelephoneEntry };
export type TelephoneGroup = { name: string; size: number; contributions: number };
export type TelephoneChain = { players: TelephonePlayer[]; cursor: number; entries: TelephoneContribution[]; durationMs?: number; endsAt?: number;
  groups?: TelephoneGroup[]; groupIndex?: number; revealAt?: number };
export type TelephoneProgress = { id: string; cursor: number; count: number; actorId: string; name: string; kind: TelephoneEntry["kind"] | "done"; endsAt?: number; teamName?: string };

export const TELEPHONE_REVEAL_MS = 5000;

export function telephoneTurnCount(teamSizes: number[]) {
  const largest = Math.max(2, ...teamSizes);
  return largest + largest % 2;
}

export function telephoneTurnOrder(players: TelephonePlayer[], turns: number) {
  return Array.from({ length: turns }, (_, index) => {
    const position = index % players.length;
    // The final definition must not go to the player who saw the original.
    return players[index === turns - 1 && position === 0 ? 1 : position];
  });
}

export function telephoneRevealStep(groups: TelephoneGroup[], elapsed: number) {
  let step = Math.floor(Math.max(0, elapsed) / TELEPHONE_REVEAL_MS);
  for (const [groupIndex, group] of groups.entries()) {
    const slides = Math.max(1, group.contributions);
    if (step < slides) return { groupIndex, entryIndex: group.contributions - step };
    step -= slides;
  }
  return null;
}

export function telephoneProgress(id: string, chain: TelephoneChain): TelephoneProgress {
  const player = chain.players[chain.cursor];
  const last = chain.entries.at(-1)?.entry;
  const group = chain.groups?.[chain.groupIndex ?? 0];
  return { id, cursor: chain.cursor, count: chain.players.length, actorId: player?.id ?? "", name: player?.name ?? "",
    ...(group && player ? { teamName: group.name } : {}),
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
