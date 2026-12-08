export function responseProgressScope(testId: string, roundStartedAt: number, clueIndex: number) {
  return `${testId}/${roundStartedAt}/${clueIndex}`;
}

export function readResponseProgress(value: unknown) {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    scope: typeof data.scope === "string" ? data.scope : "",
    teamIds: Array.isArray(data.teamIds)
      ? data.teamIds.filter((id): id is string => typeof id === "string" && id.length > 0) : [],
    participantCount: typeof data.participantCount === "number" && Number.isSafeInteger(data.participantCount)
      ? Math.max(0, data.participantCount) : 0,
  };
}
