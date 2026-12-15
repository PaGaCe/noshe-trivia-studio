import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { surpriseEnabled } from "@/lib/surprise-policy";
import { manageSurprise, controlSurprise, resolveSurprise, submitSurpriseTopTen, submitSurpriseBid } from "@/lib/surprise-session";

export async function POST(request:Request) {
  try {
    if (!surpriseEnabled()) throw new ApiError(404,"Operación no disponible.");
    const body = await readBody(request,2048);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400,"Acción no válida.");
    const command = body as Record<string,unknown>;
    const {db,uid,anonymous} = await identity(request,!["redeem","resolve","topTenGuess","auctionBid"].includes(String(command.action)));
    if ((command.action === "redeem" || command.role === "tv") && !anonymous) throw new ApiError(403,"Abre el enlace en una TV sin cuenta de Studio.");
    if (command.action === "auctionBid") return reply(await submitSurpriseBid(db,uid,command));
    if (command.action === "topTenGuess") return reply(await submitSurpriseTopTen(db,uid,command));
    if (command.action === "resolve") return reply(await resolveSurprise(db,uid,command));
    return reply(await (command.action === "open" || command.action === "delete"
      ? manageSurprise(db,uid,command) : controlSurprise(db,uid,command)));
  } catch (error) {
    if (error instanceof ApiError) return failure(error);
    // Firestore can exhaust transaction retries when two commands race.
    const code = error && typeof error === "object" && "code" in error ? error.code : null;
    const failureStatus = code === 10 || code === "ABORTED" ? 409 : 503;
    return failure(failureStatus === 409
      ? new ApiError(409,"Otra acción ha cambiado la sesión. Comprueba el estado antes de reintentar.")
      : new ApiError(503,"No se pudo completar la acción."));
  }
}
