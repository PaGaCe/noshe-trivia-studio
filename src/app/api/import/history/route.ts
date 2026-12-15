import { processImport } from "@/lib/import-service";
import { ApiError, failure } from "@/lib/contest-generator/firebase-server";

export async function POST(request:Request) {
  try {
    if (request.body !== null) throw new ApiError(400,"Usa el identificador de un borrador sin cuerpo.");
    return await processImport(request,"history");
  } catch (error) {
    return failure(error instanceof ApiError ? error : new ApiError(503,"No se pudo comprobar el historial."));
  }
}
