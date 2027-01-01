import { createHash, randomBytes, randomInt } from "node:crypto";
import { FieldValue, Timestamp, type DocumentData, type DocumentReference, type DocumentSnapshot, type Firestore, type Transaction } from "firebase-admin/firestore";
import { ApiError } from "./contest-generator/firebase-server";
import {
  MOBILE_PILOT_TEST_ID, readPilotSettings, readLaUnionPairs, isMobilePilotOption,
  numericCloseAnswerPoints, normalizeAltoElLapizAnswer, closestPriceGuessTeamIds,
  ORDERING_CLIP_DURATION_MS, CINEMA_CLIP_DURATION_MS, CINEMA_LETTERS, orderingLetters,
  cinemaAwardedPoints, readCinemaCorrectLetters, readLetterSequence,
  type LivePhase,
} from "./domain";
import { getContestTestProgress, shouldShowIntermission } from "./contest-progress";
import { mobilePilotDataForPhase, publicTestForPhase } from "./host-projection";
import { readHostTest } from "./read-host-test";
import { evaluatePasitoClue, pasitoClueKey, parseRoundDuration, readPasitoWinners, roundDuration, readExactNumber, normalizeRoundAnswer, silhouettePointsForClue, readTopTen, collectTopTenHits, rankTopTen, readTopTenResults, cardsPerTeam, isPerformanceRound, readPrompts, performancePromptError, readTabooCard } from "./rounds";
import { rankAdvancedRound, readCodeClues, startAuction, advanceAuction, AUCTION_CHALLENGE_MS, type AdvancedState, type RoundResult } from "./advanced-rounds";
import { projectedFields, verifiedTests } from "./surprise-policy";

type Command = Record<string, unknown>;
const missing = () => new ApiError(404, "Sesión o concurso no disponible.");
function check(ok: unknown, message = "La fase ya cambió o la acción no está disponible."): asserts ok {
  if (!ok) throw new ApiError(409, message);
}
function key(value: unknown) {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,256}$/.test(value)) throw missing();
  return value;
}
const digest = (value:string) => createHash("sha256").update(value).digest("hex");
const current = (session:DocumentReference) => session.collection("stage").doc("current");

// Keep surprise headers out of the legacy status queries. Only the server
// resolves the six-digit code. Only stage/current contains a projection.
// Never copy a command body or a private test into either document.
function save(tx:Transaction, session:DocumentReference, state:DocumentData) {
  const {status,settings,hostId,contestId,accessCode,createdAt} = state;
  const header = {status,settings,hostId,contestId,accessCode,createdAt,surprise:true,updatedAt:FieldValue.serverTimestamp()};
  tx.set(session,{...header,status:"protected",roomStatus:status});
  tx.set(current(session),{...state,...header,revision:state.revision + 1});
}

export async function manageSurprise(db:Firestore, uid:string, body:Command) {
  const contestId = key(body.contestId);
  const index = db.collection("contests").doc(contestId);
  const vault = db.collection("surpriseContests").doc(contestId);
  return db.runTransaction(async tx => {
    const [card,privateDoc] = await tx.getAll(index,vault);
    const data = privateDoc.data();
    if (!card.get("surprise") || card.get("ownerId") !== uid || !data || data.ownerId !== uid) throw missing();
    const previous = card.get("latestSessionId");
    if (previous) {
      const room = await tx.get(db.collection("sessions").doc(previous));
      if (room.get("roomStatus") !== "finished") {
        check(body.action === "open","Finaliza la sesión antes de eliminar el concurso.");
        return {id:room.id,accessCode:room.get("accessCode")};
      }
    }
    if (body.action === "delete") {
      for (const id of data.testIds) tx.delete(vault.collection("tests").doc(id));
      for (const ref of data.mediaRefs) tx.delete(db.collection("importMedia").doc(ref));
      tx.delete(index);
      tx.delete(vault);
      return {deleted:true};
    }
    check(body.action === "open");
    const session = db.collection("sessions").doc();
    const accessCode = String(randomInt(100000,1000000));
    check((await tx.get(db.collection("sessions").where("accessCode","==",accessCode).limit(1))).empty,
      "Código ocupado. Vuelve a abrir la sesión.");
    tx.create(db.collection("surpriseCodes").doc(accessCode),{sessionId:session.id});
    const p = data.participants;
    save(tx,session,{
      revision:0,hostId:uid,contestId,contestName:card.get("name"),contestSubtitle:"",
      createdAt:FieldValue.serverTimestamp(),accessCode,status:"waiting",openingScreen:"lobby",showJoinQr:true,
      pilotCompleted:false,activeTestId:null,activePhase:null,activeTestData:{},testProgress:null,
      contestTestCount:data.testIds.length,testIds:data.testIds,pilotMode:data.pilot.participationMode,
      settings:{participationMode:p?.mode ?? "team",allowTeamCreation:p?.allowTeamCreation ?? true,
        requireName:p?.requireName ?? true,allowLateJoin:p?.allowLateJoin ?? false,
        showLeaderboard:p?.showLeaderboard ?? true,maxTeamSize:p?.teamSize ?? null,showScoresOnTv:true},
    });
    tx.update(index,{latestSessionId:session.id});
    return {id:session.id,accessCode};
  });
}

// Resolving a code only authorizes enrollment. Content still requires membership.
// A TV uses its own anonymous identity and can never enroll as a player in that room.
export async function resolveSurprise(db:Firestore,uid:string,body:Command) {
  const code = body.code;
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) throw missing();
  return db.runTransaction(async tx => {
    const entry = await tx.get(db.collection("surpriseCodes").doc(code));
    if (!entry.exists) throw missing();
    const session = db.collection("sessions").doc(entry.get("sessionId"));
    const [header,screen,member] = await tx.getAll(session,session.collection("screens").doc(uid),
      session.collection("participants").doc(uid));
    const status = header.get("roomStatus");
    const settings = header.get("settings");
    if (header.get("surprise") !== true || header.get("accessCode") !== code) throw missing();
    if (body.role === "tv") {
      if ((status !== "waiting" && status !== "live") || member.exists || uid === header.get("hostId")) throw missing();
      if (body.ticket) await television(tx,session,uid,{action:"redeem",ticket:body.ticket});
      else if (screen.get("enabled") !== true) throw missing();
    } else {
      if (screen.exists || body.role !== "player") throw missing();
      if (!member.exists) {
        if (status !== "waiting" && !(status === "live" && settings.allowLateJoin)) throw missing();
        tx.set(session.collection("admissions").doc(uid),{expires:Timestamp.fromMillis(Date.now()+300000)});
      }
    }
    return {id:session.id,status,settings};
  });
}

async function television(tx:Transaction, session:DocumentReference, uid:string, body:Command) {
  const pairing = session.collection("private").doc("pairing");
  const pair = (await tx.get(pairing)).data();
  if (body.action === "redeem") {
    const device = session.collection("screens").doc(uid);
    if (!pair || typeof body.ticket !== "string" || typeof pair.expires !== "number" ||
        pair.expires <= Date.now() || pair.hash !== digest(body.ticket))
      throw new ApiError(404,"El enlace de TV ha caducado o ya no es válido. En Presentador, pulsa Vincular TV para generar otro.");
    if ((await tx.get(session.collection("participants").doc(uid))).exists) throw missing();
    if (pair.device && pair.device !== uid) tx.set(session.collection("screens").doc(pair.device),{enabled:false});
    tx.set(device,{enabled:true});
    tx.set(pairing,{device:uid});
    return {paired:true};
  }
  if (body.action === "revoke") {
    if (pair?.device) tx.set(session.collection("screens").doc(pair.device),{enabled:false});
    tx.delete(pairing);
    return {paired:false};
  }
  const ticket = randomBytes(32).toString("base64url");
  tx.set(pairing,{hash:digest(ticket),expires:Date.now()+120000,device:pair?.device ?? null});
  return {ticket};
}

async function contestants(tx:Transaction, session:DocumentReference, individual:boolean) {
  const docs = (await tx.get(session.collection(individual ? "participants" : "teams"))).docs;
  return docs.map(doc => ({
    id:doc.id, name:String(doc.get(individual ? "displayName" : "name") || (individual ? "Participante" : "Equipo")),
    teamId:individual ? doc.get("teamId") ?? null : doc.id, captain:doc.get("captainUid") || "",
  }));
}

type QuestionStep = "openQuestions" | "playResolution" | "nextClip";

async function phaseData(tx:Transaction, session:DocumentReference, state:DocumentData, next:LivePhase, index:number, step?:QuestionStep) {
  const vault = session.firestore.collection("surpriseContests").doc(state.contestId);
  const pilot = state.activeTestId === MOBILE_PILOT_TEST_ID;
  const record = (await tx.get(pilot ? vault : vault.collection("tests").doc(state.activeTestId))).data();
  if (!record || (!pilot && !verifiedTests.includes(record.libraryId))) throw missing();
  const settings = pilot ? readPilotSettings(record.pilot) : null;
  const test = readHostTest(state.activeTestId,record,index);
  const individual = (settings?.participationMode ?? test.participationMode) === "individual";
  const roster = await contestants(tx,session,individual);
  const mode = settings?.participationMode ?? (test.participationMode === "inherit" ? state.settings.participationMode : test.participationMode);
  if (next === "test" && mode !== "oral")
    check(roster.length && (individual || roster.every(member => member.captain)), "Faltan participantes o anfitriones de equipo.");
  const name = (id:string) => roster.find(item => item.id === id)?.name ?? "Participante";
  const answers = next === "answers" || next === "solution"
    ? (await tx.get(session.collection("answers").where("testId","==",state.activeTestId))).docs.map(doc => ({
      id:doc.id,ownerId:doc.get(individual ? "authUid" : "teamId") as string,teamId:doc.get("teamId") ?? null,
      value:String(doc.get("value")),pass:doc.get("pasitoPass") === true,clueId:doc.get("pasitoClueId"),
      submittedAt:doc.get("submittedAt").toMillis() as number,
    })).sort((a,b) => a.submittedAt-b.submittedAt) : [];
  state.answerRevealIndex = answers.length;
  const duration = settings ? parseRoundDuration(settings.duration) : roundDuration(test.mechanicId,test.duration);
  const active = state.activeTestData;
  const videoQuestion = record.libraryId === 8 || record.libraryId === 14;
  const questionsOpen = step === "openQuestions" || (next !== "test" && next !== "introduction");
  const ordering = record.libraryId === 5;
  const cinema = record.libraryId === 10;
  const sequence = ordering || cinema;
  const sequenceLength = ordering ? orderingLetters.length : CINEMA_LETTERS.length;
  const indexKey = ordering ? "orderingPlaybackIndex" : "cinemaPlaybackIndex";
  const clockKey = ordering ? "orderingPlaybackStartedAt" : "cinemaPlaybackStartedAt";
  if (sequence && next === "test") {
    state[indexKey] = step === "nextClip" ? state[indexKey] + 1 : 0;
    state[clockKey] = Date.now();
  }
  const clipsPlaying = sequence && state[indexKey] < sequenceLength;
  const performance = isPerformanceRound(test.mechanicId);
  const competitiveTurns = test.mechanicId === "auction" || test.mechanicId === "hot_potato";
  const deadline = next === "test" && duration && test.mechanicId !== "last_standing" && !performance && !competitiveTurns && !clipsPlaying && (!videoQuestion || questionsOpen)
    ? Timestamp.fromMillis(Date.now()+duration) : null;
  const clue = record.libraryId === 20;
  const progressive = clue || record.libraryId === 30;
  const clueIndex = progressive && next !== "introduction"
    ? (active.pasitoClueIndex ?? 0) + (state.activePhase === "answers" && next === "test" ? 1 : 0) : 0;
  const source:Record<string,unknown> = settings
    ? mobilePilotDataForPhase(next, answers.flatMap(a => isMobilePilotOption(a.value)
      ? [{teamId:a.ownerId,teamName:name(a.ownerId),option:a.value}] : []),settings)
    : publicTestForPhase(test,next,questionsOpen ? "question" : "preview",
      record.libraryId === 18 && step === "playResolution",clueIndex,undefined,questionsOpen);
  if (sequence && next !== "introduction") {
    const field = ordering ? "orderingItems" : "cinemaItems";
    const items = ordering ? test.orderingItems : test.cinemaItems;
    source[field] = items.map((item, index) => {
      const current = next === "test" && (index === state[indexKey] || (ordering && !clipsPlaying));
      if (next === "solution") {
        return "year" in item ? {letter:item.letter,year:item.year,label:item.label}
          : {letter:item.letter,movieTitle:item.movieTitle};
      }
      return {letter:item.letter,mediaUrl:current ? item.mediaUrl : "",
        mediaType:current ? item.mediaType : ""};
    });
    if (next === "test") Object.assign(source,{clipsPlaying});
  }
  if (record.libraryId === 8 && next !== "introduction") Object.assign(source,{isWhatNext:true});
  if (record.libraryId === 8 && step === "playResolution") {
    Object.assign(source,{whatNextStage:"fullVideo",mediaUrl:test.mediaUrl,mediaType:test.mediaType});
  }
  const data:DocumentData = projectedFields(pilot ? null : record.libraryId,next,source);
  if (next === "solution" && record.libraryId === 22) data.numericScoringVersion = test.numericScoringVersion ?? 1;
  if (next === "solution" && record.libraryId === 9) data.anagramReview = true;
  if (record.libraryId === 36 && typeof data.content === "string" && data.content) {
    const clues = readCodeClues(data.content).map(({text,imageUrl}) => ({text,imageUrl}));
    data.content = JSON.stringify({clues});
  }
  if (data.observationQuestions === false && next === "test") data.observationRun = randomBytes(16).toString("hex");
  if (deadline) data.answerDeadline = deadline;
  if (next === "test" && !clipsPlaying && (!videoQuestion || questionsOpen)) state.roundStartedAt = FieldValue.serverTimestamp();
  if (data.mediaUrl) data.mediaName = "Recurso de la prueba";
  if (clue && next !== "introduction") {
    const ids:string[] = active.pasitoRoster ?? roster.map(item => item.id);
    const run = active.pasitoRunId || state.activeTestId;
    const clueId = pasitoClueKey(run,clueIndex);
    Object.assign(data,{pasitoRunId:run,pasitoRoster:ids,pasitoClueId:clueId});
    if (next === "answers" || next === "solution") {
      const replies = answers.filter(a => a.clueId === clueId);
      const result = evaluatePasitoClue(ids,replies,test.solution);
      // Only disclose whether the next action is another clue. No winner names before reveal.
      data.pasitoEnd = result.winners.length > 0 || clueIndex === 3;
      if (next === "answers") data.pasitoReplies = ids.map(ownerId => {
        const reply = replies.find(a => a.ownerId === ownerId);
        return {ownerId,name:name(ownerId),value:reply?.value ?? null,pass:reply?.pass ?? false};
      });
      else data.pasitoWinners = result.winners.map(({id,ownerId}) => ({
        answerId:id,teamId:roster.find(item => item.id === ownerId)?.teamId ?? null,name:name(ownerId),points:4-clueIndex,
      }));
    }
  }
  if (competitiveTurns && next === "test") data.advanced = {status:"ready"};
  if (competitiveTurns && next === "answers") data.advanced = active.advanced;
  if (["hidden_ad","geo_pin","connections","secret_code","auction","hot_potato"].includes(test.mechanicId) && next === "solution") {
    data.advanced = {results:rankAdvancedRound(test.mechanicId,test.solution,test.points,roster,
      answers.map(a => ({...a,teamId:a.ownerId})),active.advanced ?? {},test.potatoRulesVersion)};
  }
  if (performance && next !== "introduction") {
    const teams = individual ? await contestants(tx,session,false) : roster;
    const promptError = performancePromptError(test.content,teams.length,test.mechanicId);
    check(!promptError,promptError);
    data.performance = active.performance ?? {
      teamIds:[...teams].sort((a,b)=>a.name.localeCompare(b.name,"es") || a.id.localeCompare(b.id)).map(team=>team.id),
      completed:0,turn:null,
    };
    if (next === "solution") {
      data.solution = readPrompts(test.content).slice(0,data.performance.teamIds.length * cardsPerTeam(test.mechanicId,readPrompts(test.content).length,data.performance.teamIds.length))
        .map(prompt=>test.mechanicId === "taboo" ? readTabooCard(prompt).word : prompt).join("\n");
    }
  }
  if (record.libraryId === 31 && (next === "answers" || next === "solution")) {
    const results = rankTopTen(readTopTen(test.solution),roster,answers.map(answer => ({
      value:answer.value,teamId:answer.ownerId,
    })),test.points);
    data.topTenReview = next === "answers"
      ? results.map(({teamId,name,hits,points})=>({teamId,name,hits,points}))
      : results;
    if (active.topTenResults) data.topTenResults = results;
  }
  state.activePhase = next;
  state.activeTestData = data;
  state.paused = false;
  state.mediaPaused = false;
  state.remainingMs = null;
}

async function possiblePoints(tx:Transaction, session:DocumentReference, active:DocumentData, answer:DocumentSnapshot) {
  const value = String(answer.get("value"));
  if (active.mechanicId === "ordering") return readLetterSequence(value).join("") === readLetterSequence(active.solution).join("") ? active.points : 0;
  if (active.mechanicId === "silhouette") {
    const replies = await tx.get(session.collection("answers").where("testId","==",answer.get("testId")));
    const alreadyScored = replies.docs.some(other => other.get("teamId") === answer.get("teamId") && other.get("awardedPoints") > 0);
    return alreadyScored ? 0 : silhouettePointsForClue(answer.get("clueIndex"));
  }
  if (active.anagramReview) {
    const normalized = normalizeRoundAnswer(value);
    const solution = normalizeRoundAnswer(active.solution);
    if (normalized === solution) return active.points as number;
    const replies = await tx.get(session.collection("answers").where("testId","==",answer.get("testId")));
    if (replies.docs.some(other => normalizeRoundAnswer(other.get("value")) === solution)) return 0;
    const remaining = [...solution];
    const validLetters = normalized && [...normalized].every(letter => {
      const index = remaining.indexOf(letter);
      if (index < 0) return false;
      remaining.splice(index,1);
      return true;
    });
    // The host adjudicates the longest valid alternative. The server checks its letters.
    return validLetters ? 1 : 0;
  }
  if (active.numericScoringVersion) return numericCloseAnswerPoints(value,active.solution,active.points,active.numericScoringVersion);
  if (active.mechanicId === "number") {
    const number = readExactNumber(value);
    return number !== null && number === readExactNumber(active.solution) ? active.points : 0;
  }
  if (active.isWhatNext || active.mechanicId === "multiple_choice") return value === active.solution ? active.points : 0;
  if (active.isAltoElLapiz || active.isElPrecioJusto) {
    const replies = await tx.get(session.collection("answers").where("testId","==",answer.get("testId")));
    if (active.isAltoElLapiz) {
      const normalized = normalizeAltoElLapizAnswer(value);
      const repeated = replies.docs.some(other => other.id !== answer.id && normalizeAltoElLapizAnswer(other.get("value")) === normalized);
      return repeated ? 1 : 2;
    }
    const winningIds = closestPriceGuessTeamIds(replies.docs.map(reply => ({
      teamId:reply.id,value:reply.get("value"),
    })),active.priceTotal);
    return winningIds.includes(answer.id) ? active.points : 0;
  }
  return active.points as number;
}

async function score(tx:Transaction, session:DocumentReference, state:DocumentData, body:Command) {
  const active = state.activeTestData;
  const canReview = state.activePhase === "answers" && (body.action === "topTenAward" ||
    (active.isLaLista && ["listAward", "score"].includes(String(body.action))) ||
    (active.isAltoElLapiz && ["review", "score"].includes(String(body.action))));
  check((state.activePhase === "solution" || canReview) && state.activeTestId !== MOBILE_PILOT_TEST_ID);
  const awards = new Map<string,number>();
  function add(teamId:string|null,points:number) {
    if (teamId && points) awards.set(key(teamId),(awards.get(teamId) ?? 0)+points);
  }
  if (body.action === "listAward") {
    check(active.isLaLista && !active.listScored);
    const individual = active.participationMode === "individual";
    const [replies,roster] = await Promise.all([
      tx.get(session.collection("answers").where("testId","==",state.activeTestId)),
      contestants(tx,session,individual),
    ]);
    check(replies.docs.every(reply=>reply.get("reviewed")), "Revisa todas las palabras antes de puntuar.");
    const entries = new Map<string,Set<string>>();
    for (const reply of replies.docs) {
      if (!reply.get("valid")) continue;
      const ownerId = reply.get(individual ? "authUid" : "teamId");
      const words = entries.get(ownerId) ?? new Set<string>();
      words.add(normalizeRoundAnswer(reply.get("value")));
      entries.set(ownerId,words);
    }
    const best = Math.max(0,...Array.from(entries.values(),words=>words.size));
    for (const contestant of roster) {
      if (best && entries.get(contestant.id)?.size === best) add(contestant.teamId,active.points);
    }
    active.listScored = true;
  } else if (body.action === "topTenAward") {
    check(active.mechanicId === "top_ten" && !active.topTenResults && Array.isArray(active.topTenReview) &&
      (active.participationMode || state.settings.participationMode) !== "oral");
    const individual = active.participationMode === "individual";
    const roster = await contestants(tx,session,individual);
    const results = readTopTenResults(active.topTenReview);
    for (const result of results) add(roster.find(entry=>entry.id===result.teamId)?.teamId ?? null,result.points);
    active.topTenResults = results;
  } else if (body.action === "winners") {
    const winners = readPasitoWinners(active.pasitoWinners);
    check(winners.length && !active.pasitoAwarded);
    winners.forEach(w => add(w.teamId,w.points));
    active.pasitoAwarded = true;
  } else if (body.action === "advanced") {
    check(Array.isArray(active.advanced?.results) && !active.advanced.scored);
    const individual = active.participationMode === "individual";
    const roster = await contestants(tx,session,individual);
    for (const result of active.advanced.results as RoundResult[])
      add(roster.find(item => item.id === result.teamId)?.teamId,result.points);
    active.advanced.scored = true;
  } else {
    let points = body.points;
    if (body.action === "review" && points === "cinema") {
      check(Array.isArray(active.cinemaItems) && active.cinemaItems.length === CINEMA_LETTERS.length);
      const entry = await tx.get(session.collection("answers").doc(key(body.answerId)));
      check(entry.get("testId") === state.activeTestId);
      points = cinemaAwardedPoints(readCinemaCorrectLetters(entry.get("correctLetters")).length);
    }
    check(typeof points === "number" && Number.isSafeInteger(points) && Math.abs(points) <= 100);
    if (body.action === "review") {
      const answer = await tx.get(session.collection("answers").doc(key(body.answerId)));
      check(answer.get("testId") === state.activeTestId && !answer.get("reviewed") && !active.isPasitoAPasito &&
        !active.advanced);
      const allowed = active.isMilOjos ? points === 1 || points === 2
        : active.cinemaItems ? body.points === "cinema"
        : points === await possiblePoints(tx,session,active,answer);
      check(points === 0 || allowed,
        "La puntuación no corresponde a esta respuesta.");
      if (active.isLaUnion && points > 0) {
        const pairs = readLaUnionPairs(answer.get("value"));
        const solution = readLaUnionPairs(active.solution);
        check(Object.entries(solution).every(([letter,number]) => pairs[letter as keyof typeof pairs] === number),
          "La unión requiere las cinco parejas correctas.");
      }
      add(answer.get("teamId"),points);
      tx.update(answer.ref,{reviewed:true,awardedPoints:points});
    } else add(key(body.teamId),points);
  }
  for (const [teamId,points] of awards) tx.update(session.collection("teams").doc(teamId),{score:FieldValue.increment(points)});
  tx.create(session.collection("scores").doc(String(state.revision)),{
    testId:state.activeTestId,assignedBy:state.hostId,createdAt:FieldValue.serverTimestamp(),
    awards:Array.from(awards,([teamId,points]) => ({teamId,points})),
  });
}


export async function submitSurpriseTopTen(db:Firestore, uid:string, body:Command) {
  const session = db.collection("sessions").doc(key(body.sessionId));
  check(typeof body.value === "string" && body.value.trim().length <= 100 && normalizeRoundAnswer(body.value));
  const value = body.value.trim();
  return db.runTransaction(async tx => {
    const memberRef = session.collection("participants").doc(uid);
    const [stage,member] = await tx.getAll(current(session),memberRef);
    const state = stage.data();
    const active = state?.activeTestData;
    if (!state?.surprise || member.get("authUid") !== uid || active?.mechanicId !== "top_ten") throw missing();
    const deadline = active.answerDeadline?.toMillis();
    check(state.status === "live" && state.activePhase === "test" && !state.paused && (!deadline || deadline > Date.now()));
    const individual = (active.participationMode || state.settings.participationMode) === "individual";
    check(individual || (active.participationMode || state.settings.participationMode) === "team");
    const teamId = key(member.get("teamId"));
    if (!individual && (await tx.get(session.collection("teams").doc(teamId))).get("captainUid") !== uid) throw missing();
    const ownerId = individual ? uid : teamId;
    const test = await tx.get(db.collection("surpriseContests").doc(state.contestId).collection("tests").doc(state.activeTestId));
    check(test.get("libraryId") === 31);
    const answerId = state.activeTestId + "_top_" + digest(ownerId+"\0"+normalizeRoundAnswer(value));
    const reply = session.collection("answers").doc(answerId);
    if ((await tx.get(reply)).exists) return {submitted:true};
    const hits = collectTopTenHits(readTopTen(test.get("solution")), [{teamId:ownerId,value}]).get(ownerId);
    tx.create(reply,{authUid:uid,teamId,testId:state.activeTestId,value,reviewed:false,submittedAt:FieldValue.serverTimestamp()});
    tx.create(session.collection("receipts").doc(answerId),{testId:state.activeTestId,teamId,clueId:""});
    if (hits?.size) {
      const board = session.collection("topTen").doc(state.activeTestId).collection(individual ? "players" : "teams").doc(ownerId);
      tx.set(board,{hits:Object.fromEntries(hits)},{merge:true});
    }
    return {submitted:true};
  });
}


function nextBid(state:AdvancedState, body:Command) {
  check(state.auction?.turnId === body.turnId && typeof body.value === "number");
  const next = advanceAuction(state,body.value,randomBytes(16).toString("hex"));
  check(next,"La puja debe superar la vigente.");
  return next;
}

export async function submitSurpriseBid(db:Firestore, uid:string, body:Command) {
  const session = db.collection("sessions").doc(key(body.sessionId));
  return db.runTransaction(async tx => {
    const [stage,member] = await tx.getAll(current(session),session.collection("participants").doc(uid));
    const state = stage.data();
    const active = state?.activeTestData;
    if (!state?.surprise || state.status !== "live" || state.activePhase !== "test" || member.get("authUid") !== uid ||
      active.mechanicId !== "auction") throw missing();
    const mode = active.participationMode || state.settings.participationMode;
    const owner = active.advanced.auction?.queue[0]?.id;
    const teamId = member.get("teamId");
    if (!(mode === "individual" && owner === uid || mode === "team" && typeof teamId === "string" && owner === teamId))
      throw missing();
    if (mode === "team" && (await tx.get(session.collection("teams").doc(teamId))).get("captainUid") !== uid) throw missing();
    active.advanced = nextBid(active.advanced,body);
    save(tx,session,state);
    return {submitted:true};
  });
}

async function changeTurnCompetition(tx:Transaction, session:DocumentReference, state:DocumentData, body:Command) {
  const active = state.activeTestData;
  const round:AdvancedState = active.advanced;
  check(state.activePhase === "test" && round && ["auction","hot_potato"].includes(active.mechanicId));
  const action = body.action;
  if (active.mechanicId === "hot_potato") {
    const clock = session.collection("private").doc("potato");
    if (action === "startPotato") {
      check(round.status === "ready");
      const teams = await contestants(tx,session,false);
      check(teams.length >= 2,"Se necesitan al menos dos equipos.");
      const teamIds = teams.map(team=>team.id);
      tx.set(clock,{testId:state.activeTestId,endsAt:Timestamp.fromMillis(Date.now()+randomInt(60_001,120_000))});
      active.advanced = {status:"running",teamIds,turn:0,passed:0,teamId:teamIds[0]};
      return true;
    }
    check((action === "passPotato" || action === "tickCompetition") && round.status === "running" && round.teamIds?.length);
    const hidden = await tx.get(clock);
    check(hidden.get("testId") === state.activeTestId);
    if (Date.now() >= hidden.get("endsAt").toMillis()) {
      round.status = "done";
      tx.delete(clock);
      return true;
    }
    if (action === "tickCompetition") return false;
    const turn = ((round.turn ?? 0)+1) % round.teamIds.length;
    Object.assign(round,{turn,teamId:round.teamIds[turn],passed:(round.passed ?? 0)+1});
    return true;
  }
  switch (action) {
    case "startAuction": {
      check(round.status === "ready");
      const roster = await contestants(tx,session,active.participationMode === "individual");
      check(roster.length);
      active.advanced = startAuction(roster.map(({id,name})=>({id,name})),randomInt(roster.length),randomBytes(16).toString("hex"));
      return true;
    }
    case "auctionMove":
      check((active.participationMode || state.settings.participationMode) === "oral");
      active.advanced = nextBid(round,body);
      return true;
    case "auctionChallenge":
      check(round.status === "awarded");
      Object.assign(round,{status:"challenge",hits:0,endsAt:Date.now()+AUCTION_CHALLENGE_MS});
      return true;
    case "auctionCount": case "auctionLost": case "tickCompetition":
      check(round.status === "challenge" && round.endsAt && round.bids?.length);
      if (Date.now() >= round.endsAt || action === "auctionLost") {
        Object.assign(round,{status:"done",outcome:"lost"});
        return true;
      }
      if (action === "tickCompetition") return false;
      round.hits = (round.hits ?? 0)+1;
      if (round.hits >= round.bids[0].bid) Object.assign(round,{status:"done",outcome:"won"});
      return true;
    default: throw new ApiError(400,"Acción de ronda desconocida.");
  }
}

export async function controlSurprise(db:Firestore,uid:string,body:Command) {
  const session = db.collection("sessions").doc(key(body.sessionId));
  return db.runTransaction(async tx => {
    const state = (await tx.get(current(session))).data();
    const action = body.action;
    if (!state?.surprise || state.status === "finished" || (action === "redeem" ? uid === state.hostId : uid !== state.hostId)) throw missing();
    if (action === "invite" || action === "redeem" || action === "revoke") return television(tx,session,uid,body);
    check(state.revision === body.revision);
    const phase = state.activePhase;
    const active = state.activeTestData;
    const ids:string[] = state.testIds;
    const position = ids.indexOf(state.activeTestId);
    switch (action) {
      case "finish":
        if (active.mechanicId === "hot_potato") tx.delete(session.collection("private").doc("potato"));
        if (active.performance?.turn) tx.delete(session.collection("performancePrompts").doc(active.performance.turn.id));
        Object.assign(state,{status:"finished",showJoinQr:false,activeTestId:null,activePhase:null,
          intermissionNextTestId:null,activeTestData:{},testProgress:null,paused:false,remainingMs:null});
        tx.delete(session.collection("private").doc("pairing"));
        break;
      case "qr": state.showJoinQr = !state.showJoinQr; break;
      case "board": state.settings.showScoresOnTv = !state.settings.showScoresOnTv; break;
      case "opening":
        check(state.status === "waiting" && (body.screen === "lobby" ||
          (body.screen === "welcome" && state.openingScreen === "lobby") ||
          (body.screen === "rules" && state.openingScreen === "welcome")));
        state.openingScreen = body.screen;
        state.showJoinQr = body.screen === "lobby";
        break;
      case "pilot":
        check(state.status === "waiting" && state.openingScreen === "rules");
        Object.assign(state,{status:"live",showJoinQr:false,activeTestId:MOBILE_PILOT_TEST_ID});
        await phaseData(tx,session,state,"test",0);
        break;
      case "activate": {
        const nextId = state.intermissionNextTestId ?? ids[position+1];
        check(state.status === "live" && (phase === "solution" || (phase === "answers" && (active.isLaLista || active.isAltoElLapiz)) || state.intermissionNextTestId) &&
          nextId && nextId === body.testId);
        const progress = getContestTestProgress(ids.map(id => ({id})),nextId)!;
        const pause = shouldShowIntermission(state.testProgress,progress,state.intermissionShown === true);
        Object.assign(state,{activeTestId:pause ? null : nextId,activePhase:null,activeTestData:{},pilotCompleted:true,
          testProgress:pause ? null : progress,intermissionShown:pause || state.intermissionShown === true,
          intermissionNextTestId:pause ? nextId : null,roundStartedAt:FieldValue.serverTimestamp()});
        if (!pause) await phaseData(tx,session,state,"introduction",progress.number-1);
        break;
      }
      case "replay":
        check(phase === "introduction");
        state.introductionReplay = (state.introductionReplay ?? 0)+1;
        break;
      case "nextClue":
        check(phase === "answers" && (
          (active.isPasitoAPasito && active.pasitoEnd === false) ||
          (active.mechanicId === "silhouette" && active.pasitoClueIndex === 0)));
        await phaseData(tx,session,state,"test",position);
        break;
      case "startPotato": case "passPotato": case "startAuction": case "auctionMove":
      case "auctionChallenge": case "auctionCount": case "auctionLost": case "tickCompetition":
        if (!await changeTurnCompetition(tx,session,state,body)) return {revision:state.revision};
        break;
      case "startTurn": {
        const performance = active.performance;
        check(phase === "test" && performance && !performance.turn);
        const teamId = performance.teamIds[performance.completed];
        check(teamId,"Se han completado todos los turnos.");
        const performerUid = key(body.performerUid);
        const [team,member,test] = await tx.getAll(session.collection("teams").doc(teamId),
          session.collection("participants").doc(performerUid),
          db.collection("surpriseContests").doc(state.contestId).collection("tests").doc(state.activeTestId));
        check(team.exists && member.get("teamId") === teamId && member.get("connected") === true);
        const prompts = readPrompts(test.get("content"));
        const prompt = prompts[performance.completed];
        check(prompt);
        const id = randomBytes(16).toString("hex");
        const duration = roundDuration(active.mechanicId,test.get("duration"));
        performance.turn = {card:0,cards:cardsPerTeam(active.mechanicId,prompts.length,performance.teamIds.length),id,teamId,teamName:team.get("name"),performerUid,performerName:member.get("displayName"),
          endsAt:duration ? Timestamp.fromMillis(Date.now()+duration) : null};
        tx.create(session.collection("performancePrompts").doc(id),{text:prompt});
        break;
      }
      case "closeTurn":
        check(phase === "test" && active.performance?.turn);
        tx.delete(session.collection("performancePrompts").doc(active.performance.turn.id));
        active.performance.completed++;
        active.performance.turn = null;
        break;
      case "nextClip": {
        const ordering = active.mechanicId === "ordering";
        const startedAt = ordering ? state.orderingPlaybackStartedAt : state.cinemaPlaybackStartedAt;
        const minimum = ordering ? ORDERING_CLIP_DURATION_MS : CINEMA_CLIP_DURATION_MS;
        check(phase === "test" && active.clipsPlaying && !state.mediaPaused && Date.now() >= startedAt + minimum);
        await phaseData(tx,session,state,"test",position,"nextClip");
        break;
      }
      case "listWord": {
        check((phase === "answers" || phase === "solution") && active.isLaLista && !active.listScored && typeof body.valid === "boolean");
        const answer = await tx.get(session.collection("answers").doc(key(body.answerId)));
        check(answer.get("testId") === state.activeTestId);
        tx.update(answer.ref,{reviewed:true,valid:body.valid});
        break;
      }
      case "cinemaLetter": {
        check(phase === "solution" && active.cinemaItems && CINEMA_LETTERS.some(letter => letter === body.letter));
        const answer = await tx.get(session.collection("answers").doc(key(body.answerId)));
        check(answer.get("testId") === state.activeTestId && !answer.get("reviewed"));
        const letters = readCinemaCorrectLetters(answer.get("correctLetters"));
        const current = CINEMA_LETTERS.find(letter => letter === body.letter)!;
        tx.update(answer.ref,{correctLetters:letters.includes(current) ? letters.filter(letter=>letter!==current) : [...letters,current]});
        break;
      }
      case "openQuestions":
        check(phase === "test" && (active.whatNextStage === "preview" || (active.observationQuestions === false && active.observationEnded === true)));
        await phaseData(tx,session,state,"test",position,"openQuestions");
        break;
      case "playResolution":
        check(phase === "solution" && (
          (active.isAlPieDeLaLetra && !active.karaokeStage) ||
          (active.isWhatNext && active.whatNextStage !== "fullVideo")));
        await phaseData(tx,session,state,"solution",position,"playResolution");
        break;
      case "test": case "answers": case "solution":
        check((action === "test" && phase === "introduction") ||
          (action === "answers" && phase === "test" && !["drawing_telephone", "last_standing"].includes(active.mechanicId) && !active.clipsPlaying &&
            (!active.performance || active.performance.completed === active.performance.teamIds.length) &&
            (!["auction","hot_potato"].includes(active.mechanicId) || active.advanced?.status === "done") && active.whatNextStage !== "preview" && active.observationQuestions !== false) ||
          (action === "solution" && phase === "answers" && (!active.isPasitoAPasito || active.pasitoEnd)));
        await phaseData(tx,session,state,action,position);
        break;
      case "timer": {
        check(phase === "test" && (active.answerDeadline || state.paused));
        if (state.paused) {
          active.answerDeadline = Timestamp.fromMillis(Date.now()+state.remainingMs);
          state.remainingMs = null;
        } else {
          state.remainingMs = active.answerDeadline.toMillis()-Date.now();
          check(state.remainingMs > 0,"El tiempo ha terminado.");
          delete active.answerDeadline;
        }
        state.paused = !state.paused;
        state.mediaPaused = state.paused;
        break;
      }
      case "media":
        check(phase === "test" && !state.paused && (/^(audio|video)\//.test(active.mediaType) || active.whatNextPreviewUrl || active.clipsPlaying));
        if (active.clipsPlaying) {
          if (!state.mediaPaused) state.clipPausedAt = Date.now();
          else {
            const clock = active.mechanicId === "ordering" ? "orderingPlaybackStartedAt" : "cinemaPlaybackStartedAt";
            state[clock] += Date.now() - state.clipPausedAt;
            delete state.clipPausedAt;
          }
        }
        state.mediaPaused = !state.mediaPaused;
        break;
      case "score": case "review": case "winners": case "advanced": case "topTenAward": case "listAward":
        await score(tx,session,state,body);
        break;
      default: throw new ApiError(400,"Acción desconocida.");
    }
    save(tx,session,state);
    return {revision:state.revision+1};
  });
}
