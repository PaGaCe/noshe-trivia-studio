import { processImport } from "@/lib/import-service";
import { ApiError, failure } from "@/lib/contest-generator/firebase-server";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    return await processImport(request, true);
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo completar la operación."));
  }
}
