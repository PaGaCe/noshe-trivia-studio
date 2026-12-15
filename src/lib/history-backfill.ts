import type { Firestore } from "firebase-admin/firestore";
import { initialTests } from "@/components/studio/data";
import { historyCollection, historyFingerprints, writeHistory, type HistoryCandidate } from "./content-history";
import { readPilotSettings } from "./domain";

export async function backfillConventionalHistory(db:Firestore, options:{
  ownerId:string; contestIds:string[]; apply:boolean;
}) {
  const {ownerId,contestIds,apply} = options;
  if (!ownerId || ownerId.includes("/") || contestIds.length < 1 || contestIds.length > 100 ||
      contestIds.some(id=>!/^[A-Za-z0-9_-]{1,128}$/.test(id))) throw new Error("Indica un propietario y de 1 a 100 concursos concretos.");
  const summary = {eligible:0,written:0,alreadyRecorded:0,skipped:0,unknownTests:0,testsWithoutMediaHash:0};
  for (const id of new Set(contestIds)) {
    const contest = db.collection("contests").doc(id);
    const outcome = await db.runTransaction(async tx => {
      const row = await tx.get(contest);
      if (!row.exists || row.get("ownerId") !== ownerId || row.get("surprise") === true) return {skipped:1};
      if ((await tx.get(historyCollection(db,ownerId).doc(id))).exists) return {alreadyRecorded:1};
      const tests = await tx.get(contest.collection("tests").limit(101));
      if (tests.size > 100) return {skipped:1};
      const candidates:HistoryCandidate[] = [];
      let unknownTests = 0, testsWithoutMediaHash = 0;
      for (const entry of tests.docs) {
        const data = entry.data();
        const template = initialTests.find(test=>test.id === data.libraryId) ??
          initialTests.find(test=>test.name === (data.mechanicTitle || data.name) ||
            (test.id === 3 && [data.mechanicTitle,data.name].includes("Adivina la película")));
        if (!template) { unknownTests++; continue; }
        if ([1,2,5,6,8,10,14,16,18,21,23,26,30,37].includes(template.id) || data.mediaUrl) testsWithoutMediaHash++;
        candidates.push({test:{
          libraryId:template.id,
          content:typeof data.content === "string" ? data.content : "",
          solution:typeof data.solution === "string" ? data.solution : "",
          details:JSON.stringify({orderingItems:data.orderingItems,cinemaItems:data.cinemaItems}),
        },media:[]});
      }
      const pilot = row.get("settings.pilot");
      const entries = historyFingerprints(typeof pilot?.question === "string" && pilot.question.trim() ? readPilotSettings(pilot) : null,candidates);
      if (!entries.length) return {skipped:1,unknownTests,testsWithoutMediaHash};
      if (apply) writeHistory(tx,db,ownerId,id,entries,"backfill");
      return {eligible:1,written:apply ? 1 : 0,unknownTests,testsWithoutMediaHash};
    });
    for (const key of Object.keys(summary) as (keyof typeof summary)[]) summary[key] += outcome[key] ?? 0;
  }
  return summary;
}
