import { after } from "next/server";
import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { cancelJob, listJobs } from "@/lib/contest-generator/jobs";
import { requestDeletion, runDeletion } from "@/lib/contest-generator/deletion";
import { makeGame } from "@/lib/contest-generator/game";
import { asRecord } from "@/lib/contest-generator/model";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const { db, uid } = await identity(request, true);
    return reply({ jobs: await listJobs(db, uid) });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    const { db, uid } = await identity(request, true);
    const body = asRecord(await readBody(request));
    const id = body.id;
    if (typeof id !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))
      throw new ApiError(400, "Identificador no válido.");
    switch (body.action) {
      case "cancel": return reply({ job: await cancelJob(db, uid, id) });
      case "delete": {
        const result = await requestDeletion(db, uid, id);
        if (result.job) after(() => runDeletion(db, uid, id).catch(() => undefined));
        return reply(result, result.deleted ? 200 : 202);
      }
      case "play": return reply({ gameId: await makeGame(db, uid, id) });
      case "create":
      case "resume":
      case "generate-studio":
        throw new ApiError(410, "La generación automática de concursos ya no está disponible.");
      default: throw new ApiError(400, "Operación no válida.");
    }
  } catch (error) { return failure(error); }
}
