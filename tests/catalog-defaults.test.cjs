/* eslint-disable @typescript-eslint/no-require-imports -- El cargador transforma TypeScript para las pruebas. */
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...options) {
  return resolveFilename.call(this, request.startsWith("@/") ? path.join(root, "src", request.slice(2)) : request, parent, ...options);
};
Module._extensions[".ts"] = (module, filename) => {
  const source = require("node:fs").readFileSync(filename, "utf8");
  module._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, fileName: filename }).outputText, filename);
};
const { initialTests } = require("../src/components/studio/data.ts");
const { telephoneTurnCount, telephoneTurnOrder } = require("../src/lib/telephone.ts");

test("la definición final corresponde a alguien que no vio la frase original", () => {
  assert.equal(telephoneTurnCount([2,2]),2);
  assert.equal(telephoneTurnCount([2,3]),4);
  assert.equal(telephoneTurnCount([2,5]),6);
  for (let size = 2; size <= 10; size++) {
    const players = Array.from({length:size}, (_, i) => ({id:String(i), name:String(i)}));
    for (let turns = telephoneTurnCount([size]); turns <= 10; turns += 2) {
      const order = telephoneTurnOrder(players, turns);
      assert.equal(order.length,turns);
      assert.notEqual(order.at(-1).id,order[0].id);
      assert.notEqual(order.at(-1).id,order.at(-2).id);
      assert.equal(new Set(order.map(player => player.id)).size,size);
    }
  }
});
const { roundDuration, rankTopTen, cardsPerTeam, performancePromptError, roundContentError } = require("../src/lib/rounds.ts");

test("A lo Picasso exige tres palabras por equipo y reparte todas las vueltas completas", () => {
  const content = "Faro\nCasa\n\nGato\nSol\nLuna\nTren";
  assert.ok(roundContentError({ mechanicId: "drawing", content: "Faro\nCasa" }));
  assert.ok(roundContentError({ mechanicId: "drawing", content: "Faro\nCasa\nfaro" }));
  assert.equal(performancePromptError(content, 2, "drawing"), "");
  assert.match(performancePromptError(content, 3, "drawing"), /3 consignas/);
  assert.ok(performancePromptError(content, 0, "drawing"));
  assert.equal(cardsPerTeam("drawing", 7, 2), 3);
  assert.equal(cardsPerTeam("drawing", 12, 3), 4);
  for (const kind of ["mime", "taboo"]) {
    assert.equal(performancePromptError(content, 6, kind), "");
    assert.equal(cardsPerTeam(kind, 12, 3), 3);
  }
});
const { readTestMechanicId, numericCloseAnswerPoints } = require("../src/lib/domain.ts");
const { connectionBoard, connectionHits, advancedContentError, rankAdvancedRound } = require("../src/lib/advanced-rounds.ts");
const { readImportManifest } = require("../src/lib/import-manifest.ts");
const { importContentIssues } = require("../src/lib/import-validation.ts");
const {historyFingerprints} = require("../src/lib/content-history.ts");

test("historial distingue preguntas, combinaciones, entidades y bytes de una temática",()=>{
  const keys=(libraryId,content,solution,media=[],history)=>historyFingerprints(null,[{
    test:{libraryId,content,solution,history},media,
  }]);
  const find=(entries,code)=>entries.filter(entry=>entry.code===code).map(entry=>entry.key);
  const a=keys(17,"¿Dónde está Ávila?","Castilla y León");
  const b=keys(17,"  DONDE   ESTA AVILA!!!","castilla y leon");
  assert.deepEqual(a,b);
  assert.notDeepEqual(find(a,"exact_question"),find(keys(17,"¿Dónde está Burgos?","Castilla y León"),"exact_question"));
  assert.deepEqual(keys(15,"Ciudades",""),[]);
  assert.deepEqual(keys(33,"Ciudades",""),[]);
  assert.deepEqual(keys(4,"Pescado\nDormido","Frito"),keys(4," DORMIDO\nPESCADO","FRITO"));
  const films=keys(13,"Título de otra región","El viaje",[],{
    entities:[{kind:"film",id:"catalogo:42",aliases:["The Journey"]}],
  });
  const rebus=keys(3,"🚀🎻","THE JOURNEY");
  assert.ok(find(films,"possible_entity").some(key=>find(rebus,"possible_entity").includes(key)));
  assert.ok(!find(films,"exact_test").some(key=>find(rebus,"exact_test").includes(key)));
  const x=keys(17,"Mapa","Sevilla",[{field:"mediaUrl",hash:"a",identity:"archivo:foto1"}]);
  const y=keys(17,"Otro mapa","Cádiz",[{field:"mediaUrl",hash:"b",identity:"archivo:foto1"}]);
  assert.deepEqual(find(x,"possible_resource"),find(y,"possible_resource"));
  assert.notDeepEqual(find(x,"exact_bytes"),find(y,"exact_bytes"));
  assert.deepEqual(find(x,"exact_bytes"),find(keys(26,"Rebus","Palabra",[{field:"mediaUrl",hash:"a"}]),"exact_bytes"));
  assert.ok(!find(keys(22,"A","33"),"possible_entity").length);
});
const { projectedFields, surpriseEnabled, verifiedTests } = require("../src/lib/surprise-policy.ts");

test("sorpresa solo se habilita con el proyecto ficticio y los tres emuladores", (t) => {
  const local = {
    NODE_ENV: "development",
    CONTEST_SURPRISE_QA: "true",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-noshe-generador",
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "demo-noshe-generador.appspot.com",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8188",
    FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9198",
    FIREBASE_STORAGE_EMULATOR_HOST: "127.0.0.1:9298",
  };
  const saved = Object.fromEntries(Object.keys(local).map(key=>[key,process.env[key]]));
  t.after(() => {
    for (const [key,value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  Object.assign(process.env,local);
  assert.equal(surpriseEnabled(),true);
  for (const [key,value] of Object.entries(local)) {
    process.env[key] = key === "NODE_ENV" ? "production" : "incorrecto";
    assert.equal(surpriseEnabled(),false,key);
    process.env[key] = value;
  }
});

test("sorpresa solo proyecta los campos admitidos de la fase activa", () => {
  const data = {
    name: "Prueba", content: "Pregunta", solution: "Respuesta", future: "Secreto",
    logoSolutionImageUrl: "privado", logoMysteryImageUrl: "pregunta", cinemaItems: ["futuro"],
    pilotOptions: ["A", "B"], pilotCorrectOption: "B",
  };
  assert.deepEqual(projectedFields(1, "introduction", data), {name: data.name});
  assert.deepEqual(projectedFields(1, "test", data), {name: data.name, logoMysteryImageUrl: "pregunta"});
  assert.deepEqual(projectedFields(1, "solution", data), {name: data.name, solution: data.solution, logoSolutionImageUrl: "privado"});
  assert.deepEqual(projectedFields(17, "answers", data), {name: data.name, content: data.content});
  assert.deepEqual(projectedFields(null, "test", data), {name: data.name, pilotOptions: data.pilotOptions});
  assert.equal(projectedFields(null, "solution", data).pilotCorrectOption, "B");
  assert.throws(() => projectedFields(999, "test", data));
});

test("las nuevas plantillas usan las duraciones y puntuaciones configurables acordadas", () => {
  const settings = { 1: [0, 1], 3: [0, 1], 6: [300, 2], 7: [0, 2], 9: [120, 2], 19: [0, 1], 20: [0, 4], 21: [0, 3], 22: [300, 3], 23: [0, 2], 26: [0, 2], 27: [240, 3], 29: [90, 1], 31: [90, 3], 32: [60, 1], 35: [120, 2], 36: [120, 2], 37: [0, 1] };
  for (const [id, [seconds, points]] of Object.entries(settings)) {
    const template = initialTests.find((entry) => entry.id === Number(id));
    assert.ok(template, `Falta plantilla ${id}`);
    assert.equal(roundDuration(readTestMechanicId(template.mechanicId, template.name), template.duration), seconds * 1000, template.name);
    assert.equal(template.points, points, template.name);
  }
});

test("El último en pie conserva relojes, respeta la rotación y elimina por fallo o por tiempo", () => {
  const { advanceStanding, standingView } = require("../src/lib/last-standing.ts");
  const teams = ["A","B","C"].map(id => ({
    id, name: id, ms: 90_000, players: [1,2,3].map(i => ({ id: id+i, name: id+i })),
  }));
  const start = {id:"ronda", teams, turn:0, index:0, image:0, endsAt:90_000, status:"running"};
  assert.equal(advanceStanding(start,"timeout",7_000,12),null);
  const a = advanceStanding(start,"correct",7_000,12);
  assert.deepEqual(a.teams.map(t => t.ms),[83_000,90_000,90_000]);
  assert.equal(standingView(a).actorId,"B1");
  const b = advanceStanding(a,"incorrect",8_000,12);
  assert.deepEqual(b.teams.map(t => t.ms),[83_000,87_000,90_000]);
  assert.equal(standingView(b).actorId,"C1");
  const c = advanceStanding(b,"correct",10_000,12);
  assert.equal(standingView(c).actorId,"A1");
  assert.equal(c.endsAt-10_000,83_000);
  const a2 = advanceStanding(c,"incorrect",11_000,12);
  assert.equal(standingView(a2).actorId,"B2");
  const b2 = advanceStanding(a2,"correct",a2.endsAt,12);
  assert.equal(b2.teams[1].ms,0);
  assert.equal(b2.verdict,"timeout");
  const c2 = advanceStanding(b2,"timeout",b2.endsAt,12);
  assert.equal(c2.status,"winner");
  assert.equal(standingView(c2).teamId,"A");
  assert.equal(standingView(c2).actorId,"A2");
  assert.equal(advanceStanding(start,"correct",7_000,1).status,"exhausted");
});

test("Top 10 conserva 2/1 para versiones anteriores y admite 3/2 en la nueva", () => {
  const list = Array.from({ length: 10 }, (_, i) => [`respuesta${i}`]);
  const teams = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
  const answers = [{ teamId: "a", value: "respuesta0" }, { teamId: "b", value: "respuesta0" }];
  assert.deepEqual(rankTopTen(list, teams, answers).map((r) => r.points), [1, 1]);
  assert.deepEqual(rankTopTen(list, teams, answers, 3).map((r) => r.points), [2, 2]);
  const complete = list.map(([value]) => ({ teamId: "a", value }));
  assert.equal(rankTopTen(list, teams, complete, 3)[0].points, 3);
});

test("Uno arriba uno abajo diferencia acierto exacto y margen sin alterar puntuaciones antiguas", () => {
  assert.equal(numericCloseAnswerPoints("10", "10", 3, 2), 3);
  assert.equal(numericCloseAnswerPoints("9", "10", 3, 2), 2);
  assert.equal(numericCloseAnswerPoints("11", "10", 3, 2), 2);
  assert.equal(numericCloseAnswerPoints("12", "10", 3, 2), 0);
  assert.equal(numericCloseAnswerPoints("9", "10", 1), 1);
});

test("La patata caliente resta solo al perdedor en la versión nueva", () => {
  const teams = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
  const state = { teamIds: ["a", "b"], teamId: "a" };
  assert.deepEqual(rankAdvancedRound("hot_potato", "", 1, teams, [], state, 2).map((r) => r.points), [-1, 0]);
  assert.deepEqual(rankAdvancedRound("hot_potato", "", 1, teams, [], state).map((r) => r.points), [0, 1]);
});

test("el catálogo de la API rechaza peticiones sin autenticación", async () => {
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-noshe-generador";
  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8188";
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9198";
  const { GET } = require("../src/app/api/import/catalog/route.ts");
  const response = await GET(new Request("http://localhost/api/import/catalog"));
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("el manifiesto limita identificadores, duplicados y datos específicos", () => {
  const item = { libraryId: 5, content: "", solution: "ABCDE", duration: "5", points: 1, participationMode: "team", assets: {}, details: '{"orderingItems":[]}' };
  const manifest = { schemaVersion: 1, contest: { name: "Demo", subtitle: "", surprise: true }, pilot: { question: "P", answers: { A: "A", B: "B", C: "C", D: "D" }, correctOption: "A", duration: "0", participationMode: "team" }, tests: [item] };
  assert.ok(readImportManifest(manifest));
  assert.equal(readImportManifest({ ...manifest, tests: [item, item] }), null);
  assert.equal(readImportManifest({ ...manifest, tests: [{ ...item, details: "[]" }] }), null);
  assert.equal(readImportManifest({ ...manifest, tests: [{ ...item, assets: { mediaUrl: "https://example.test/a" } }] }), null);
});

test("las comprobaciones de contenido rechazan anagramas y pistas incompletas", () => {
  const base = { libraryId: 9, content: "sociedad", solution: "sociedad", duration: "2", points: 2, participationMode: "team", assets: {} };
  assert.ok(importContentIssues(base).includes("anagram_invalid"));
  assert.ok(importContentIssues({ ...base, libraryId: 20, content: JSON.stringify({ clues: [{ kind: "text", text: "Pista" }] }) }).includes("clue_count_invalid"));
  assert.ok(importContentIssues({ ...base, libraryId: 26, content: "", solution: "respuesta" }).includes("riddle_image_missing"));
});

test("una duración guardada en concursos anteriores conserva su interpretación", () => {
  assert.equal(roundDuration("mime", ""), 60_000);
  assert.equal(roundDuration("number", "2.5"), 150_000);
  assert.equal(roundDuration("secret_code", "1.5"), 90_000);
});

test("La conexión oculta puntúa tres grupos completos y conserva la versión anterior", () => {
  const solution = "A|a1|a2|a3|a4\nB|b1|b2|b3|b4\nC|c1|c2|c3|c4";
  const board = connectionBoard(solution);
  const answer = ["a", "b", "c"].map((prefix) => board.map(({ word }, i) => word.startsWith(prefix) ? i.toString(16) : "").join("")).join("-");
  assert.equal(connectionHits(solution, answer), 3);
  assert.equal(connectionHits(solution, "0000-1111-2222"), null);
  assert.equal(advancedContentError({ mechanicId: "connections", content: "", solution, mediaUrl: "", mediaType: "" }), "");
  const results = rankAdvancedRound("connections", solution, 2, [{ id: "1", name: "Uno" }], [{ teamId: "1", value: answer, submittedAt: 1 }], {});
  assert.equal(results[0].points, 2);
  const old = solution + "\nD|d1|d2|d3|d4";
  assert.equal(connectionHits(old, "0123-4567-89ab-cdef"), 4);
  assert.equal(advancedContentError({ mechanicId: "connections", content: "", solution: old, mediaUrl: "", mediaType: "" }), "");
});

const {convertImport} = require("../src/lib/import-converter.ts");
const {readHostTest} = require("../src/lib/read-host-test.ts");
const {publicTestForPhase} = require("../src/lib/host-projection.ts");
const {canActivateTest} = require("../src/lib/test-readiness.ts");

const {completeImport} = require("./import-fixture.cjs");

test("39 adaptadores, versiones, activación y proyección por fase",()=>{
  const {manifest,assets}=completeImport(initialTests);
  assert.ok(readImportManifest(manifest));
  const result=convertImport(manifest,"a".repeat(64),assets);
  assert.equal(result.ok,true,JSON.stringify(result.issues));
  assert.equal(result.tests.length,39);
  assert.deepEqual(verifiedTests, result.tests.map(({libraryId})=>libraryId));
  assert.equal(result.bindings.length,assets.size);
  assert.equal(result.tests[21].numericScoringVersion,2);
  assert.equal(result.tests[30].topTenScoringVersion,2);
  assert.equal(result.tests[33].potatoRulesVersion,2);
  assert.equal(result.tests[35].solution,"0123");
  for(const [index,test] of result.tests.entries()){
    const host=readHostTest("test",test,99);
    assert.equal(host.order,index);
    assert.ok(canActivateTest(host),host.name);
    const intro=publicTestForPhase(host,"introduction");
    assert.equal(intro.content,"");
    assert.equal(intro.solution,undefined);
    for (const phase of ["introduction","test","answers"]) {
      const safe = projectedFields(test.libraryId,phase,{
        ...publicTestForPhase(host,phase),solution:"reservada",future:"privada",
      });
      assert.equal(safe.solution,undefined,host.name);
      assert.equal(safe.future,undefined,host.name);
      if (phase==="introduction") {
        assert.equal(safe.content,undefined,host.name);
        assert.doesNotMatch(JSON.stringify(safe),/api\/import\/media/,host.name);
      }
    }
    assert.equal(publicTestForPhase(host,"test").solution,undefined);
    assert.equal(publicTestForPhase(host,"answers").solution,undefined);
    const missing = {...manifest,tests:[{...manifest.tests[index],content:"",solution:"",assets:{}}]};
    assert.equal(convertImport(missing,"draft",assets).ok,false,host.name);
  }
  const movie = {
    ...readHostTest("test", result.tests[12], 0),
    mechanicTitle: "La peruanada",
    mediaUrl: "https://example.org/cartel.webp",
    mediaName: "cartel.webp",
    mediaType: "image/webp",
  };
  for (const phase of ["introduction", "test", "answers"]) {
    assert.equal(publicTestForPhase(movie, phase).mediaUrl, undefined);
  }
  assert.equal(publicTestForPhase(movie, "solution").mediaUrl, movie.mediaUrl);

  const project=(id,...args)=>publicTestForPhase(readHostTest("test",result.tests[id-1],0),...args);
  assert.equal(project(8,"test").mediaUrl,undefined);
  assert.equal(project(8,"test").content,"");
  assert.equal(project(8,"test","question").mediaUrl,undefined);
  assert.ok(project(8,"test","question").content.includes("Uno"));
  assert.ok(project(8,"test","fullVideo").mediaUrl);
  assert.equal(project(14,"test").content,"");
  assert.ok(project(14,"test").mediaUrl);
  const questions = project(14,"test","preview",false,0,undefined,true);
  assert.equal(questions.mediaUrl,undefined);
  assert.ok(questions.content.includes("P1"));
  const studio = {...readHostTest("studio",result.tests[13],0),mediaUrl:"https://example.test/video.mp4"};
  const deadline = {seconds:123};
  const watching = publicTestForPhase(studio,"test","preview",false,0,deadline);
  assert.equal(watching.mediaUrl,studio.mediaUrl);
  assert.equal(watching.observationQuestions,false);
  assert.equal(watching.answerDeadline,undefined);
  assert.equal(watching.content,"");
  assert.ok(!JSON.stringify(watching).includes("P1"));
  const answering = publicTestForPhase(studio,"test","preview",false,0,deadline,true);
  assert.equal(answering.observationQuestions,true);
  assert.equal(answering.mediaUrl,undefined);
  assert.equal(answering.content,studio.content);
  assert.equal(answering.answerDeadline,deadline);
  assert.equal(project(18,"solution").mediaUrl,undefined);
  assert.ok(project(18,"solution","preview",true).mediaUrl);
  assert.equal(project(20,"test").content,"A");
  assert.ok(project(20,"test","preview",false,1).mediaUrl);
  const firstClue = project(20,"test","preview",false,0);
  const secondClue = project(20,"test","preview",false,1);
  assert.ok(!JSON.stringify(firstClue).includes(secondClue.mediaUrl));
  assert.ok(!JSON.stringify(project(20,"answers","preview",false,1)).includes(secondClue.mediaUrl));
  const silhouette = project(30,"test","preview",false,0).mediaUrl;
  const blurred = project(30,"test","preview",false,1).mediaUrl;
  const original = project(30,"solution","preview",false,1).mediaUrl;
  assert.equal(new Set([silhouette, blurred, original]).size,3);
  assert.ok([silhouette, blurred, original].every(url => url.startsWith("/api/import/media?ref=")));
  assert.ok(!JSON.stringify(project(30,"test","preview",false,0)).includes(blurred));
  assert.ok(!JSON.stringify(project(30,"test","preview",false,1)).includes(original));
  assert.equal(project(23,"test").priceItems[0].price,undefined);
  assert.equal(project(23,"solution").priceTotal,6);
  assert.deepEqual(project(23,"solution").priceItems.map(item => item.price), [1,2,3]);
  assert.ok(project(23,"solution").priceItems.every(item => item.mediaUrl));
  assert.equal(project(5,"test").orderingItems[0].year,undefined);
  assert.equal(project(10,"test").cinemaItems[0].movieTitle,undefined);
});

test("el conversor rechaza inyección de URL, archivos cruzados, tiempos, puntos y piloto ambiguo",()=>{
  const {manifest,assets}=completeImport(initialTests);
  function invalid(id,patch){
    const test={...manifest.tests[id-1],...patch};
    assert.equal(convertImport({...manifest,tests:[test]},"draft",assets).ok,false);
  }
  invalid(5,{solution:"ABCDE"});
  invalid(18,{content:'{"url":"https://example.test/privado"}'});
  invalid(20,{content:manifest.tests[19].content.replace('"kind":"image"','"kind":"image","imageUrl":"otro"')});
  invalid(25,{content:'{"question":"Q","answers":{},"images":{"A":"otra"}}'});
  invalid(37,{assets:manifest.tests[5].assets});
  invalid(1,{assets:{logoSolutionImageUrl:manifest.tests[0].assets.logoMysteryImageUrl,logoMysteryImageUrl:manifest.tests[0].assets.logoMysteryImageUrl}});
  invalid(31,{duration:"2"});invalid(31,{points:2});
  invalid(36,{solution:"123"});
  invalid(9,{solution:"ORDENADOR",content:"ODRAÑEDOR"});
  assert.equal(readImportManifest({...manifest,pilot:{...manifest.pilot,correctOption:["A"]}}),null);
  manifest.pilot.answers.B=manifest.pilot.answers.A;
  assert.equal(convertImport(manifest,"draft",assets).ok,false);
});

test("cada familia de medios rechaza referencias ajenas y MIME incompatibles", () => {
  const {manifest,assets} = completeImport(initialTests);
  for (const test of manifest.tests) {
    for (const [field,id] of Object.entries(test.assets)) {
      const subset = {...manifest,tests:[test]};
      const foreign = new Map(assets);
      foreign.delete(id);
      const missing = convertImport(subset,"draft",foreign);
      assert.equal(missing.ok,false,field);
      assert.ok(missing.issues.some(issue => issue.code === "asset_missing"),field);
      const wrongType = new Map(assets);
      wrongType.set(id,{contentType:"application/octet-stream"});
      const invalid = convertImport(subset,"draft",wrongType);
      assert.equal(invalid.ok,false,field);
      assert.ok(invalid.issues.some(issue => issue.code === "asset_type_invalid"),field);
    }
  }
});


test("cada ficha de biblioteca tiene una guía completa y con ejemplo propio", () => {
  const { libraryGuides } = require("../src/components/studio/library-guides.ts");
  assert.deepEqual(Object.keys(libraryGuides).map(Number).sort((a,b) => a-b), initialTests.map(test => test.id).sort((a,b) => a-b));
  for (const { id, name } of initialTests) {
    const guide = libraryGuides[id];
    for (const section of ["play", "scoring", "example"]) {
      assert.ok(guide[section].trim().length > 20, `${name}: falta ${section}`);
    }
    assert.ok(guide.content.length >= 2 && guide.content.every(step => step.trim().length > 10), name);
  }
  assert.equal(new Set(Object.values(libraryGuides).map(guide => guide.example)).size, initialTests.length);
});

test("biblioteca muestra una guía por prueba incluso sin concurso seleccionado", () => {
  const { renderToStaticMarkup } = require("react-dom/server");
  const { createElement } = require("react");
  const previous = Module._extensions[".tsx"];
  Module._extensions[".tsx"] = (module, filename) => {
    const source = require("node:fs").readFileSync(filename, "utf8");
    module._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 }, fileName: filename }).outputText, filename);
  };
  try {
    const { LibraryView } = require("../src/components/studio/LibraryView.tsx");
    const props = { contestTests: [], librarySearch: "", catalogActionBusy: false, onSearchChange() {}, onAddTest() {} };
    const html = renderToStaticMarkup(createElement(LibraryView, props));
    assert.equal((html.match(/aria-haspopup="dialog"/g) ?? []).length, initialTests.length);
    assert.equal((html.match(/disabled=""/g) ?? []).length, initialTests.length);
    assert.ok(html.includes('aria-label="Cómo funciona: Top 10"'));
    const filtered = renderToStaticMarkup(createElement(LibraryView, { ...props, librarySearch: "Top 10" }));
    assert.equal((filtered.match(/aria-haspopup="dialog"/g) ?? []).length, 1);
    assert.ok(filtered.includes('aria-label="Cómo funciona: Top 10"'));
  } finally {
    if (previous) Module._extensions[".tsx"] = previous;
    else delete Module._extensions[".tsx"];
  }
});
