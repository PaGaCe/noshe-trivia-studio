import { createHash } from "node:crypto";
import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import type { ImportManifest, ImportTest } from "./import-manifest";

export type HistoryCode = "exact_test" | "exact_question" | "exact_bytes" | "possible_entity" | "possible_answer" | "possible_resource";
type Fingerprint = {key:string; code:HistoryCode; testIndex:number|null; field?:string};
type Pilot = ImportManifest["pilot"];
type Candidate = Pick<ImportTest,"libraryId"|"content"|"solution"|"details"|"history">;
type Medium = {field:string; hash?:string; identity?:string};
export type HistoryCandidate = {test:Candidate; media:Medium[]};

function normalize(text:string) {
  return text.normalize("NFKD").toLocaleLowerCase("es").replace(/\p{M}/gu,"")
    .replace(/[^\p{L}\p{N}\p{S}]+/gu," ").trim();
}

function normalizedText(text:string) {
  return normalize(text).replace(/ +/g," ");
}

function canonical(value:unknown):unknown {
  if (typeof value === "string") return normalizedText(value);
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(
    Object.entries(value).filter(([key])=>!["mediaUrl","imageUrl","mediaName","imageName","imageAlt","images",
      "silhouetteUrl","blurredUrl","solutionUrl"].includes(key))
      .sort(([a],[b])=>a<b ? -1 : a>b ? 1 : 0).map(([key,item])=>[key,canonical(item)]));
  return value;
}

function object(text:string) {
  try {
    const value:unknown = JSON.parse(text);
    return value !== null && typeof value === "object" ? value : null;
  } catch { return null; }
}

function lines(text:string) {
  return text.split(/\r?\n/).map(normalizedText).filter(Boolean);
}

function list(text:string) {
  return [...new Set(text.split(/[\r\n|]+/).map(normalizedText).filter(Boolean))].sort();
}

const entityKind:Record<number,string> = {
  1:"brand",2:"person",3:"film",5:"song",6:"song",10:"film",13:"film",
  16:"song",18:"song",21:"location",30:"person",37:"brand",
};
const structured = new Set([8,14,19,20,23,24,25,30,36]);
const questionIds = new Set([3,4,7,9,11,12,13,17,22,26,27]);
const assetDefinesQuestion = new Set([1,2,5,6,8,10,14,16,18,21,23,25,26,30,37]);

function detailsItems(test:Candidate) {
  const details = object(test.details ?? "") as Record<string,unknown> | null;
  const items = details?.[test.libraryId===5 ? "orderingItems" : "cinemaItems"];
  return Array.isArray(items) ? items as Record<string,unknown>[] : [];
}

function testContent(test:Candidate) {
  const {libraryId:id,content,solution} = test;
  if (id===5 || id===10) return [detailsItems(test).map(item=>JSON.stringify(
    canonical(id===5 ? [item.label,item.year] : item.movieTitle))).sort()];
  if (id===35) return [solution.split(/\r?\n/).filter(Boolean)
    .map(group=>list(group.split("|").slice(1).join("|")).join("|")).sort()];
  if (id===24 || id===25 || id===8) {
    const data = object(content) as {question?:string; answers?:Record<string,string>} | null;
    const options = data?.answers ?? (id===8 ? data as Record<string,string> | null : null);
    if (options) return [normalizedText(data?.question ?? ""), Object.values(options).map(normalizedText).sort(),
      normalizedText(options[solution.trim()] ?? "")];
  }
  if (id===19) {
    const labels = object(content) as {letters?:Record<string,string>;numbers?:Record<string,string>} | null;
    const pairs = object(solution) as Record<string,string> | null;
    if (labels?.letters && labels.numbers && pairs) return [Object.entries(pairs).map(([letter,number])=>
      JSON.stringify(canonical([labels.letters?.[letter],labels.numbers?.[number]]))).sort()];
  }
  if (id===31) return [normalizedText(content),solution.split(/\r?\n/).filter(Boolean).map(row=>list(row))];
  if (id===15 || id===33 || id===34) return [];
  if (id===4) return [lines(content).sort(),list(solution)];
  if (id===9) return [[...normalizedText(content)].sort().join(""),list(solution)];
  if ([28,29,32].includes(id)) return [content.split(/\r?\n/).filter(Boolean).map(prompt=>{
    const [target,...forbidden] = prompt.split("|");
    return [normalizedText(target),list(forbidden.join("|"))];
  }).map(prompt=>JSON.stringify(prompt)).sort()];
  return structured.has(id)
    ? [canonical(object(content) ?? content),canonical(object(solution) ?? solution)]
    : [normalizedText(content),list(solution)];
}

export function historyFingerprints(pilot:Pilot|null, candidates:HistoryCandidate[]) {
  const result:Fingerprint[] = [];
  function add(code:HistoryCode, testIndex:number|null, value:unknown, field?:string) {
    const key = createHash("sha256").update(JSON.stringify([1,code,value])).digest("hex");
    result.push({key,code,testIndex,...(field ? {field} : {})});
  }
  if (pilot?.question?.trim()) add("exact_question",null,normalizedText(pilot.question));
  for (const [testIndex,{test,media}] of candidates.entries()) {
    const id = test.libraryId;
    const content = testContent(test);
    const signatures = media.flatMap(({field,hash,identity})=>{
      if (hash) add("exact_bytes",testIndex,hash,field);
      if (identity) add("possible_resource",testIndex,identity,field);
      return hash ? [hash] : [];
    }).sort();
    const hasText = Boolean(test.content.trim() || test.solution.trim() || detailsItems(test).length);
    if (content.length && (hasText || signatures.length) &&
        (!assetDefinesQuestion.has(id) || signatures.length || (id===25 && !media.length))) {
      add("exact_test",testIndex,[id,content,signatures]);
    }
    const question = id===4 ? lines(test.content).sort().join("|")
      : id===9 ? [...normalizedText(test.content)].sort().join("")
      : normalizedText(test.content);
    if (question && questionIds.has(id) && !media.length && !assetDefinesQuestion.has(id)) {
      add("exact_question",testIndex,id === 17 || id === 12 ? question : [id,question]);
    }
    const inferred = id===5 || id===10
      ? detailsItems(test).map(item=>normalizedText(String((id===5 ? item.label : item.movieTitle) ?? "")))
      : id===21 && /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(test.solution.trim())
        ? [test.solution.split(",").map(value=>Number(value).toFixed(5)).join(",")]
        : list(test.solution);
    const kind = entityKind[id];
    if (kind) for (const title of inferred) if (title) add("possible_entity",testIndex,[kind,title]);
    if ([9,11,12,17,26].includes(id)) for (const answer of inferred) {
      if (answer.length >= 4) add("possible_answer",testIndex,[id,answer]);
    }
    for (const entity of test.history?.entities ?? []) {
      add("possible_entity",testIndex,[entity.kind,entity.id]);
      for (const alias of entity.aliases ?? []) {
        const name = normalizedText(alias);
        if (name) add("possible_entity",testIndex,[entity.kind,name]);
      }
    }
  }
  return [...new Map(result.map(entry=>[JSON.stringify(entry),entry])).values()];
}

export function historyCollection(db:Firestore, ownerId:string) {
  return db.collection("contentHistory").doc(ownerId).collection("contests");
}

export function writeHistory(tx:Transaction, db:Firestore, ownerId:string, contestId:string,
  entries:Fingerprint[], source:"import"|"backfill") {
  tx.create(historyCollection(db,ownerId).doc(contestId),{
    version:1,source,recordedAt:FieldValue.serverTimestamp(),
    keys:[...new Set(entries.map(entry=>entry.key))].sort(),
  });
}

export async function checkHistory(db:Firestore,ownerId:string,entries:Fingerprint[]) {
  const keys = [...new Set(entries.map(entry=>entry.key))];
  const matched = new Set<string>();
  const collection = historyCollection(db,ownerId);
  for (let offset=0;offset<keys.length;offset+=30) {
    const requested = new Set(keys.slice(offset,offset+30));
    const hits = await collection.where("keys","array-contains-any",[...requested]).select("keys").limit(25).get();
    for (const hit of hits.docs) {
      for (const key of hit.get("keys") as string[]) if (requested.has(key)) matched.add(key);
    }
    // A common question can fill the page and hide a match for another candidate key.
    if (hits.size === 25) await Promise.all([...requested].filter(key=>!matched.has(key)).map(async key=>{
      const hit = await collection.where("keys","array-contains",key).select().limit(1).get();
      if (!hit.empty) matched.add(key);
    }));
  }
  const findings = entries.filter(entry=>matched.has(entry.key)).map(({code,testIndex,field})=>({
    code,testIndex,...(field ? {field} : {}),
  }));
  return {findings:[...new Map(findings.map(finding=>[JSON.stringify(finding),finding])).values()]};
}
