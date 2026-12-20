import { FieldValue } from "firebase-admin/firestore";
import { CODE_ATTEMPTS } from "@/lib/advanced-rounds";
import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { surpriseEnabled } from "@/lib/surprise-policy";

function isId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(value);
}

export async function POST(request: Request) {
  try {
    const body = await readBody(request, 1024);
    if (!body || typeof body !== "object") throw new ApiError(400, "Intento no válido.");
    const { sessionId, testId, attempt, value } = body as Record<string, unknown>;
    if (!isId(sessionId) || !isId(testId) || typeof value !== "string" || !/^\d{4}$/.test(value) ||
      typeof attempt !== "string" || !CODE_ATTEMPTS.some(slot => slot === attempt)) {
      throw new ApiError(400, "Escribe un código de cuatro cifras.");
    }

    const { db, uid } = await identity(request);
    const session = db.collection("sessions").doc(sessionId);
    const unavailable = () => new ApiError(404, "Prueba no disponible para este participante.");
    await db.runTransaction(async tx => {
      const [room, member] = await tx.getAll(session, session.collection("participants").doc(uid));
      if (!room.exists || member.get("authUid") !== uid) throw unavailable();
      const surprise = room.get("surprise") === true;
      if (surprise && !surpriseEnabled()) throw unavailable();
      const state = surprise ? (await tx.get(session.collection("stage").doc("current"))).data() : room.data();
      const active = state?.activeTestData;
      if (!state || active?.mechanicId !== "secret_code" || state.activeTestId !== testId) throw unavailable();
      if (state.status !== "live" || state.activePhase !== "test" || state.paused ||
        (active.answerDeadline && active.answerDeadline.toMillis() <= Date.now())) {
        throw new ApiError(409, "La prueba no está aceptando intentos.");
      }

      const mode = active.participationMode || state.settings?.participationMode || "team";
      const teamId = member.get("teamId") ?? null;
      if (mode !== "individual" && (mode !== "team" || !isId(teamId) ||
        (await tx.get(session.collection("teams").doc(teamId))).get("captainUid") !== uid)) throw unavailable();

      const ownerId = mode === "individual" ? uid : teamId;
      const answers = session.collection("answers");
      const attempts = await tx.getAll(...CODE_ATTEMPTS.map(slot => answers.doc(`${testId}_${ownerId}_code_${slot}`)));
      const existing = attempts.find((_, index) => CODE_ATTEMPTS[index] === attempt);
      if (existing?.exists && existing.get("value") === value && existing.get("authUid") === uid) return;
      const next = attempts.findIndex(snapshot => !snapshot.exists);
      if (CODE_ATTEMPTS[next] !== attempt) throw new ApiError(409, "La lista de intentos cambió. Prueba de nuevo.");

      const contestId = room.get("contestId");
      if (!isId(contestId)) throw unavailable();
      const contest = db.collection(surprise ? "surpriseContests" : "contests").doc(contestId);
      const [owner, test] = await tx.getAll(contest, contest.collection("tests").doc(testId));
      if (owner.get("ownerId") !== room.get("hostId")) throw unavailable();
      const solution = test.get("solution");
      if (typeof solution !== "string" || !/^\d{4}$/.test(solution)) throw unavailable();

      const answerRef = attempts[next].ref;
      tx.create(answerRef, {
        testId, teamId, authUid: uid, participantName: member.get("displayName") || "Participante",
        roundKind: "secret_code", attempt, value, reviewed: false, submittedAt: FieldValue.serverTimestamp(),
        correctDigits: Array.from(value, (digit, index) => digit === solution[index]),
      });
      if (surprise) tx.create(session.collection("receipts").doc(answerRef.id), { testId, teamId, clueId: "" });
    });
    return reply({ submitted: true });
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo comprobar el código."));
  }
}
