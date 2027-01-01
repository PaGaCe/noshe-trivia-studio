import { FieldValue } from "firebase-admin/firestore";
import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { surpriseEnabled } from "@/lib/surprise-policy";

// The TV can confirm playback. Only the presenter can publish the questions.
export async function POST(request: Request) {
  try {
    const body = await readBody(request, 1024);
    if (!body || typeof body !== "object") throw new ApiError(400, "Falta la reproducción.");
    const { sessionId, run, code } = body as Record<string, unknown>;
    if (typeof sessionId !== "string" || !/^[\w-]{1,256}$/.test(sessionId) ||
        typeof run !== "string" || !run || typeof code !== "string" || !/^\d{6}$/.test(code))
      throw new ApiError(400, "Reproducción no válida.");
    const { db, uid } = await identity(request);
    const room = db.collection("sessions").doc(sessionId);
    await db.runTransaction(async tx => {
      const header = await tx.get(room);
      const surprise = header.get("surprise") === true;
      if (!header.exists || header.get("accessCode") !== code || (surprise && !surpriseEnabled()))
        throw new ApiError(404, "Sesión no disponible.");
      if (surprise) {
        const screen = await tx.get(room.collection("screens").doc(uid));
        if (screen.get("enabled") !== true) throw new ApiError(403, "Vincula la TV.");
      } else if (header.get("hostId") !== uid && (await tx.get(room.collection("participants").doc(uid))).exists) {
        throw new ApiError(403, "Confirma la reproducción desde la TV.");
      }
      const stage = surprise ? await tx.get(room.collection("stage").doc("current")) : header;
      const active = stage.get("activeTestData");
      if (stage.get("status") !== "live" || stage.get("activePhase") !== "test" ||
          !active?.isMilOjos || active.observationQuestions !== false || active.observationRun !== run)
        throw new ApiError(409, "La reproducción ya no está activa.");
      if (!active.observationEnded) tx.update(stage.ref, {
        "activeTestData.observationEnded": true,
        ...(surprise ? { revision: FieldValue.increment(1) } : {}),
      });
    });
    return reply({ accepted: true });
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo confirmar el final del vídeo."));
  }
}
