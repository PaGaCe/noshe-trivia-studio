import { after } from "next/server";
import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { cancelJob, createJob, listJobs, ownedJob, readSettings, runJob, summary } from "@/lib/contest-generator/jobs";
import { requestDeletion, runDeletion } from "@/lib/contest-generator/deletion";
import { makeGame } from "@/lib/contest-generator/game";
import { asRecord } from "@/lib/contest-generator/model";
import { aiEnabled } from "@/lib/contest-generator/provider";
import { generateStudioContest } from "@/lib/contest-generator/studio-contest";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const { db, uid } = await identity(request, true);
    return reply({ jobs: await listJobs(db, uid), ai: aiEnabled(uid) });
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
      case "create": {
        const job = await createJob(db, uid, readSettings(body.settings), id);
        after(() => runJob(db, uid, id).catch(() => undefined));
        return reply({ job }, 202);
      }
      case "resume": {
        const job = await ownedJob(db, uid, id);
        if (job.status === "deleting") throw new ApiError(409, "El concurso se está borrando.");
        after(() => runJob(db, uid, id).catch(() => undefined));
        return reply({ job: summary(id, job) }, 202);
      }
      case "cancel": return reply({ job: await cancelJob(db, uid, id) });
      case "delete": {
        const result = await requestDeletion(db, uid, id);
        if (result.job) after(() => runDeletion(db, uid, id).catch(() => undefined));
        return reply(result, result.deleted ? 200 : 202);
      }
      case "play": return reply({ gameId: await makeGame(db, uid, id) });
      case "generate-studio": {
        const settings = asRecord(body.settings);
        const name = typeof settings.name === "string" ? settings.name : "";
        const numberSetting = (key: string, fallback: number) => {
          const value = settings[key];
          if (value === undefined) return fallback;
          if (typeof value !== "number") throw new ApiError(400, "Los ajustes numéricos no son válidos.");
          return value;
        };
        const result = await generateStudioContest(db, uid, {
          name,
          count: numberSetting("count", 30),
          easyRatio: numberSetting("easyRatio", 0.3),
          mediumRatio: numberSetting("mediumRatio", 0.5),
          hardRatio: numberSetting("hardRatio", 0.2),
          includeDrafts: settings.includeDrafts === true,
        });
        return reply(result, 201);
      }
      default: throw new ApiError(400, "Operación no válida.");
    }
  } catch (error) { return failure(error); }
}
