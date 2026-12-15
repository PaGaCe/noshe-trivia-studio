import { importSchema } from "@/lib/import-schema";
import { ApiError, failure, identity } from "@/lib/contest-generator/firebase-server";

/** Contrato de importación convencional. */
export async function GET(request: Request) {
  try {
    await identity(request, true);
    return importSchema();
  } catch (error) { return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo completar la operación.")); }
}
