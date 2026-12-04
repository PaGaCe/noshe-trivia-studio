export type ContestTestProgress = { number: number; total: number };

export function getContestTestProgress(
  tests: { id: string }[],
  testId: string | null | undefined,
): ContestTestProgress | null {
  const index = tests.findIndex((test) => test.id === testId);
  return index < 0 ? null : { number: index + 1, total: tests.length };
}

export function readContestTestProgress(value: unknown): ContestTestProgress | null {
  if (!value || typeof value !== "object") return null;
  const { number, total } = value as Partial<ContestTestProgress>;
  if (typeof number !== "number" || typeof total !== "number" ||
      !Number.isSafeInteger(number) || !Number.isSafeInteger(total) || number < 1 || number > total) return null;
  return { number, total };
}

export function shouldShowIntermission(current: ContestTestProgress | null, next: ContestTestProgress, alreadyShown: boolean) {
  const halfway = Math.ceil(next.total / 2);
  return !alreadyShown && current !== null && current.number <= halfway && next.number > halfway;
}
