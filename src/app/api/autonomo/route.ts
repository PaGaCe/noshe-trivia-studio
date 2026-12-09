import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { gameAction, getPlayer, getRoundMedia } from "@/lib/contest-generator/game";
import { asRecord } from "@/lib/contest-generator/model";

function gameId(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
    throw new ApiError(400, "El enlace de la partida no es válido.");
  return id;
}

export async function GET(request: Request) {
  try {
    const id = gameId(request);
    const { db, uid } = await identity(request);
    const params = new URL(request.url).searchParams;
    const clip = params.get("clip");
    const video = params.get("video");
    if (clip !== null || video !== null) {
      if (video !== null && video !== "preview" && video !== "reveal") throw new ApiError(400, "Fragmento de vídeo no válido.");
      const index = video === null ? clip : params.get("round");
      if (index === null || !/^\d{1,2}$/.test(index)) throw new ApiError(400, "Índice de prueba no válido.");
      const bytes = await getRoundMedia(db, id, Number(index), video ?? "audio");
      return new Response(bytes, { headers: {
        "Content-Type": video === null ? "audio/mpeg" : "video/mp4",
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
      } });
    }
    return reply({ ...await getPlayer(db, uid, id), now: Date.now() });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    const id = gameId(request);
    const { db, uid } = await identity(request);
    return reply(await gameAction(db, uid, id, asRecord(await readBody(request))));
  } catch (error) { return failure(error); }
}
