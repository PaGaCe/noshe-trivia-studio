import { reply } from "@/lib/contest-generator/firebase-server";

import { surpriseEnabled, verifiedTests } from "@/lib/surprise-policy";

export const mediaFields = {
  "1,2":["logoMysteryImageUrl","logoSolutionImageUrl"], "5":["orderingItems.A..E"], "6,14,16,21,26,37":["mediaUrl"],
  "8":["whatNextPreviewUrl","mediaUrl"], "10":["cinemaItems.A..G"], "12,17":["mediaUrl?"], "18":["mediaUrl","completeSong"],
  "39":["standing.0..31"],
  "20,36":["clues.0..3?"], "23":["products.0..4"], "25":["images.A..D?"], "30":["silhouetteUrl","blurredUrl","solutionUrl"],
};

export function importSchema() {
  return reply({
    schemaVersion: 1,
    status: "studio_import",
    contest: { name: "string", subtitle: "string", surprise: "boolean", "participants?": { mode:"team|individual|oral", teamSize:"2|3|4|5|null",allowTeamCreation:"boolean",requireName:"boolean",showLeaderboard:"boolean",allowLateJoin:"boolean" } },
    pilot: { question: "string", answers: { A: "string", B: "string", C: "string", D: "string" }, correctOption: "A|B|C|D", duration: "string minutes", participationMode: "team|individual|oral" },
    tests: [{ libraryId: "integer 1..39", content: "string", solution: "string", duration: "string minutes", points: "integer 1..100 (0 allowed for 38)", participationMode: "team|individual|oral|inherit", assets: "map field to asset ID", details: "optional JSON object serialized as string", "history?": {
      "entities?":[{kind:"song|film|series|person|brand|location|other",id:"namespace:stable-id","aliases?":["string"]}],
      "media?":{"<asset field>":"namespace:stable-id"},
    } }],
    limits: { tests: 39, assetBytesExclusive: 50 * 1024 * 1024, manifestBytes: 300000 },
    supportedMedia: ["image/png", "image/jpeg", "image/webp", "audio/wav", "audio/mpeg", "video/mp4"],
    finalize: { revision:"from validate", editorialChecked:true, evidence: { "<assetId>": {
      source:"string",permission:"string",transformation:"string",playbackChecked:true,
    } } },
    ...(surpriseEnabled() ? {technicalFinalize:{tool:"studio_confirm",revision:"from validate",technicalOnly:true,
      prerequisites:"Historial de la revisión actual y todos los recursos con procedencia de servidor.",
      result:"imported, ready:false; sin certificación editorial ni de reproducción humana"}} : {}),
    mediaFields,
    history: {method:"POST",path:"/api/import/history?id=<draftId>",body:null,
      permission:"delegated importer",revision:"draft revision",results:"codes and candidate positions only"},
    surpriseLibraryIds: surpriseEnabled() ? verifiedTests : [],
    warning: "Sorpresa limitada al ensayo local. La importación no certifica el ensayo en pantallas.",
  });
}
