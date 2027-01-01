import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { identity, ApiError, readBody, reply, failure } from "@/lib/contest-generator/firebase-server";
import { isPerformanceRound, readPrompts } from "@/lib/rounds";
import { surpriseEnabled } from "@/lib/surprise-policy";

export async function POST(request: Request) {
  try {
    const body = await readBody(request, 1024);
    if (!body || typeof body !== "object") throw new ApiError(400, "Decisión no válida.");
    const { sessionId, turnId, action } = body as Record<string, unknown>;
    if (typeof sessionId !== "string" || !/^[a-zA-Z0-9_-]{1,256}$/.test(sessionId) ||
      typeof turnId !== "string" || !/^[a-zA-Z0-9_-]{1,256}$/.test(turnId) ||
      (action !== "correct" && action !== "skip" && action !== "invalid")) {
      throw new ApiError(400, "Decisión no válida.");
    }
    const { uid, db } = await identity(request);
    const roomRef = db.collection("sessions").doc(sessionId);
    await db.runTransaction(async tx => {
      const room = await tx.get(roomRef);
      const surprise = room.get("surprise") === true;
      if (!room.exists || (surprise && !surpriseEnabled())) throw new ApiError(404, "Sesión no disponible.");
      const stage = surprise ? await tx.get(roomRef.collection("stage").doc("current")) : room;
      const active = stage.get("activeTestData");
      const round = active?.performance;
      const turn = round?.turn;
      if (stage.get("status") !== "live" || stage.get("activePhase") !== "test" ||
        !isPerformanceRound(active?.mechanicId) || !turn || turn.id !== turnId ||
        (turn.endsAt && turn.endsAt.toMillis() <= Date.now())) throw new ApiError(409, "La tarjeta ya se ha cerrado.");
      if (action === "correct") {
        if (room.get("hostId") !== uid) throw new ApiError(403, "Solo el presentador valida aciertos.");
      } else if (!(action === "invalid" && active.mechanicId === "taboo" && room.get("hostId") === uid)) {
        const member = await tx.get(roomRef.collection("participants").doc(uid));
        const team = member.get("teamId");
        const allowed = action === "skip" ? uid === turn.performerUid && team === turn.teamId :
          active.mechanicId === "taboo" && team && team !== turn.teamId;
        if (member.get("authUid") !== uid || !allowed) throw new ApiError(403, "No te corresponde decidir esta tarjeta.");
      }
      const card = (turn.card || 0) + 1;
      const hits = round.teamIds.map((_: string, i: number) => (round.hits?.[i] || 0) + Number(i === round.completed && action === "correct"));
      let nextTurn = null;
      if (card < (turn.cards || 1)) {
        const contest = db.collection(surprise ? "surpriseContests" : "contests").doc(room.get("contestId"));
        const [owner, test] = await tx.getAll(contest, contest.collection("tests").doc(stage.get("activeTestId")));
        if (owner.get("ownerId") !== room.get("hostId")) throw new ApiError(403, "Concurso no disponible.");
        const prompt = readPrompts(test.get("content") || "")[round.completed + card * round.teamIds.length];
        if (!prompt) throw new ApiError(409, "Falta la siguiente tarjeta en el concurso.");
        nextTurn = { ...turn, id: randomUUID(), card };
        tx.create(roomRef.collection("performancePrompts").doc(nextTurn.id), { text: prompt });
      }
      tx.delete(roomRef.collection("performancePrompts").doc(turnId));
      tx.update(stage.ref, { "activeTestData.performance": { ...round, hits, turn: nextTurn,
        completed: round.completed + Number(!nextTurn) }, ...(surprise ? { revision: FieldValue.increment(1) } : {}) });
    });
    return reply({ accepted: true });
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo avanzar la tarjeta."));
  }
}
