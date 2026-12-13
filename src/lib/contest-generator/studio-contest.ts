import { createHash, randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { catalogDraftIds, catalogGenerators, generateCatalogTest } from "./catalog-generators";
import { initialTests } from "@/components/studio/data";
import { readTestMechanicId } from "@/lib/domain";
import { readMechanicTitle } from "@/components/studio/data";
import { ApiError } from "./firebase-server";
import { difficulties, type Difficulty } from "./model";
import { canActivateTest } from "@/lib/test-readiness";

function seededRandom(seed: string) {
  let index = 0;
  return (limit: number) => createHash("sha256").update(seed).update(String(index++)).digest().readUInt32BE() % limit;
}

function shuffle<T>(values: T[], next: (limit: number) => number) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

type GenerateOptions = {
  name: string;
  count: number;
  easyRatio: number;
  mediumRatio: number;
  hardRatio: number;
  includeDrafts: boolean;
};

export async function generateStudioContest(db: Firestore, uid: string, options: GenerateOptions) {
  const { count, includeDrafts } = options;
  const name = options.name.trim();
  if (!name || name.length > 70 || !Number.isInteger(count) || count < 1 || count > 40)
    throw new ApiError(400, "Configura un nombre de hasta 70 caracteres y entre 1 y 40 pruebas.");

  const ratios = [options.easyRatio, options.mediumRatio, options.hardRatio];
  const ratioTotal = ratios.reduce((total, ratio) => total + ratio, 0);
  if (ratios.some(ratio => !Number.isFinite(ratio) || ratio < 0 || ratio > 1)
    || Math.abs(ratioTotal - 1) > 0.000001)
    throw new ApiError(400, "La distribución de dificultades debe sumar el 100 %.");

  const seed = randomUUID();
  const next = seededRandom(seed);

  const available = initialTests.filter(test => catalogGenerators.has(test.id)
    && (includeDrafts || !catalogDraftIds.has(test.id)));
  if (!available.length) throw new ApiError(409, "No hay generadores disponibles.");

  const selected = shuffle(available, next).slice(0, count);
  while (selected.length < count) {
    selected.push(...shuffle(available, next).slice(0, count - selected.length));
  }
  const ordered = shuffle(selected, next);

  const allocations = difficulties.map((difficulty, index) => {
    const quota = count * ratios[index] / ratioTotal;
    return { difficulty, slots: Math.floor(quota), remainder: quota % 1 };
  });
  const unallocated = count - allocations.reduce((total, allocation) => total + allocation.slots, 0);
  for (const allocation of [...allocations].sort((a, b) => b.remainder - a.remainder).slice(0, unallocated)) {
    allocation.slots++;
  }
  const difficultySlots = shuffle(allocations.flatMap(({ difficulty, slots }) => Array<Difficulty>(slots).fill(difficulty)), next);

  const contestRef = db.collection("contests").doc();
  const batch = db.batch();

  batch.set(contestRef, {
    ownerId: uid,
    name,
    subtitle: "",
    status: "draft",
    testCount: ordered.length,
    settings: {},
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  let pendingTestCount = 0;
  for (let i = 0; i < ordered.length; i++) {
    const template = ordered[i];
    const difficulty = difficultySlots[i] ?? "medium";
    const testSeed = seed + ":" + i;

    const generated = generateCatalogTest(template.id, testSeed, difficulty);
    const mechanicTitle = readMechanicTitle(generated.mechanicTitle, generated.name, generated.libraryId);
    const mechanicId = readTestMechanicId(generated.mechanicId, mechanicTitle);
    if (!canActivateTest({ ...generated, mechanicTitle, mechanicId })) {
      if (!includeDrafts || !catalogDraftIds.has(template.id)) {
        throw new ApiError(422, `No se pudo preparar «${template.name}». El concurso no se ha guardado.`);
      }
      pendingTestCount++;
    }

    const testRef = contestRef.collection("tests").doc();
    batch.set(testRef, {
      name: generated.name,
      mechanicTitle,
      type: generated.type || "",
      mechanicId,
      description: generated.description || "",
      duration: generated.duration || "",
      points: generated.points || 1,
      content: generated.content || "",
      solution: generated.solution || "",
      mediaUrl: generated.mediaUrl || "",
      mediaName: generated.mediaName || "",
      mediaType: generated.mediaType || "",
      whatNextPreviewUrl: generated.whatNextPreviewUrl || "",
      whatNextPreviewName: generated.whatNextPreviewName || "",
      whatNextPreviewType: generated.whatNextPreviewType || "",
      logoMysteryImageUrl: generated.logoMysteryImageUrl || "",
      logoMysteryImageName: generated.logoMysteryImageName || "",
      logoSolutionImageUrl: generated.logoSolutionImageUrl || "",
      logoSolutionImageName: generated.logoSolutionImageName || "",
      ...(generated.orderingItems ? { orderingItems: generated.orderingItems } : {}),
      ...(generated.cinemaItems ? { cinemaItems: generated.cinemaItems } : {}),
      participationMode: generated.participationMode || "inherit",
      presentation: generated.presentation ?? {},
      icon: generated.icon || "🎯",
      libraryId: generated.libraryId ?? generated.id,
      order: i,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();
  return { contestId: contestRef.id, name, testCount: ordered.length, pendingTestCount };
}
