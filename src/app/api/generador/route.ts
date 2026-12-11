export const maxDuration = 60;

function crash(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return Response.json({ error: `Error del servidor: ${message}`.slice(0, 500) }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    const { identity, reply, failure } = await import("@/lib/contest-generator/firebase-server");
    const { listJobs } = await import("@/lib/contest-generator/jobs");
    const { aiEnabled } = await import("@/lib/contest-generator/provider");
    try {
      const { db, uid } = await identity(request, true);
      return reply({ jobs: await listJobs(db, uid), ai: aiEnabled(uid) });
    } catch (error) { return failure(error); }
  } catch (error) { return crash(error); }
}

export async function POST(request: Request) {
  try {
    const { after } = await import("next/server");
    const { ApiError, identity, readBody, reply, failure } = await import("@/lib/contest-generator/firebase-server");
    const { cancelJob, createJob, listJobs, ownedJob, readSettings, runJob, summary } = await import("@/lib/contest-generator/jobs");
    const { requestDeletion, runDeletion } = await import("@/lib/contest-generator/deletion");
    const { makeGame } = await import("@/lib/contest-generator/game");
    const { asRecord } = await import("@/lib/contest-generator/model");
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
        default: throw new ApiError(400, "Operación no válida.");
      }
    } catch (error) { return failure(error); }
  } catch (error) { return crash(error); }
}
