import { importCatalog } from "@/lib/import-catalog";
import { ApiError, failure, identity } from "@/lib/contest-generator/firebase-server";

/** Inventario público de mecánicas; no incluye datos de concursos ni contenidos privados. */
export async function GET(request: Request) {
  try {
    await identity(request, true);
    return importCatalog();
  } catch (error) { return failure(error instanceof ApiError ? error : new ApiError(503, "No se pudo completar la operación.")); }
}
