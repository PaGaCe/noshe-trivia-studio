export const LAST_STANDING_DEFAULT_MS = 90_000;
export const LAST_STANDING_PENALTY_MS = 2_000;
export const LAST_STANDING_MAX_IMAGES = 256;

export type StandingImage = { imageUrl: string; imageName: string; answer: string };
export function readStandingImages(value: string): StandingImage[] {
  try {
    const data: unknown = JSON.parse(value);
    if (!Array.isArray(data)) return [];
    return data.slice(0, LAST_STANDING_MAX_IMAGES).map(row => ({
      imageUrl: typeof row?.imageUrl === "string" ? row.imageUrl.trim() : "",
      imageName: typeof row?.imageName === "string" ? row.imageName : "",
      answer: typeof row?.answer === "string" ? row.answer.trim().slice(0, 250) : "",
    }));
  } catch { return []; }
}

export function standingImagesReady(images: StandingImage[]) {
  return images.length >= 2 && images.every(item => /^(https?:\/\/|\/(?!\/))/.test(item.imageUrl) && item.answer) &&
    new Set(images.map(item => item.imageUrl)).size === images.length;
}

export type StandingTeam = { id: string; name: string; ms: number; players: { id: string; name: string }[] };
type Verdict = "correct" | "incorrect" | "timeout";
export type StandingState = {
  id: string;
  turn: number;
  index: number;
  image: number;
  endsAt: number;
  teams: StandingTeam[];
  status: "running" | "exhausted" | "winner" | "draw";
  verdict?: Verdict;
};
export type StandingView = {
  id: string; turn: number; status: StandingState["status"]; endsAt: number; image: number;
  teamId: string; actorId: string; actorName: string; verdict?: Verdict;
  teams: { id: string; name: string; ms: number; players: number }[];
};

export const standingEligible = (team: StandingTeam) => team.ms > 0 && team.players.length > 0;

export function standingView(state: StandingState): StandingView {
  const team = state.teams[state.index];
  return { id: state.id, turn: state.turn, status: state.status, endsAt: state.endsAt, image: state.image,
    teamId: team.id, actorId: team.players[0]?.id || "", actorName: team.players[0]?.name || "",
    ...(state.verdict ? { verdict: state.verdict } : {}),
    teams: state.teams.map(item => ({ id: item.id, name: item.name, ms: item.ms, players: item.players.length })),
  };
}

export function advanceStanding(state: StandingState, action: Verdict, now: number, imageCount: number): StandingState | null {
  if (state.status !== "running" || (action === "timeout" && now < state.endsAt)) return null;
  const verdict = now >= state.endsAt ? "timeout" : action;
  const teams = state.teams.map((team, index) => index !== state.index ? team : ({
    ...team, ms: Math.max(0, state.endsAt - now - (verdict === "incorrect" ? LAST_STANDING_PENALTY_MS : 0)),
    players: verdict === "incorrect" ? team.players.slice(1) : team.players,
  }));
  const remaining = teams.filter(standingEligible);
  const next = { ...state, teams, turn: state.turn + 1, image: state.image + 1, endsAt: 0, verdict };
  if (remaining.length === 1) return { ...next, index: teams.indexOf(remaining[0]), status: "winner" };
  if (!remaining.length) return { ...next, status: "draw" };
  let index = (state.index + 1) % teams.length;
  while (!standingEligible(teams[index])) index = (index + 1) % teams.length;
  return next.image < imageCount ? { ...next, index, endsAt: now + teams[index].ms } : { ...next, index, status: "exhausted" };
}
