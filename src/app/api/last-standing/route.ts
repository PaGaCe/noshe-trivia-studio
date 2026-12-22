import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { advanceStanding, LAST_STANDING_DEFAULT_MS, readStandingImages, standingImagesReady, standingView,
  type StandingImage, type StandingState, type StandingView } from "@/lib/last-standing";
import { parseRoundDuration } from "@/lib/rounds";
import { surpriseEnabled } from "@/lib/surprise-policy";

const validId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(value);
const unavailable = () => new ApiError(404, "La prueba no está disponible.");
const changed = () => new ApiError(409, "El turno ya ha cambiado.");

export async function POST(request: Request) {
  try {
    const body = await readBody(request, 1024);
    if (!body || typeof body !== "object") throw new ApiError(400, "Acción no válida.");
    const { sessionId, testId, action, id, turn } = body as Record<string, unknown>;
    if (!validId(sessionId) || !validId(testId) || typeof action !== "string" ||
      !["start", "answer", "correct", "incorrect", "timeout", "resume", "draw"].includes(action)) throw new ApiError(400, "Acción no válida.");
    const { uid, db } = await identity(request, true);
    const roomRef = db.collection("sessions").doc(sessionId);
    const privateRef = roomRef.collection("private").doc("lastStanding");
    const result = await db.runTransaction(async tx => {
      const room = await tx.get(roomRef);
      const surprise = room.get("surprise") === true;
      if (!room.exists || room.get("hostId") !== uid || (surprise && !surpriseEnabled())) throw unavailable();
      const stage = surprise ? await tx.get(roomRef.collection("stage").doc("current")) : room;
      const active = stage.get("activeTestData");
      if (stage.get("status") !== "live" || stage.get("activePhase") !== "test" ||
        stage.get("activeTestId") !== testId || active?.mechanicId !== "last_standing") throw unavailable();
      const progress = active.lastStanding as StandingView | undefined;
      if (action === "start" ? Boolean(progress) : !progress || progress.id !== id || progress.turn !== turn) throw changed();
      const loadBank = async () => {
        const contestId: unknown = room.get("contestId");
        if (!validId(contestId)) throw unavailable();
        const contest = db.collection(surprise ? "surpriseContests" : "contests").doc(contestId);
        const [owner, test] = await tx.getAll(contest, contest.collection("tests").doc(testId));
        if (owner.get("ownerId") !== uid || test.get("mechanicId") !== "last_standing") throw unavailable();
        return { images: readStandingImages(test.get("content") || ""),
          ms: parseRoundDuration(test.get("duration") || "") || LAST_STANDING_DEFAULT_MS };
      };
      let next: StandingState;
      let images: StandingImage[];
      if (action === "start") {
        const bank = await loadBank();
        images = bank.images;
        if (!standingImagesReady(images)) throw new ApiError(409, "Configura al menos dos imágenes distintas con sus respuestas en Studio.");
        const [teamDocs, members] = await Promise.all([tx.get(roomRef.collection("teams")), tx.get(roomRef.collection("participants"))]);
        const joined = members.docs.filter(member => member.get("connected") === true && member.get("authUid") === member.id)
          .sort((a, b) => (a.get("joinedAt")?.toMillis?.() ?? 0) - (b.get("joinedAt")?.toMillis?.() ?? 0) || a.id.localeCompare(b.id));
        const ms = bank.ms;
        const teams = teamDocs.docs.map(team => ({
          id: team.id, name: String(team.get("name") || "Equipo"), ms,
          players: joined.filter(member => member.get("teamId") === team.id)
            .map(member => ({ id: member.id, name: String(member.get("displayName") || "Participante") })),
        })).filter(team => team.players.length).sort((a, b) => a.name.localeCompare(b.name, "es") || a.id.localeCompare(b.id));
        if (teams.length < 2) throw new ApiError(409, "Conecta al menos a una persona de dos equipos distintos.");
        next = { id: randomUUID(), turn: 0, index: 0, image: 0, endsAt: Date.now() + ms, teams, status: "running" };
      } else {
        const state = (await tx.get(privateRef)).data() as (StandingState & { images: StandingImage[] }) | undefined;
        if (!state || state.id !== id || state.turn !== turn) throw changed();
        images = state.images;
        if (action === "answer") {
          if (state.status !== "running") throw changed();
          return { answer: images[state.image]?.answer || "" };
        }
        const now = Date.now();
        if (action === "resume" || action === "draw") {
          if (state.status !== "exhausted") throw changed();
          if (action === "resume") {
            const updated = (await loadBank()).images;
            if (!standingImagesReady(updated) || !updated[state.image] ||
              images.some((card, index) => updated[index]?.imageUrl !== card.imageUrl || updated[index]?.answer !== card.answer)) {
              throw new ApiError(409, "Conserva las tarjetas anteriores y añade más imágenes al final del banco en Studio.");
            }
            images = updated;
          }
          next = { ...state, turn: state.turn + 1, status: action === "draw" ? "draw" : "running",
            endsAt: action === "draw" ? 0 : Date.now() + state.teams[state.index].ms };
        } else {
          const advanced = advanceStanding(state, action as "correct" | "incorrect" | "timeout", now, images.length);
          if (!advanced) throw changed();
          next = advanced;
        }
      }
      const imageUrl = next.status === "running" ? images[next.image]?.imageUrl : "";
      if (next.status === "running" && !imageUrl) throw new ApiError(409, "Falta la imagen de este turno.");
      tx.set(privateRef, { ...next, images });
      tx.update(stage.ref, {
        "activeTestData.lastStanding": standingView(next), "activeTestData.mediaUrl": imageUrl,
        "activeTestData.mediaType": imageUrl ? "image/webp" : "",
        ...(["winner", "draw"].includes(next.status) ? { activePhase: "solution" } : {}),
        ...(surprise ? { revision: FieldValue.increment(1) } : {}),
      });
      return { accepted: true };
    });
    return reply(result);
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo actualizar el turno."));
  }
}
