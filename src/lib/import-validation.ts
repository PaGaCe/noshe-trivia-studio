import { readPlayablePasitoClues, readPriceProducts } from "./domain";
import { answerKey, lines } from "./advanced-rounds";
import type { ImportTest } from "./import-manifest";

/** Comprobaciones deterministas adicionales; no certifican calidad editorial ni reproducción. */
export function importContentIssues(test: ImportTest): string[] {
  const issues: string[] = [];
  const requireBoth = [3, 4, 9, 11, 13, 17, 22, 24, 25, 27, 31];
  if (requireBoth.includes(test.libraryId) && (!test.content.trim() || !test.solution.trim())) issues.push("content_or_solution_missing");
  if (test.libraryId === 4 && lines(test.content).length !== 2) issues.push("word_chain_invalid");
  if (test.libraryId === 9) {
    const letters = (value: string) => Array.from(value.normalize("NFD").replace(/[\u0301\u0308]/gu, "").normalize("NFC").toLocaleLowerCase("es").replace(/[^\p{L}]/gu, "")).sort().join("");
    const expected = letters(test.solution);
    const sequence = (value:string) => value.normalize("NFC").toLocaleLowerCase("es").replace(/\s/g,"");
    if (expected.length < 9 || expected !== letters(test.content) || sequence(test.content) === sequence(test.solution)) issues.push("anagram_invalid");
  }
  if (test.libraryId === 20 && readPlayablePasitoClues(test.content).length !== 4) issues.push("clue_count_invalid");
  if (test.libraryId === 23) {
    const products = readPriceProducts(test.content);
    if (products.length < 3 || products.length > 5) issues.push("product_count_invalid");
  }
  if (test.libraryId === 26 && !test.assets.mediaUrl) issues.push("riddle_image_missing");
  if (test.libraryId === 32 && !lines(test.content).every((line) => {
    const values = line.split("|").map(answerKey);
    return values.length === 7 && values.every(Boolean) && new Set(values).size === 7;
  })) issues.push("taboo_card_invalid");
  return issues;
}
