import { ApiError, failure, identity, readBody, reply } from "@/lib/contest-generator/firebase-server";
import { catalogGenerators, generateCatalogTest } from "@/lib/contest-generator/catalog-generators";
import { asRecord, difficulties } from "@/lib/contest-generator/model";

export async function POST(request: Request) {
  try {
    await identity(request, true);
    const body = asRecord(await readBody(request));
    if (typeof body.libraryId !== "number" || !catalogGenerators.has(body.libraryId)
      || typeof body.seed !== "string" || !/^[a-f0-9-]{36}$/.test(body.seed)
      || !difficulties.some(difficulty => difficulty === body.difficulty))
      throw new ApiError(400, "Plantilla o dificultad no disponible.");
    const test = generateCatalogTest(body.libraryId, body.seed, body.difficulty as typeof difficulties[number]);
    const logoImages = (body.libraryId === 1 || body.libraryId === 2) && test.logoMysteryImageUrl && test.logoSolutionImageUrl
      ? {
          mystery: { url: test.logoMysteryImageUrl, name: test.logoMysteryImageName, contentType: "image/webp" },
          solution: { url: test.logoSolutionImageUrl, name: test.logoSolutionImageName, contentType: "image/webp" },
        }
      : undefined;
    return reply({ content: test.content, solution: test.solution, ...(logoImages ? { logoImages } : {}) });
  } catch (error) { return failure(error); }
}
