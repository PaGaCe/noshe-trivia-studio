import type { Firestore } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
import { CODE_ATTEMPTS, connectionGroups, rankAdvancedRound } from "@/lib/advanced-rounds";
import { ApiError } from "./firebase-server";
import { jobRef, type PrivateJob } from "./jobs";
import {
  BREAK_SECONDS, INTRO_SECONDS, SOLUTION_SECONDS, WELCOME_SECONDS, mechanics, type Game, type Round, type Settings, type VideoSegment,
} from "./model";
import { readTopTen, rankTopTen, silhouettePointsForClue } from "@/lib/rounds";
import { acceptsAnswer, correctAnswer, revealAnswer, topTenEntries } from "./planner";
import { projectVideo } from "./licensed-video";

export const displayRef = (db: Firestore, id: string) => db.collection("autonomousDisplays").doc(id);
export const privateRef = (db: Firestore, id: string) => db.collection("autonomousGames").doc(id);
type PrivateGame = { ownerId: string; contestId: string; breakAfter: number[]; teamCount: number; playerCount: number };
type Member = { name: string; teamId: string };
type Team = { name: string; captain: string; points: number };
type Entry = { teamId: string; value: string; submittedAt: number; clueIndex?: 0 | 1 };

const openings: Record<Settings["personality"], string> = {
  Gamberra: "¡Que empiece el lío! Móviles listos y toda la suerte del mundo, que al final hará falta.",
  Televisiva: "¡Bienvenidos al concurso! Hoy el escenario es vuestro. Preparad los móviles y vamos a jugar.",
  Andaluza: "¡Buenas! Qué alegría teneros aquí. Vamos al lío y que haya suerte para todos.",
  "Andaluza y gamberra": "¡Vamos al lío, que hoy hemos venido a jugar y a echarnos unas risas!",
  Épica: "Arranca el desafío. Cada acierto os acerca a la victoria. ¡Que comience el concurso!",
  Formal: "Bienvenidas y bienvenidos. Preparad vuestros dispositivos para comenzar el concurso.",
};

function intro(round: Round) {
  const who = round.participation === "team" ? "Responde el capitán." : "Cada persona responde desde su móvil.";
  if (round.pilot) return `Pregunta piloto sin puntos. ${who} Tenéis ${round.duration} segundos.`;
  const rule = round.mechanic === "secret_code" ? "Gana el primer equipo que acierte."
    : round.mechanic === "top_ten" ? "Diez aciertos dan dos puntos. Si nadie completa la lista, la mejor puntuación vale un punto."
    : round.mechanic === "connections" ? (round.public.connections?.length === 12 ? "Puntúa quien complete los tres grupos." : "Ganan los equipos que acierten más grupos.")
    : round.mechanic === "silhouette" ? "Dos puntos con la silueta y uno con la segunda pista."
    : round.mechanic === "what_next" ? "Mirad el fragmento y elegid cómo continúa." : "Un acierto suma puntos al equipo.";
  return `${mechanics[round.mechanic]}. ${who} ${rule} Tenéis ${round.duration} segundos.`;
}

export async function makeGame(db: Firestore, uid: string, contestId: string) {
  const id = randomUUID();
  return db.runTransaction(async tx => {
    const ref = jobRef(db, contestId);
    const job = (await tx.get(ref)).data() as PrivateJob | undefined;
    if (!job || job.ownerId !== uid) throw new ApiError(404, "Concurso desconocido.");
    if (job.status === "deleting") throw new ApiError(409, "El concurso se está borrando.");
    if (job.status !== "completed" || !job.rounds?.length) throw new ApiError(409, "El concurso aún se está preparando.");
    const { rounds, settings, activeGame } = job;
    if (activeGame) {
      const active = await tx.get(displayRef(db, activeGame));
      if (active.exists && active.get("phase") !== "finished") return activeGame;
    }
    const game: Game = {
      name: settings.name, phase: "waiting", index: -1, total: rounds.length, deadline: 0,
      pausedMs: null, revision: 0, standings: [], voice: {
        voice: settings.voice, personality: settings.personality, rate: settings.rate, volume: settings.volume,
        voiceName: settings.voiceName, subtitles: settings.subtitles,
      },
    };
    const breakAfter = Array.from({ length: settings.breaks }, (_, index) =>
      Math.floor((index + 1) * rounds.length / (settings.breaks + 1)) - 1);
    tx.create(displayRef(db, id), game);
    tx.create(privateRef(db, id), { ownerId: uid, contestId, breakAfter, teamCount: 0, playerCount: 0 } satisfies PrivateGame);
    tx.update(ref, { activeGame: id });
    return id;
  });
}

export async function getRoundMedia(db: Firestore, id: string, index: number, segment: VideoSegment | "audio") {
  return db.runTransaction(async tx => {
    const display = (await tx.get(displayRef(db, id))).data() as Game | undefined;
    const unavailable = new ApiError(404, "El recurso no está disponible en esta fase.");
    if (!display || display.index !== index || (display.pausedMs === null && Date.now() >= display.deadline)) throw unavailable;
    const permitted = segment === "audio" ? display.phase === "play" && Boolean(display.recording)
      : display.video?.segment === segment && (segment === "reveal"
        ? display.phase === "solution" : display.phase === "preview" || display.phase === "play");
    if (!permitted) throw unavailable;
    const game = (await tx.get(privateRef(db, id))).data() as PrivateGame | undefined;
    if (!game) throw unavailable;
    const rounds = (await tx.get(jobRef(db, game.contestId))).get("rounds") as Round[] | undefined;
    const round = rounds?.[index];
    const data = segment === "audio" ? round?.audio?.mp3 : round?.video?.[segment]?.mp4;
    if (!data) throw unavailable;
    return Uint8Array.from(Buffer.from(data, "base64"));
  }, { readOnly: true });
}

export async function getPlayer(db: Firestore, uid: string, id: string) {
  const ref = privateRef(db, id);
  const [game, member, teams, display] = await Promise.all([
    ref.get(), ref.collection("members").doc(uid).get(), ref.collection("teams").get(), displayRef(db, id).get(),
  ]);
  if (!game.exists || !display.exists) throw new ApiError(404, "Partida desconocida.");
  const teamList = teams.docs.map(doc => ({ id: doc.id, name: doc.get("name") as string }));
  const player = member.data() as Member | undefined;
  const captain = player ? teams.docs.some(doc => doc.id === player.teamId && doc.get("captain") === uid) : false;
  const state = display.data() as Game | undefined;
  const clueIndex = state?.visual?.clue ?? null;
  const sent: string[] = [];
  if (state?.phase === "play" && player && (state.participation === "individual" || captain)) {
    const owner = state.participation === "team" ? player.teamId : uid;
    const answers = ref.collection("rounds").doc(String(state.index)).collection("answers");
    const attempts = state.mechanic === "secret_code" ? CODE_ATTEMPTS : ["0"];
    const prefix = answerPrefix(owner, clueIndex);
    const rows = await db.getAll(...attempts.map(attempt => answers.doc(prefix + attempt)));
    sent.push(...rows.filter(row => row.exists).map(row => row.id.slice(-1)));
  }
  return { player: player ?? null, captain, teams: teamList, operator: game.get("ownerId") === uid, sent, roundIndex: state?.index ?? -1, clueIndex };
}

function answerPrefix(ownerId: string, clueIndex: 0 | 1 | null) {
  return clueIndex === null ? ownerId + "-" : ownerId + "-visual-" + clueIndex + "-";
}

export async function gameAction(db: Firestore, uid: string, id: string, body: Record<string, unknown>) {
  const ref = privateRef(db, id);
  const display = displayRef(db, id);
  return db.runTransaction(async tx => {
    const [privateSnapshot, snapshot] = await tx.getAll(ref, display);
    const privateGame = privateSnapshot.data() as PrivateGame | undefined;
    const game = snapshot.data() as Game | undefined;
    if (!privateGame || !game) throw new ApiError(404, "Partida desconocida.");
    const now = Date.now();
    const action = body.action;
    if (action === "sync") return { now };
    if (action === "join") {
      const member = ref.collection("members").doc(uid);
      const old = await tx.get(member);
      if (old.exists) return { ok: true };
      if (game.phase !== "waiting") throw new ApiError(409, "La partida ya ha empezado.");
      const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
      if (!name) throw new ApiError(400, "Escribe tu nombre.");
      const playerCount = privateGame.playerCount ?? 0;
      if (playerCount >= 120) throw new ApiError(409, "La sala ha alcanzado 120 participantes.");
      if (typeof body.teamId === "string" && /^[a-f0-9-]{36}$/.test(body.teamId)) {
        const team = await tx.get(ref.collection("teams").doc(body.teamId));
        if (!team.exists) throw new ApiError(404, "Ese equipo no existe.");
        tx.create(member, { name, teamId: team.id });
      } else {
        const teamName = typeof body.teamName === "string" ? body.teamName.trim().slice(0, 40) : "";
        if (!teamName) throw new ApiError(400, "Escribe el nombre del equipo.");
        if (privateGame.teamCount >= 24) throw new ApiError(409, "Ya se han creado 24 equipos.");
        if (game.standings.some(team => team.name.toLocaleLowerCase("es") === teamName.toLocaleLowerCase("es")))
          throw new ApiError(409, "Ya existe un equipo con ese nombre. Selecciónalo para unirte.");
        const team = ref.collection("teams").doc(randomUUID());
        tx.create(team, { name: teamName, captain: uid, points: 0 } satisfies Team);
        tx.create(member, { name, teamId: team.id });
        tx.update(ref, { teamCount: privateGame.teamCount + 1 });
        tx.update(display, { standings: [...game.standings, { name: teamName, points: 0 }] });
      }
      tx.update(ref, { playerCount: playerCount + 1 });
      return { ok: true };
    }

    if (action !== "tick" && action !== "answer" && privateGame.ownerId !== uid)
      throw new ApiError(403, "Esta operación corresponde al mando.");
    if (body.revision !== game.revision) {
      if (action === "tick") return { ok: true };
      throw new ApiError(409, "La partida ha cambiado. Comprueba la fase actual.");
    }

    if (action === "start") {
      if (game.phase !== "waiting" || !privateGame.teamCount) throw new ApiError(409, "Añade al menos un equipo para empezar.");
      const teamNames = game.standings.map(({ name }) => name).join(", ");
      const narration = openings[game.voice.personality] + (teamNames.length < 65 ? " Juegan " + teamNames + "." : "");
      tx.set(display, { ...game, phase: "welcome", deadline: now + WELCOME_SECONDS * 1000, narration, revision: game.revision + 1 });
      return { ok: true };
    }
    const running = game.phase !== "waiting" && game.phase !== "finished";
    if (action === "pause" && running && game.pausedMs === null) {
      tx.update(display, { pausedAt: now, pausedMs: Math.max(0, game.deadline - now), revision: game.revision + 1 });
      return { ok: true };
    }
    if (action === "continue" && running && game.pausedMs !== null) {
      tx.update(display, { pausedAt: null, pausedMs: null, startedAt: (game.startedAt ?? now) + now - (game.pausedAt ?? now), deadline: now + game.pausedMs, revision: game.revision + 1 });
      return { ok: true };
    }
    if (action === "extend" && game.phase === "play" && game.pausedMs === null && now < game.deadline) {
      tx.update(display, { deadline: game.deadline + 15_000, revision: game.revision + 1 });
      return { ok: true };
    }
    if (action === "answer" && (game.phase !== "play" || game.pausedMs !== null || now >= game.deadline))
      throw new ApiError(409, "El envío de respuestas está cerrado.");
    if (action === "tick" && (!running || game.pausedMs !== null || now < game.deadline)) return { ok: true };
    if (!["answer", "tick", "skip", "finish"].includes(String(action)) || !running)
      throw new ApiError(409, "Operación no disponible en esta fase.");

    const rounds = (await tx.get(jobRef(db, privateGame.contestId))).get("rounds") as Round[];
    const round = rounds[game.index];
    const answers = ref.collection("rounds").doc(String(game.index)).collection("answers");
    const clueIndex = game.visual?.clue ?? null;
    if (action === "answer") {
      if (clueIndex !== null && body.clueIndex !== clueIndex)
        throw new ApiError(409, "La pista ha cambiado. Responde a la pista actual.");
      const value = typeof body.value === "string" ? body.value.trim() : "";
      if (!acceptsAnswer(round, value)) throw new ApiError(400, "Comprueba el formato de la respuesta.");
      const member = (await tx.get(ref.collection("members").doc(uid))).data() as Member | undefined;
      if (!member) throw new ApiError(403, "Únete a un equipo para responder.");
      if (round.participation === "team" && (await tx.get(ref.collection("teams").doc(member.teamId))).get("captain") !== uid)
        throw new ApiError(403, "En esta prueba responde el capitán del equipo.");
      const ownerId = round.participation === "team" ? member.teamId : uid;
      const attempt = round.mechanic === "secret_code" && CODE_ATTEMPTS.includes(body.attempt as typeof CODE_ATTEMPTS[number])
        ? String(body.attempt) : "0";
      const prefix = answerPrefix(ownerId, clueIndex);
      const answerRef = answers.doc(prefix + attempt);
      const previous = await tx.get(answerRef);
      if (previous.exists) {
        if (previous.get("value") !== value) throw new ApiError(409, "Ya se registró una respuesta para este intento.");
        return { ok: true };
      }
      const attemptIndex = Number(attempt);
      if (attemptIndex > 0 && !(await tx.get(answers.doc(prefix + (attemptIndex - 1)))).exists)
        throw new ApiError(409, "Envía el intento anterior antes de continuar.");
      tx.create(answerRef, { teamId: member.teamId, value, submittedAt: now, ...(clueIndex === null ? {} : { clueIndex }) } satisfies Entry);
      return { ok: true };
    }

    const { name, total, voice, standings } = game;
    const base = { name, total, voice, standings, index: game.index, pausedMs: null, revision: game.revision + 1 };
    const timed = (phase: Game["phase"], seconds: number, patch: Partial<Game> = {}) => {
      tx.set(display, { ...base, phase, startedAt: now, deadline: now + seconds * 1000, ...patch });
      return { ok: true };
    };
    const advance = () => {
      const index = game.index + 1;
      if (action === "finish" || index >= total) {
        const leaders = standings.filter(team => team.points === standings[0]?.points);
        const narration = leaders.length === 1 ? `¡Enhorabuena a ${leaders[0].name}!`
          : leaders.length ? `¡Empate en cabeza! ${leaders.map(team => team.name).join(", ")}.` : "¡Gracias por jugar!";
        return timed("finished", 0, { narration });
      }
      const next = rounds[index];
      return timed("intro", INTRO_SECONDS, { index, mechanic: next.mechanic, participation: next.participation, narration: intro(next) });
    };
    if (action === "finish" || action === "skip" || game.phase === "welcome" || game.phase === "break") return advance();
    const play = { mechanic: round.mechanic, participation: round.participation, round: round.public };
    const previewSeconds = round.video ? Math.ceil(round.video.preview.durationMs / 1000) + 2 : 0;
    if (game.phase === "intro") {
      if (round.video) return timed("preview", previewSeconds, {
        mechanic: round.mechanic, participation: round.participation, video: projectVideo(round.video, "preview"),
      });
      if (round.visual) return timed("play", Math.floor(round.duration / 2), {
        ...play, visual: { url: round.visual.silhouetteUrl, clue: 0, points: silhouettePointsForClue(0) },
        narration: "Primera pista. " + round.public.question,
      });
      return timed("play", round.duration, {
        ...play,
        ...(round.photo ? { photo: round.photo } : {}),
        ...(round.audio ? { recording: { durationMs: round.audio.durationMs } } : {}),
        narration: round.public.question,
      });
    }
    if (game.phase === "preview" && round.video) {
      return timed("play", round.duration - previewSeconds, {
        ...play, video: projectVideo(round.video, "preview"), narration: round.public.question,
      });
    }
    if (game.phase === "play" && round.visual && clueIndex === 0)
      return timed("play", Math.ceil(round.duration / 2), {
        ...play, visual: { url: round.visual.blurredUrl, clue: 1, points: silhouettePointsForClue(1) },
        narration: "Segunda pista. Podéis volver a responder.",
      });
    if (game.phase === "solution") {
      if (privateGame.breakAfter.includes(game.index)) return timed("break", BREAK_SECONDS, { narration: "¡Descansito! Volvemos en dos minutos." });
      return advance();
    }

    const answerRows = await tx.get(answers.orderBy("submittedAt"));
    const teamRows = await tx.get(ref.collection("teams"));
    const entries = answerRows.docs.map(doc => doc.data() as Entry);
    const teams = teamRows.docs.map(doc => ({ id: doc.id, name: doc.get("name") as string }));
    const topTenResults = round.mechanic === "top_ten"
      ? rankTopTen(readTopTen(round.solution), teams,
        entries.flatMap(entry => topTenEntries(entry.value).map(value => ({ teamId: entry.teamId, value }))))
      : null;
    const connectionResults = round.mechanic === "connections"
      ? rankAdvancedRound("connections", round.solution, round.points, teams, entries, {}) : null;
    const specialResults = topTenResults ?? connectionResults;
    const correct = specialResults ? [] : entries.filter(entry => correctAnswer(round, entry.value));
    const awards = new Map(specialResults?.map(({ teamId, points }) => [teamId, points] as const));
    for (const entry of round.mechanic === "secret_code" ? correct.slice(0, 1) : correct) {
      const points = round.visual && entry.clueIndex !== undefined ? silhouettePointsForClue(entry.clueIndex) : round.points;
      awards.set(entry.teamId, Math.max(awards.get(entry.teamId) ?? 0, points));
    }
    const winners = [...awards.values()].filter(points => points > 0).length;
    const ranked = teamRows.docs.map(doc => {
      const team = doc.data() as Team;
      const points = team.points + (awards.get(doc.id) ?? 0);
      if (points !== team.points) tx.update(doc.ref, { points });
      return { name: team.name, points };
    }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "es"));
    const solution = revealAnswer(round);
    const reaction = round.pilot ? "" : !winners ? "Esta se nos ha resistido." : winners === ranked.length ? "¡Pleno de equipos!"
      : ranked[0]?.name !== standings[0]?.name && ranked[0]?.points !== ranked[1]?.points ? `${ranked[0].name} se pone en cabeza.`
      : winners === 1 ? "¡Solo ha acertado un equipo!" : `Han acertado ${winners} equipos.`;
    return timed("solution", SOLUTION_SECONDS, {
      standings: ranked, mechanic: round.mechanic, participation: round.participation, round: round.public,
      ...(round.source ? { source: round.source } : {}),
      ...(round.photo ? { photo: round.photo } : {}),
      ...(round.video ? { video: projectVideo(round.video, "reveal") } : {}),
      ...(round.visual ? { visual: { url: round.visual.solutionUrl, clue: null, points: 0 } } : {}),
      ...(connectionResults ? {
        connectionGroups: connectionGroups(round.solution).map(({ label, words }) => ({ label, words })),
        connectionResults: connectionResults.map(({ name, detail, points }) => ({ name, detail, points })),
      } : {}),
      ...(topTenResults ? { topTenResults: topTenResults.map(({ name, hits, points }) => ({ name, hits, points })) } : {}),
      solution, explanation: round.explanation, narration: `${solution}. ${round.explanation} ${reaction}`,
    });
  }).catch(async (error: unknown) => {
    // Un tick paralelo puede llegar después de que otra pantalla confirme la transición.
    if (body.action === "tick" && typeof body.revision === "number"
      && error instanceof Error && "code" in error && error.code === 3
      && error.message.includes("Transaction is invalid or closed")) {
      const currentRevision: unknown = (await display.get()).get("revision");
      if (typeof currentRevision === "number" && currentRevision > body.revision) return { ok: true };
    }
    throw error;
  });
}
