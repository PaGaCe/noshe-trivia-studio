import { createHash, randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { catalogGenerators, generateCatalogTest } from "./catalog-generators";
import { initialTests } from "@/components/studio/data";
import { readTestMechanicId } from "@/lib/domain";
import { readMechanicTitle } from "@/components/studio/data";
import { ApiError } from "./firebase-server";
import type { Difficulty } from "./model";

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
};

export async function generateStudioContest(db: Firestore, uid: string, options: GenerateOptions) {
  const { name, count } = options;
  if (!name.trim() || count < 1 || count > 40)
    throw new ApiError(400, "Configura un nombre y entre 1 y 40 pruebas.");

  const seed = randomUUID();
  const next = seededRandom(seed);

  const available = initialTests.filter(t => catalogGenerators.has(t.id));
  if (!available.length) throw new ApiError(409, "No hay generadores disponibles.");

  const pool = shuffle([...available], next);
  const selected = pool.slice(0, Math.min(count, pool.length));
  while (selected.length < count) {
    selected.push(pool[next(pool.length)]);
  }
  const ordered = shuffle(selected, next);

  const totalEasy = Math.round(count * options.easyRatio);
  const totalHard = Math.round(count * options.hardRatio);
  const totalMedium = count - totalEasy - totalHard;
  const difficultySlots = shuffle([
    ...Array<Difficulty>(totalEasy).fill("easy"),
    ...Array<Difficulty>(Math.max(0, totalMedium)).fill("medium"),
    ...Array<Difficulty>(totalHard).fill("hard"),
  ], next);

  const contestRef = db.collection("contests").doc();
  const batch = db.batch();

  batch.set(contestRef, {
    ownerId: uid,
    name: name.trim(),
    subtitle: "",
    status: "draft",
    testCount: ordered.length,
    settings: {},
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  for (let i = 0; i < ordered.length; i++) {
    const template = ordered[i];
    const difficulty = difficultySlots[i] ?? "medium";
    const testSeed = seed + ":" + i;

    let generated;
    try {
      generated = generateCatalogTest(template.id, testSeed, difficulty);
    } catch {
      generated = { ...template, content: template.content || "", solution: template.solution || "" };
    }

    const mechanicTitle = readMechanicTitle(generated.mechanicTitle, generated.name, generated.libraryId);
    const mechanicId = readTestMechanicId(generated.mechanicId, mechanicTitle);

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
  return { contestId: contestRef.id, testCount: ordered.length };
}
