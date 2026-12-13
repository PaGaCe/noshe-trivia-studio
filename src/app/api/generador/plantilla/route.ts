import { ApiError, failure, identity } from "@/lib/contest-generator/firebase-server";

export async function POST(request: Request) {
  try {
    await identity(request, true);
    throw new ApiError(410, "La generación automática de contenido ya no está disponible.");
  } catch (error) { return failure(error); }
}
