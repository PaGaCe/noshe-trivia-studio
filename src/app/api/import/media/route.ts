import { ApiError, failure, identity } from "@/lib/contest-generator/firebase-server";
import { surpriseEnabled } from "@/lib/surprise-policy";
import type { Binding, VerifiedAsset } from "@/lib/import-converter";
import { readPrivateBytes } from "@/lib/import-storage";

import { readMultipleChoiceContent, readPriceImages } from "@/lib/domain";
import { readCodeClues } from "@/lib/advanced-rounds";

type StoredBinding = Binding & VerifiedAsset & {surprise?:boolean;ownerId:string;contestId:string;testId:string;draftId:string};

function visible(binding: StoredBinding, phase: unknown, active: Record<string,unknown>) {
  if (!JSON.stringify(active).includes("/api/import/media?ref=" + binding.ref)) return false;
  switch (binding.phase) {
    case "solution": return phase === "solution";
    case "completeSong": return phase === "solution" && active.karaokeStage === true;
    case "preview": return phase === "test" && active.whatNextStage === "preview";
    case "fullVideo": return phase === (binding.surprise ? "solution" : "test") && active.whatNextStage === "fullVideo";
    case "clue": return phase === "test" && active.pasitoClueIndex === binding.clueIndex;
    case "play": return phase === "test" || phase === "solution";
    default: return false;
  }
}

function projectedResource(binding:Binding, active:Record<string,unknown>) {
  if (active.mechanicId === "last_standing" && /^standing\.\d+$/.test(binding.field)) return active.mediaUrl;
  if (binding.phase === "clue" || binding.phase === "completeSong") return active.mediaUrl;
  if (binding.field === "solutionUrl" && active.mechanicId === "silhouette") return active.mediaUrl;
  if (["mediaUrl","logoMysteryImageUrl","logoSolutionImageUrl","whatNextPreviewUrl"].includes(binding.field)) return active[binding.field];
  const clip = /^(orderingItems|cinemaItems)\.([A-G])$/.exec(binding.field);
  const clips = clip ? active[clip[1]] : null;
  if (clip && Array.isArray(clips)) return clips.find(item => item.letter === clip[2])?.mediaUrl;
  const content = typeof active.content === "string" ? active.content : "";
  const choice = /^images\.([ABCD])$/.exec(binding.field);
  if (choice && active.mechanicId === "multiple_choice")
    return readMultipleChoiceContent(content).images?.[choice[1] as "A"|"B"|"C"|"D"];
  const clue = /^clues\.([0-3])$/.exec(binding.field);
  if (clue && active.mechanicId === "secret_code") return readCodeClues(content)[Number(clue[1])]?.imageUrl;
  const product = /^products\.([0-4])$/.exec(binding.field);
  if (product && active.isElPrecioJusto) return readPriceImages(active.priceItems)[Number(product[1])]?.mediaUrl;
}

export async function GET(request: Request) {
  try {
    const {db,uid,storage} = await identity(request);
    const params = new URL(request.url).searchParams;
    const ref = params.get("ref") ?? "";
    const sessionId = params.get("session");
    const unavailable = new ApiError(404,"Recurso no disponible.");
    if (!/^[a-f0-9]{64}$/.test(ref) || (sessionId !== null && !/^[a-zA-Z0-9_-]{1,128}$/.test(sessionId))) throw unavailable;
    const binding = (await db.collection("importMedia").doc(ref).get()).data() as StoredBinding | undefined;
    if (!binding || binding.ref !== ref) throw unavailable;
    const contest = db.collection("contests").doc(binding.contestId);
    const session = sessionId ? db.collection("sessions").doc(sessionId) : null;
    async function authorize(asset: StoredBinding) {
      if (asset.surprise) {
        if (!session || !surpriseEnabled()) throw unavailable;
        const [parent,stage,screen,member] = await db.getAll(contest,session.collection("stage").doc("current"),
          session.collection("screens").doc(uid),session.collection("participants").doc(uid));
        if (parent.get("surprise") !== true || parent.get("ownerId") !== asset.ownerId ||
            parent.get("latestSessionId") !== session.id || stage.get("surprise") !== true ||
            stage.get("hostId") !== asset.ownerId || stage.get("contestId") !== asset.contestId ||
            stage.get("status") !== "live" || stage.get("activeTestId") !== asset.testId ||
            !visible(asset,stage.get("activePhase"),stage.get("activeTestData") ?? {})) throw unavailable;
        if (projectedResource(asset,stage.get("activeTestData")) !== "/api/import/media?ref="+asset.ref) throw unavailable;
        if (uid !== asset.ownerId && screen.get("enabled") !== true &&
            (screen.exists || member.get("authUid") !== uid || !asset.contentType.startsWith("image/"))) throw unavailable;
        return;
      }
      // Only a conventional owner may preview outside a live session.
      if (!session && uid !== asset.ownerId) throw unavailable;
      const [parent, test] = await db.getAll(contest,contest.collection("tests").doc(asset.testId));
      if (parent.get("ownerId") !== asset.ownerId || !test.exists ||
          !JSON.stringify(test.data()).includes("/api/import/media?ref=" + ref)) throw unavailable;
      if (!session) return;
      const state = await session.get();
      if (state.get("hostId") !== asset.ownerId || state.get("contestId") !== asset.contestId ||
          state.get("status") !== "live" || state.get("activeTestId") !== asset.testId ||
          !visible(asset,state.get("activePhase"),state.get("activeTestData") ?? {})) throw unavailable;
      if (uid !== asset.ownerId && !(state.get("activeTestData.mechanicId") === "last_standing" &&
          /^standing\.\d+$/.test(asset.field) && state.get("activeTestData.mediaUrl") === "/api/import/media?ref=" + asset.ref)) {
        const participant = await session.collection("participants").doc(uid).get();
        if (participant.get("authUid") !== uid) throw unavailable;
      }
    }
    await authorize(binding);
    const bytes = await readPrivateBytes(storage,binding.draftId,binding.assetId,binding);
    if (!bytes) throw unavailable;
    if (session) await authorize(binding);
    return new Response(new Uint8Array(bytes), {headers:{
      "Content-Type":binding.contentType,"Cache-Control":"private, no-store",
      "X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin",
    }});
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503,"No se pudo leer el recurso."));
  }
}
