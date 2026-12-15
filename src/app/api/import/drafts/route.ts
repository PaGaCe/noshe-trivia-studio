import { reserveDraft, getDraft, saveDraft } from "@/lib/import-drafts";
import { importAccess } from "@/lib/import-access";
import { ApiError, failure } from "@/lib/contest-generator/firebase-server";

/** Reserva idempotente privada; no crea ni publica todavía un concurso. */
export async function POST(request: Request) {
  try {
    return await reserveDraft(request, await importAccess(request));
  } catch (error) { return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo completar la operación.")); }
}

export async function GET(request: Request) {
  try {
    return await getDraft(request, await importAccess(request));
  } catch (error) { return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo completar la operación.")); }
}

/** Guarda el manifiesto sin devolver preguntas, soluciones ni metadatos privados. */
export async function PUT(request: Request) {
  try {
    return await saveDraft(request, await importAccess(request));
  } catch (error) { return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo completar la operación.")); }
}
