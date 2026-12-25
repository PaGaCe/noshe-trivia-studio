import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { identity, ApiError, readBody, reply, failure } from "@/lib/contest-generator/firebase-server";
import { surpriseEnabled } from "@/lib/surprise-policy";
import { roundDuration } from "@/lib/rounds";
import { readTelephoneEntry, telephoneProgress, telephoneRevealStep, telephoneTurnCount, TELEPHONE_MIN_PLAYERS, TELEPHONE_MAX_PLAYERS, TELEPHONE_REVEAL_MS,
  type TelephoneChain, type TelephoneContribution, type TelephoneGroup, type TelephonePlayer, type TelephoneProgress } from "@/lib/telephone";

const validId = (value: unknown): value is string => typeof value === "string" && /^[a-zA-Z0-9_-]{1,256}$/.test(value);
const unavailable = () => new ApiError(404, "La cadena no está disponible.");
const changed = () => new ApiError(409, "El turno ha cambiado.");

export async function POST(request: Request) {
  try {
    const body = await readBody(request, 32_768);
    if (!body || typeof body !== "object") throw new ApiError(400, "Acción no válida.");
    const { sessionId, testId, action, id, cursor, players, value } = body as Record<string, unknown>;
    if (!validId(sessionId) || !validId(testId) || typeof action !== "string" ||
      !["start", "read", "submit", "skip", "expire", "reveal", "history"].includes(action)) throw new ApiError(400, "Acción no válida.");
    const { uid, db } = await identity(request);
    const roomRef = db.collection("sessions").doc(sessionId);
    const privateRef = roomRef.collection("private").doc("telephoneChain");
    const result = await db.runTransaction(async tx => {
      const room = await tx.get(roomRef);
      const surprise = room.get("surprise") === true;
      if (!room.exists || (surprise && !surpriseEnabled())) throw unavailable();
      const stage = surprise ? await tx.get(roomRef.collection("stage").doc("current")) : room;
      const active = stage.get("activeTestData");
      if (stage.get("status") !== "live" || stage.get("activeTestId") !== testId || active?.mechanicId !== "drawing_telephone") throw unavailable();
      const phase = stage.get("activePhase");
      const host = room.get("hostId") === uid;
      const progress = active.telephone as TelephoneProgress | undefined;
      const revision = surprise ? { revision: FieldValue.increment(1) } : {};
      if (action === "start") {
        if (!host) throw unavailable();
        if (phase !== "test" || progress) throw changed();
        if (!Array.isArray(players) || players.length < TELEPHONE_MIN_PLAYERS || players.length > 200 ||
          !players.every(validId) || new Set(players).size !== players.length) {
          throw new ApiError(400, "Elige al menos 2 personas distintas.");
        }
        const contestId = room.get("contestId");
        if (!validId(contestId)) throw unavailable();
        const contest = db.collection(surprise ? "surpriseContests" : "contests").doc(contestId);
        const [owner, test, ...members] = await tx.getAll(contest, contest.collection("tests").doc(testId),
          ...players.map(player => roomRef.collection("participants").doc(player)));
        if (owner.get("ownerId") !== uid) throw unavailable();
        if (members.some((member, index) => member.get("authUid") !== players[index] || member.get("connected") !== true)) {
          throw new ApiError(409, "Alguna persona ha dejado de estar disponible.");
        }
        const seed = readTelephoneEntry("word", test.get("content"));
        if (!seed) throw new ApiError(409, "Configura la palabra inicial en Studio.");
        const runId = randomUUID();
        const durationMs = roundDuration("drawing_telephone", String(test.get("duration") ?? ""));
        const byTeam = new Map<string, TelephonePlayer[]>();
        for (const member of members) {
          const team = member.get("teamId") || "";
          const group = byTeam.get(team) ?? [];
          group.push({ id: member.id, name: member.get("displayName") || "Participante" });
          byTeam.set(team, group);
        }
        const groups: TelephoneGroup[] = await Promise.all([...byTeam].map(async ([team, group]) => {
          if (group.length < TELEPHONE_MIN_PLAYERS || group.length > TELEPHONE_MAX_PLAYERS) {
            throw new ApiError(400, "Elige entre 2 y 10 personas por equipo.");
          }
          const name = team ? (await tx.get(roomRef.collection("teams").doc(team))).get("name") : "";
          return { name: name || (team ? "Equipo" : "Cadena individual"), size: group.length, contributions: 0 };
        }));
        const turns = telephoneTurnCount(groups.map(group => group.size));
        const scheduledPlayers = [...byTeam.values()].flatMap(group =>
          Array.from({ length: turns }, (_, index) => group[index % group.length]));
        groups.forEach(group => { group.size = turns; });
        const chain: TelephoneChain = { players: scheduledPlayers, groups, groupIndex: 0,
          entries: [{ author: "", entry: seed }], cursor: 0, durationMs, ...(durationMs ? { endsAt: Date.now() + durationMs } : {}) };
        tx.set(privateRef, { id: runId, ...chain });
        tx.update(stage.ref, { "activeTestData.telephone": telephoneProgress(runId, chain), ...revision });
        return { accepted: true };
      }
      if (!progress || progress.id !== id) throw changed();
      const record = (await tx.get(privateRef)).data();
      if (!record || record.id !== progress.id) throw changed();
      const chain = record as TelephoneChain;
      if (action === "history") {
        if (phase !== "solution") throw unavailable();
        if (surprise && !host) {
          const [player, tv] = await tx.getAll(roomRef.collection("participants").doc(uid), roomRef.collection("screens").doc(uid));
          if (player.get("authUid") !== uid && tv.get("enabled") !== true) throw unavailable();
        }
        if (!chain.revealAt) return { entries: chain.entries };
        const elapsed = Math.max(0, Date.now() - chain.revealAt);
        const groups = chain.groups ?? [{ name: "Cadena individual", size: chain.players.length, contributions: chain.entries.length - 1 }];
        const step = telephoneRevealStep(groups, elapsed);
        if (!step) return { original: chain.entries[0]?.entry };
        const group = groups[step.groupIndex];
        const entries: TelephoneContribution[] = chain.groups
          ? (await tx.get(privateRef.collection("groups").doc(progress.id + "-" + step.groupIndex))).get("entries") ?? []
          : chain.entries;
        return { team: group.name, contribution: entries[step.entryIndex] && step.entryIndex > 0 ? entries[step.entryIndex] : null,
          nextIn: TELEPHONE_REVEAL_MS - (elapsed % TELEPHONE_REVEAL_MS) };
      }
      if (phase !== "test" || cursor !== progress.cursor) throw changed();
      const current = chain.players[chain.cursor];
      if (action === "reveal") {
        if (!host) throw unavailable();
        if (current) throw new ApiError(409, "Termina los turnos antes de revelar la cadena.");
        tx.update(privateRef, { revealAt: Date.now() });
        tx.update(stage.ref, { activePhase: "solution", ...revision });
        return { accepted: true };
      }
      if (!current || (action === "skip" ? !host : action === "expire" ? !host && current.id !== uid : current.id !== uid)) throw unavailable();
      if (action === "expire" && (!chain.endsAt || Date.now() < chain.endsAt)) throw changed();
      if ((action === "read" || action === "submit") && chain.endsAt && Date.now() >= chain.endsAt) throw new ApiError(409, "El tiempo del turno ha terminado.");
      if (action === "read") return { entry: chain.entries.at(-1)?.entry };
      if (action === "submit" && progress.kind !== "done") {
        const entry = readTelephoneEntry(progress.kind, value);
        if (!entry) throw new ApiError(400, progress.kind === "drawing" ? "Dibuja antes de enviar." : "Escribe una palabra o frase breve.");
        chain.entries.push({ author: current.name, entry });
      }
      chain.cursor++;
      const groupIndex = chain.groupIndex ?? 0;
      const groups = chain.groups;
      if (groups && chain.cursor === groups.slice(0, groupIndex + 1).reduce((total, group) => total + group.size, 0)) {
        groups[groupIndex].contributions = chain.entries.length - 1;
        tx.set(privateRef.collection("groups").doc(progress.id + "-" + groupIndex), { entries: chain.entries });
        chain.entries = chain.entries.slice(0, 1);
        chain.groupIndex = groupIndex + 1;
      }
      chain.endsAt = chain.durationMs && chain.cursor < chain.players.length ? Date.now() + chain.durationMs : 0;
      tx.update(privateRef, { cursor: chain.cursor, entries: chain.entries, endsAt: chain.endsAt,
        ...(groups ? { groups, groupIndex: chain.groupIndex } : {}) });
      tx.update(stage.ref, { "activeTestData.telephone": telephoneProgress(progress.id, chain), ...revision });
      return { accepted: true };
    });
    return reply(result);
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo actualizar la cadena. Inténtalo otra vez."));
  }
}
