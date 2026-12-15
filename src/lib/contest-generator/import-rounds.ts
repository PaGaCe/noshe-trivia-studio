import { readMultipleChoiceContent, type PilotSettings } from "../domain";
import { connectionBoard, readCodeClues } from "../advanced-rounds";
import { roundDuration } from "../rounds";
import type { Binding, ImportIssue, StudioImportTest } from "../import-converter";
import type { Round } from "./model";

// Server-only compatibility check. A partial plan must never become a job.
// No fallback time limits, media in public data or substitution of manual scoring.
export function preparePrivateRounds(pilot: PilotSettings, tests: StudioImportTest[], bindings: Binding[], defaultMode: PilotSettings["participationMode"] = "team") {
  const issues: ImportIssue[] = [];
  const rounds: Round[] = [];
  const duration = roundDuration("multiple_choice",pilot.duration)/1000;
  if (pilot.participationMode === "oral" || !duration) issues.push({code:"autonomous_pilot_unsupported"});
  else rounds.push({mechanic:"multiple_choice",participation:pilot.participationMode,duration,points:0,
    public:{question:pilot.question, options:pilot.answers},solution:pilot.correctOption,explanation:"Prueba piloto sin puntos.",pilot:true});
  for (const test of tests) {
    const {order:testIndex,participationMode,solution,points,content} = test;
    const duration = roundDuration(test.mechanicId,test.duration)/1000;
    if (bindings.some(b=>b.order===testIndex)) { issues.push({code:"autonomous_media_unsupported",testIndex}); continue; }
    const mode = !participationMode || participationMode === "inherit" ? defaultMode : participationMode;
    if (!duration || mode === "oral") { issues.push({code:"autonomous_timing_or_mode_unsupported",testIndex}); continue; }
    const base = {duration,solution,points,participation:mode === "individual" ? "individual" as const : "team" as const,explanation:""};
    switch(test.libraryId) {
      case 17:
        rounds.push({...base,mechanic:"short_answer",public:{question:content}});
        break;
      case 24: case 25: {
        const {question,answers} = readMultipleChoiceContent(content);
        rounds.push({...base,mechanic:"multiple_choice",public:{question,options:answers}});
        break;
      }
      case 27:
        rounds.push({...base,mechanic:"number",public:{question:content}});
        break;
      case 35:
        rounds.push({...base,mechanic:"connections",public:{question:test.name,connections:connectionBoard(solution).map(entry=>entry.word)}});
        break;
      case 36:
        rounds.push({...base,mechanic:"secret_code",public:{question:test.name,clues:readCodeClues(content).map(clue=>clue.text)}});
        break;
      default: issues.push({code:"autonomous_mechanic_unsupported",testIndex});
    }
  }
  return issues.length ? {ok:false as const,issues} : {ok:true as const,rounds};
}
