import type { LivePhase, TestMechanicId } from "./domain";

export const CODE_ATTEMPTS = ["0", "1", "2", "3", "4"] as const;
export const CODE_CLUE_COUNT = 4;
export const CODE_MS = 90_000;
export const AUCTION_CHALLENGE_MS = 30_000;
export const MAX_AUCTION_BID = 30;

export type RoundTeam = { id: string; name: string };
export type RoundResponse = { teamId: string | null; authUid?: string; value: string; submittedAt: number };
export type MapPoint = { lat: number; lng: number };
export type RoundResult = { teamId: string; name: string; points: number; detail: string; point?: MapPoint };
type AuctionBid = { teamId: string; name: string; bid: number };

export type AdvancedState = {
  status?: "ready" | "bidding" | "running" | "closed" | "awarded" | "challenge" | "done";
  auction?: { turnId: string; queue: RoundTeam[]; lastWithdrawal?: string };
  teamIds?: string[];
  turn?: number;
  passed?: number;
  hits?: number;
  teamId?: string;
  bids?: AuctionBid[];
  endsAt?: number;
  outcome?: "won" | "lost";
  results?: RoundResult[];
  scored?: boolean;
  oralBids?: { teamId: string; name: string; bid: number }[];
};

type AdvancedContent = { mechanicId: TestMechanicId; content: string; solution: string; mediaUrl: string; mediaType: string };

export function isAdvancedRound(kind?: TestMechanicId) {
  return kind === "auction" || kind === "hot_potato" || kind === "connections" || kind === "secret_code" || kind === "hidden_ad" || kind === "geo_pin";
}

export function lines(value: string) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export type CodeClue = { text: string; imageUrl: string; imageName: string; imageAlt: string };

export function readCodeClues(content: string): CodeClue[] {
  try {
    const data = JSON.parse(content) as { clues?: unknown } | null;
    if (Array.isArray(data?.clues)) {
      return data.clues.map((clue: Partial<Record<keyof CodeClue, unknown>> | null) => ({
        text: typeof clue?.text === "string" ? clue.text : "",
        imageUrl: typeof clue?.imageUrl === "string" ? clue.imageUrl.trim() : "",
        imageName: typeof clue?.imageName === "string" ? clue.imageName : "",
        imageAlt: typeof clue?.imageAlt === "string" ? clue.imageAlt : "",
      }));
    }
  } catch {
    // Older rounds store one question per line.
  }
  const legacy = content.split(/\r?\n/);
  return (legacy.length <= CODE_CLUE_COUNT ? legacy : lines(content))
    .map((text) => ({ text, imageUrl: "", imageName: "", imageAlt: "" }));
}

export function answerKey(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function connectionGroups(value: string) {
  return lines(value).map((line, index) => {
    const [label, ...words] = line.split("|").map((part) => part.trim());
    return { label, words, ids: words.map((_, word) => (index * 4 + word).toString(16)) };
  });
}

// Alphabetical order keeps the initial 4 × 4 grid independent of the solution order.
export function connectionBoard(value: string) {
  return connectionGroups(value).flatMap(({ words, ids }) => words.map((word, index) => ({ word, groupId: ids[index] })))
    .sort((a, b) => a.word.localeCompare(b.word, "es"));
}

export function connectionHits(value: string, answer: string) {
  const submitted = answer.split("-");
  const board = connectionBoard(value);
  const count = board.length / 4;
  if ((count !== 3 && count !== 4) || submitted.length !== count ||
      !submitted.every((group) => /^[0-9a-f]{4}$/.test(group)) ||
      new Set(submitted.join("")).size !== board.length ||
      Array.from(submitted.join(""), (digit) => parseInt(digit, 16)).some((index) => index >= board.length)) return null;
  return submitted.filter((group) => {
    const source = Array.from(group, (digit) => board[parseInt(digit, 16)]?.groupId).sort().join("");
    return ["0123", "4567", "89ab", "cdef"].includes(source);
  }).length;
}

export function readMapPoint(value: string): MapPoint | null {
  const parts = value.trim().split(/\s*,\s*/);
  if (parts.length !== 2 || parts.some((part) => !/^-?\d+(?:\.\d+)?$/.test(part))) return null;
  const [lat, lng] = parts.map(Number);
  return Math.abs(lat) <= 85.051129 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export function writeMapPoint(point: MapPoint) {
  return point.lat.toFixed(6) + "," + point.lng.toFixed(6);
}

export function mapDistance(a: MapPoint, b: MapPoint) {
  const radians = Math.PI / 180;
  const squared = Math.sin((b.lat - a.lat) * radians / 2) ** 2 +
    Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin((b.lng - a.lng) * radians / 2) ** 2;
  return 12_742_017.6 * Math.asin(Math.sqrt(Math.min(1, squared)));
}

export function distanceLabel(meters: number) {
  return meters < 1000 ? Math.round(meters).toLocaleString("es") + " m"
    : (meters / 1000).toLocaleString("es", { maximumFractionDigits: 2 }) + " km";
}

export function startAuction(contestants: RoundTeam[], first: number, turnId: string): AdvancedState {
  return {
    status: "bidding",
    bids: [],
    auction: { turnId, queue: [...contestants.slice(first), ...contestants.slice(0, first)] },
  };
}

export function advanceAuction(state: AdvancedState, value: number, nextTurnId: string): AdvancedState | null {
  const auction = state.auction;
  const current = auction?.queue[0];
  const bids = state.bids ?? [];
  const leader = bids[0];
  if (state.status !== "bidding" || !auction || !current ||
      !Number.isInteger(value) || value < 0 || value > MAX_AUCTION_BID || (value > 0 && value <= (leader?.bid ?? 0))) return null;

  const queue = auction.queue.slice(1);
  if (value > 0 && leader) queue.push({ id: leader.teamId, name: leader.name });
  const nextBids = value > 0
    ? [{ teamId: current.id, name: current.name, bid: value }, ...bids.filter(({ teamId }) => teamId !== current.id)]
    : bids;
  const winner = nextBids[0];
  const finished = queue.length === 0 || winner?.bid === MAX_AUCTION_BID;

  return {
    ...state,
    status: finished ? winner ? "awarded" : "done" : "bidding",
    bids: nextBids,
    teamId: winner?.teamId ?? "",
    auction: {
      turnId: nextTurnId,
      queue: finished ? [] : queue,
      ...(value === 0 ? { lastWithdrawal: current.name } : {}),
    },
  };
}

export function roundBids(teams: RoundTeam[], responses: RoundResponse[]) {
  const bids = responses.flatMap((response) => {
    const team = teams.find((item) => item.id === response.teamId);
    return team && /^(?:[1-9]|[12][0-9]|30)$/.test(response.value)
      ? [{ teamId: team.id, name: team.name, bid: Number(response.value), submittedAt: response.submittedAt }] : [];
  }).sort((a, b) => b.bid - a.bid || a.submittedAt - b.submittedAt || a.teamId.localeCompare(b.teamId));
  return bids.filter((bid, index) => bids.findIndex(({ teamId }) => teamId === bid.teamId) === index)
    .map(({ teamId, name, bid }) => ({ teamId, name, bid }));
}

export function firstCodeTeam(solution: string, responses: RoundResponse[]) {
  return responses.filter((response) => response.teamId && response.value === solution && response.submittedAt > 0)
    .sort((a, b) => a.submittedAt - b.submittedAt || (a.teamId ?? "").localeCompare(b.teamId ?? ""))[0]?.teamId ?? null;
}

export function rankAdvancedRound(kind: TestMechanicId, solution: string, points: number, teams: RoundTeam[], responses: RoundResponse[], state: AdvancedState, potatoRulesVersion?: number): RoundResult[] {
  const result = (team: RoundTeam, points: number, detail: string) => ({ teamId: team.id, name: team.name, points, detail });
  switch (kind) {
    case "auction":
      return teams.filter(({ id }) => id === state.teamId).map((team) => result(team, state.outcome === "won" ? points : -points, state.outcome === "won" ? "Puja cumplida" : "Puja fallida"));
    case "hot_potato":
      return (state.teamIds ?? []).flatMap((id) => {
        const team = teams.find((entry) => entry.id === id);
        return team ? [result(team, potatoRulesVersion === 2 ? (id === state.teamId ? -1 : 0) : (id === state.teamId ? 0 : points), id === state.teamId ? "Le explotó la patata" : "A salvo")] : [];
      });
    case "secret_code": {
      const first = firstCodeTeam(solution, responses);
      return teams.filter(({ id }) => id === first).map((team) => result(team, points, "Primer código correcto"));
    }
    case "connections": {
      const scored = teams.flatMap((team) => {
        const submitted = responses.find(({ teamId }) => teamId === team.id);
        const hits = submitted ? connectionHits(solution, submitted.value) : null;
        return hits === null ? [] : [{ team, hits }];
      }).sort((a, b) => b.hits - a.hits);
      const count = connectionGroups(solution).length;
      const best = scored[0]?.hits ?? 0;
      return scored.map(({ team, hits }) => result(team,
        count === 3 ? (hits === 3 ? points : 0) : (hits > 0 && hits === best ? points : 0),
        hits + " de " + count + " grupos"));
    }
    case "geo_pin": {
      const target = readMapPoint(solution);
      if (!target) return [];
      const guesses = teams.flatMap((team) => {
        const answer = responses.find(({ teamId }) => teamId === team.id);
        const point = answer && readMapPoint(answer.value);
        return point ? [{ team, point, meters: mapDistance(target, point) }] : [];
      }).sort((a, b) => a.meters - b.meters);
      return guesses.map(({ team, point, meters }, index) => ({ ...result(team, index === 0 || meters === guesses[0].meters ? points : 0, distanceLabel(meters)), point }));
    }
    case "hidden_ad": {
      const accepted = lines(solution).map(answerKey);
      return teams.flatMap((team) => {
        const response = responses.find(({ teamId }) => teamId === team.id);
        return response ? [result(team, accepted.includes(answerKey(response.value)) ? points : 0, response.value)] : [];
      });
    }
    default:
      return [];
  }
}

export function advancedContentError(test: AdvancedContent) {
  switch (test.mechanicId) {
    case "taboo":
      return lines(test.content).length && lines(test.content).every((line) => {
        const [word, ...forbidden] = line.split("|").map(answerKey);
        return word && forbidden.length >= 1 && forbidden.length <= 6 && forbidden.every(Boolean) &&
          new Set([word, ...forbidden]).size === forbidden.length + 1 && line.length <= 300;
      }) ? "" : "Añade una tarjeta por equipo con la palabra y entre una y seis palabras prohibidas, separadas por |.";
    case "auction":
    case "hot_potato":
      return test.content.trim() ? "" : "Escribe la categoría que se mostrará a los equipos.";
    case "connections": {
      const groups = connectionGroups(test.solution);
      const words = groups.flatMap((group) => group.words.map(answerKey));
      return (groups.length === 3 || groups.length === 4) && groups.every(({ label, words }) => label && words.length === 4) &&
        words.every(Boolean) && new Set(words).size === groups.length * 4 && new Set(groups.map(({ label }) => answerKey(label))).size === groups.length
        ? "" : "Configura tres grupos distintos con cuatro palabras diferentes en cada uno.";
    }
    case "secret_code": {
      const clues = readCodeClues(test.content);
      return clues.length === CODE_CLUE_COUNT && clues.every(({ text, imageUrl }) => text.trim() || imageUrl) && /^\d{4}$/.test(test.solution)
        ? "" : "Completa los cuatro acertijos con una pregunta o imagen y escribe el código de cuatro dígitos en el mismo orden.";
    }
    case "hidden_ad":
      return test.mediaUrl && test.mediaType.startsWith("video/") && lines(test.solution).some(answerKey) ? "" : "Elige un vídeo y escribe la respuesta del anuncio.";
    case "geo_pin":
      return test.mediaUrl && test.mediaType.startsWith("image/") && readMapPoint(test.solution) ? "" : "Añade la foto y marca su ubicación exacta en el mapa.";
    default:
      return "";
  }
}

export function projectAdvancedRound(test: AdvancedContent, phase: LivePhase) {
  if (!isAdvancedRound(test.mechanicId)) return null;
  const play = phase === "test";
  const reveal = phase === "solution";
  let content = play || reveal ? test.content : "";
  if (test.mechanicId === "connections") content = phase !== "introduction" ? JSON.stringify(connectionBoard(test.solution).map(({ word }) => word)) : "";
  return {
    content: test.mechanicId === "geo_pin" && !reveal ? "" : content,
    ...(reveal ? { solution: test.solution } : {}),
    ...((play || (reveal && test.mechanicId === "geo_pin")) && (test.mechanicId === "geo_pin" || test.mechanicId === "hidden_ad")
      ? { mediaUrl: test.mediaUrl, mediaType: test.mediaType } : {}),
  };
}

export function readConnectionBoard(content: string): string[] {
  try {
    const values: unknown = JSON.parse(content);
    return Array.isArray(values) ? values.filter((word): word is string => typeof word === "string").slice(0, 16) : [];
  } catch {
    return [];
  }
}

export function formatConnectionAnswer(board: string[], answer: string) {
  const groups = answer.split("-");
  if (![12, 16].includes(board.length) || groups.length !== board.length / 4 ||
      !groups.every((group) => /^[0-9a-f]{4}$/.test(group)) ||
      new Set(groups.join("")).size !== board.length ||
      Array.from(groups.join(""), (digit) => parseInt(digit, 16)).some((index) => index >= board.length)) return "Agrupación incompleta";
  return answer.split("-").map((group) => Array.from(group, (digit) => board[parseInt(digit, 16)]).join(", ")).join(" · ");
}
