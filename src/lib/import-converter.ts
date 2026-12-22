import { createHash } from "node:crypto";
import { initialTests } from "@/components/studio/data";
import type { Test } from "@/components/studio/types";
import { readCinemaItems, readOrderingItems, readTestMechanicId, readAltoElLapizPrompt, readPilotSettings } from "./domain";
import { parseRoundDuration, roundDuration } from "./rounds";
import { lines } from "./advanced-rounds";
import { LAST_STANDING_MAX_IMAGES } from "./last-standing";
import { canActivateTest } from "./test-readiness";
import type { ImportManifest, ImportTest } from "./import-manifest";
import { importContentIssues } from "./import-validation";

export type ImportIssue = { code: string; testIndex?: number };
export type VerifiedAsset = { contentType: string; hash: string; size: number; location: string };
export type Binding = {
  ref: string; assetId: string; field: string; order: number;
  phase: "play" | "solution" | "fullVideo" | "preview" | "completeSong" | "clue";
  clueIndex?: number;
};
export type StudioImportTest = Omit<Test, "id" | "firestoreId"> & {
  libraryId: number; mechanicTitle: string; mechanicId: NonNullable<Test["mechanicId"]>; order: number;
};
type Media = { url: string; type: string; name: string };
type Adapter = (input: ImportTest, media: (key: string, type: "audio" | "image" | "video", phase?: Binding["phase"], clueIndex?: number) => Media) => Partial<Test>;
type Data = Record<string, unknown>;
function requireValid(value: unknown, code = "mechanic_invalid"): asserts value {
  if (!value) throw new InvalidInput(code);
}
class InvalidInput extends Error {}
function fields(value: unknown, allowed: string[]): Data {
  requireValid(value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).every(k => allowed.includes(k)));
  return value as Data;
}
function json(value: string): unknown {
  try { return JSON.parse(value); } catch { throw new InvalidInput("content_json_invalid"); }
}
function string(value: unknown, empty = false) {
  requireValid(typeof value === "string" && (empty || value.trim()));
  return value.trim();
}
function distinct(values: string[]) {
  requireValid(new Set(values.map(v => v.normalize("NFC").toLocaleLowerCase("es").trim())).size === values.length, "duplicate_item");
}
function labels(value: unknown, keys: string) {
  const data = fields(value, [...keys]);
  distinct([...keys].map(k => string(data[k])));
}
const plain: Adapter = () => ({});
const logo: Adapter = (_, media) => ({
  logoMysteryImageUrl: media("logoMysteryImageUrl", "image").url, logoMysteryImageName: "Pregunta",
  logoSolutionImageUrl: media("logoSolutionImageUrl", "image", "solution").url, logoSolutionImageName: "Solución",
});
const primary = (type: "audio" | "image" | "video", phase: Binding["phase"] = "play"): Adapter => (_, media) => {
  const file = media("mediaUrl", type, phase);
  return { mediaUrl: file.url, mediaType: file.type, mediaName: file.name };
};
const optionalImage: Adapter = (input, media) => input.assets.mediaUrl ? primary("image")(input, media) : {};

const clips: Adapter = (input, media) => {
  const ordering = input.libraryId === 5;
  const key = ordering ? "orderingItems" : "cinemaItems";
  const values = fields(json(input.details ?? "{}"), [key])[key];
  const letters = ordering ? "ABCDE" : "ABCDEFG";
  requireValid(Array.isArray(values) && values.length === letters.length);
  const items = values.map(value => {
    const data = fields(value, ordering ? ["letter", "year", "label"] : ["letter", "movieTitle"]);
    const letter = string(data.letter);
    requireValid(letter.length === 1 && letters.includes(letter));
    const file = media(key + "." + letter, "video");
    return { letter, mediaUrl: file.url, mediaType: file.type, mediaName: file.name,
      ...(ordering ? { year: string(data.year), label: string(data.label) } : { movieTitle: string(data.movieTitle) }) };
  });
  distinct(items.map(item => item.letter));
  if (!ordering) return { cinemaItems: readCinemaItems(items) };
  const orderingItems = readOrderingItems(items);
  const years = orderingItems.map(item => string(item.year));
  requireValid(years.every(year => /^\d{4}$/.test(year)));
  distinct(years);
  const expected = [...orderingItems].sort((a,b) => Number(a.year) - Number(b.year)).map(item => item.letter).join("");
  requireValid(/^(?:[A-E]{5}|[A-E](?:-[A-E]){4})$/.test(input.solution) && input.solution.replaceAll("-", "") === expected && expected !== "ABCDE", "chronology_invalid");
  return { orderingItems };
};

const clues: Adapter = (input, media) => {
  const pasito = input.libraryId === 20;
  const values = fields(json(input.content), ["clues"]).clues;
  requireValid(Array.isArray(values) && values.length === 4, "clue_count_invalid");
  const clues = values.map((value, i) => {
    const data = fields(value, pasito ? ["kind", "text", "imageAlt"] : ["text", "imageAlt", "imageName", "imageUrl"]);
    const key = "clues." + i;
    if (pasito) {
      if (data.kind === "text") return { kind: "text", text: string(data.text) };
      requireValid(data.kind === "image");
    }
    requireValid(!data.imageUrl && !data.imageName);
    const imageUrl = pasito ? media(key, "image", "clue", i).url : input.assets[key] ? media(key, "image").url : "";
    const image = { imageUrl, imageName: "", imageAlt: string(data.imageAlt ?? "", true) };
    return pasito ? { kind: "image", ...image } : { text: string(data.text ?? "", !!imageUrl), ...image };
  });
  return { content: JSON.stringify({ clues }) };
};
const choice: Adapter = (input, media) => {
  const data = fields(json(input.content), ["question","answers"]);
  const answers = fields(data.answers, [..."ABCD"]);
  const images: Record<string,string> = {};
  const labels = [..."ABCD"].map(k => {
    if (input.libraryId === 25 && input.assets["images." + k]) images[k] = media("images." + k, "image").url;
    return string(answers[k], !!images[k]);
  });
  distinct(labels.filter(Boolean));
  return { content: JSON.stringify({ question: string(data.question), answers, images }) };
};

// Each adapter reconstructs structured data. Neither details nor client asset keys are spread into Test.
const adapters: Record<number, Adapter> = {
  1: logo, 2: logo, 3: plain, 4: plain, 5: clips, 6: primary("audio"),
  7(input) {
    const [letter] = lines(input.content);
    requireValid(lines(input.content).length === 2 && letter.toLocaleUpperCase("es") === readAltoElLapizPrompt(input.content).letter);
    return {};
  },
  8(input, media) {
    labels(json(input.content), "ABCD");
    const preview = media("whatNextPreviewUrl", "video", "preview");
    return { ...primary("video","fullVideo")(input, media), whatNextPreviewUrl: preview.url, whatNextPreviewName: preview.name, whatNextPreviewType: preview.type };
  },
  9: plain, 10: clips, 11: plain,
  12(input, media) {
    requireValid((input.content.trim() || input.assets.mediaUrl) && input.solution.trim());
    return optionalImage(input, media);
  },
  13: plain,
  14(input, media) {
    for (const raw of [input.content, input.solution]) {
      const pair = fields(json(raw), ["first", "second"]);
      string(pair.first); string(pair.second);
    }
    return primary("video")(input, media);
  },
  15: plain, 16: primary("audio"), 17: optionalImage,
  18(input, media) {
    requireValid(!input.content.trim());
    return { ...primary("audio")(input, media), content: JSON.stringify(media("completeSong", "audio", "completeSong")) };
  },
  19(input) {
    const data = fields(json(input.content), ["letters","numbers"]);
    labels(data.letters, "ABCDE"); labels(data.numbers, "12345");
    const pairs = fields(json(input.solution), [..."ABCDE"]);
    distinct([..."ABCDE"].map(letter => {
      const value = string(pairs[letter]); requireValid(/^[1-5]$/.test(value)); return value;
    }));
    return {};
  },
  20: clues, 21: primary("image"),
  22(input) { requireValid(/^[+-]?\d+$/.test(input.solution) && Number.isSafeInteger(Number(input.solution))); return {}; },
  23(input, media) {
    const data = json(input.content);
    requireValid(Array.isArray(data) && data.length >= 3 && data.length <= 5, "product_count_invalid");
    const products = data.map((value, i) => {
      const {price} = fields(value, ["price"]);
      requireValid((typeof price === "string" || typeof price === "number") && /^\d{1,10}([.,]\d{1,2})?$/.test(String(price)));
      return { price: String(price), mediaUrl: media("products." + i,"image").url, mediaName: "Producto " + (i + 1) };
    });
    return { content: JSON.stringify(products) };
  },
  24: choice, 25: choice, 26: primary("image"), 27: plain, 28: plain, 29: plain,
  30(input, media) {
    requireValid(!input.content.trim());
    return { content: JSON.stringify({ silhouetteUrl: media("silhouetteUrl","image","clue",0).url,
      blurredUrl: media("blurredUrl","image","clue",1).url, solutionUrl: media("solutionUrl","image","solution").url }) };
  },
  31: plain, 32: plain, 33: plain, 34: plain,
  35(input) {
    const groups = lines(input.solution);
    requireValid(groups.length === 3 && groups.every(row => row.split("|").length === 5));
    return {};
  },
  36: clues, 37: primary("video"),
  39(input, media) {
    requireValid(input.participationMode === "oral" && !input.solution.trim(), "standing_configuration_invalid");
    const prompts = json(input.content);
    requireValid(Array.isArray(prompts) && prompts.length >= 2 && prompts.length <= LAST_STANDING_MAX_IMAGES);
    return { content: JSON.stringify(prompts.map((prompt, index) => {
      const answer = string(prompt);
      requireValid(answer.length <= 250);
      const image = media("standing." + index, "image");
      return { answer, imageUrl: image.url, imageName: image.name };
    })) };
  },
  38(input) {
    requireValid(!input.solution.trim() && !parseRoundDuration(input.duration) && input.participationMode === "individual",
      "telephone_configuration_invalid");
    return {};
  },
};

const fixedSeconds: Record<number, number> = { 1:0,3:0,7:0,9:120,19:0,20:0,21:0,23:0,26:0,27:240,28:60,29:90,31:90,32:60,33:30,34:0,35:120,36:120 };
const fixedPoints = new Set([1,3,4,6,7,9,10,14,19,20,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37]);

export function convertImport(manifest: ImportManifest, draftId: string, assets: ReadonlyMap<string, VerifiedAsset>) {
  const issues: ImportIssue[] = [];
  const bindings: Binding[] = [];
  const tests: StudioImportTest[] = [];
  const pilot = manifest.pilot;
  if (!pilot.question.trim() || Object.values(pilot.answers).some(v => !v.trim()) ||
      new Set(Object.values(pilot.answers).map(v => v.trim().toLocaleLowerCase("es"))).size !== 4 ||
      (pilot.duration && parseRoundDuration(pilot.duration) === null)) issues.push({code:"pilot_incomplete"});
  const used = new Set<string>();
  manifest.tests.forEach((input, order) => {
    const {libraryId, content, solution, duration, points, participationMode} = input;
    const template = initialTests.find(t => t.id === libraryId);
    const issue = (code: string) => issues.push({code, testIndex:order});
    try {
      requireValid(template && adapters[libraryId], "mechanic_unknown");
      const mechanicId = readTestMechanicId(template.mechanicId, template.name);
      requireValid(!input.details || libraryId === 5 || libraryId === 10, "unexpected_details");
      requireValid(!duration || parseRoundDuration(duration) !== null, "duration_invalid");
      if (libraryId in fixedSeconds && roundDuration(mechanicId, duration) !== fixedSeconds[libraryId] * 1000) issue("duration_invalid");
      if (fixedPoints.has(libraryId) && points !== template.points) issue("points_invalid");
      const consumed = new Set<string>();
      const extra = adapters[libraryId](input, (field, kind, phase = "play", clueIndex) => {
        const assetId = input.assets[field];
        const asset = assets.get(assetId);
        requireValid(asset, "asset_missing");
        requireValid(asset.contentType.startsWith(kind + "/"), "asset_type_invalid");
        requireValid(!used.has(assetId), "asset_reused");
        used.add(assetId); consumed.add(field);
        const ref = createHash("sha256").update(JSON.stringify([draftId,order,field,assetId])).digest("hex");
        bindings.push({ref,assetId,field,order,phase,...(clueIndex === undefined ? {} : {clueIndex})});
        return { url: "/api/import/media?ref=" + ref, type: asset.contentType, name: "Recurso" };
      });
      requireValid(Object.keys(input.assets).length === consumed.size, "asset_unexpected");
      const test = { name: template.name, type: template.type, icon: template.icon, description: template.description,
        mechanicId, mechanicTitle:template.name, libraryId, order, content, solution, duration, points, participationMode,
        ...(template.numericScoringVersion ? {numericScoringVersion:template.numericScoringVersion} : {}),
        ...(template.topTenScoringVersion ? {topTenScoringVersion:template.topTenScoringVersion} : {}),
        ...(template.potatoRulesVersion ? {potatoRulesVersion:template.potatoRulesVersion} : {}), ...extra } satisfies StudioImportTest;
      importContentIssues({...input,content:test.content}).forEach(issue);
      if (!canActivateTest(test)) issue("mechanic_incomplete");
      tests.push(test);
    } catch (error) {
      if (!(error instanceof InvalidInput)) throw error;
      issue(error.message);
    }
  });
  if (issues.length) return {ok:false as const, issues};
  const {name,subtitle,surprise,participants} = manifest.contest;
  const settings = { pilot:readPilotSettings(pilot), ...(participants ? {participants:{
    ...participants,
    mode:({team:"Por equipos",individual:"Individual",oral:"Oral / manual"})[participants.mode],
    teamSize:participants.teamSize ? participants.teamSize + " personas" : "Sin límite",
  }} : {}) };
  return {ok:true as const, surprise, bindings, tests, contest:{
    name, subtitle, testCount:tests.length, status:"draft" as const, settings,
  }};
}
