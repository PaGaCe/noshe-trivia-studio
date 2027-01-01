/* eslint-disable @typescript-eslint/no-require-imports -- El cargador transforma TypeScript para las pruebas. */
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { test, after } = require("node:test");
const ts = require("typescript");
if (process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET !== "demo-noshe-generador.appspot.com" || process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8188" || process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9198" || process.env.FIREBASE_STORAGE_EMULATOR_HOST !== "127.0.0.1:9298" || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== "demo-noshe-generador") throw new Error("Usa únicamente los emuladores aislados de demo-noshe-generador.");
const root = path.resolve(__dirname, "..");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...options) { return resolveFilename.call(this, request.startsWith("@/") ? path.join(root, "src", request.slice(2)) : request, parent, ...options); };
Module._extensions[".ts"] = (module, filename) => module._compile(ts.transpileModule(require("node:fs").readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, fileName: filename }).outputText, filename);
const { GET, POST, PUT } = require("../src/app/api/import/drafts/route.ts");
const catalog = require("../src/app/api/import/catalog/route.ts");
const assets = require("../src/app/api/import/assets/route.ts");
const validate = require("../src/app/api/import/validate/route.ts");
after(async () => { const { serverServices } = require("../src/lib/contest-generator/firebase-server.ts"); await serverServices().db.terminate(); });

async function login() {
  const response = await fetch("http://127.0.0.1:9198/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: randomUUID() + "@example.test", password: randomUUID(), returnSecureToken: true }) });
  assert.equal(response.status, 200);
  return (await response.json()).idToken;
}
function request(token, method, body, suffix = "") {
  return new Request("http://localhost/api/import/drafts" + suffix, { method, headers: { authorization: "Bearer " + token, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
}
test("Mil ojos solo acepta el final de la reproducción activa y mantiene las preguntas cerradas", async t => {
  const prior = process.env.CONTEST_SURPRISE_QA;
  process.env.CONTEST_SURPRISE_QA = "true";
  t.after(() => prior === undefined ? delete process.env.CONTEST_SURPRISE_QA : process.env.CONTEST_SURPRISE_QA = prior);
  const { serverServices } = require("../src/lib/contest-generator/firebase-server.ts");
  const { POST: ended } = require("../src/app/api/observation/route.ts");
  const token = await login();
  const { db, auth } = serverServices();
  const { uid } = await auth.verifyIdToken(token);
  for (const surprise of [false,true]) {
    const room = db.collection("sessions").doc();
    const stage = surprise ? room.collection("stage").doc("current") : room;
    await room.set({surprise,accessCode:"123456",hostId:"host"});
    await stage.set({status:"live",activePhase:"test",activeTestData:{
      isMilOjos:true,observationQuestions:false,observationRun:"actual",content:"",
    }},{merge:true});
    const send = async run => (await ended(request(token,"POST",{sessionId:room.id,code:"123456",run}))).status;
    if (surprise) {
      assert.equal(await send("actual"),403);
      await room.collection("screens").doc(uid).set({enabled:true});
    } else {
      const participant = room.collection("participants").doc(uid);
      await participant.set({authUid:uid});
      assert.equal(await send("actual"),403);
      await participant.delete();
    }
    assert.equal(await send("anterior"),409);
    assert.equal((await stage.get()).get("activeTestData.observationEnded"),undefined);
    assert.equal(await send("actual"),200);
    assert.equal(await send("actual"),200);
    const data = (await stage.get()).get("activeTestData");
    assert.equal(data.observationEnded,true);
    assert.equal(data.observationQuestions,false);
    assert.equal(data.content,"");
    assert.equal(data.answerDeadline,undefined);
  }
});

test("catálogo, reserva idempotente y privacidad entre propietarios", async () => {
  const owner = await login();
  const other = await login();
  const list = await catalog.GET(request(owner, "GET"));
  assert.equal(list.status, 200);
  assert.equal((await list.json()).tests.length, 39);
  const requestId = randomUUID().replaceAll("-", "");
  const first = await POST(request(owner, "POST", { requestId }));
  assert.equal(first.status, 201);
  const created = await first.json();
  assert.equal(created.ready, false);
  const retry = await POST(request(owner, "POST", { requestId }));
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).id, created.id);
  assert.equal((await GET(request(owner, "GET", null, "?id=" + created.id))).status, 200);
  assert.equal((await GET(request(other, "GET", null, "?id=" + created.id))).status, 404);
  assert.equal((await POST(request(owner, "POST", { requestId, solution: "secreto" }))).status, 400);
  const manifest = { schemaVersion: 1, contest: { name: "Demo", subtitle: "", surprise: true },
    pilot: { question: "Pregunta", answers: { A: "Uno", B: "Dos", C: "Tres", D: "Cuatro" }, correctOption: "A", duration: "0", participationMode: "team" },
    tests: [{ libraryId: 17, content: "Pregunta privada", solution: "Solución privada", duration: "1", points: 1, participationMode: "team", assets: {} }] };
  assert.equal((await PUT(request(other, "PUT", manifest, "?id=" + created.id))).status, 404);
  const stored = await PUT(request(owner, "PUT", manifest, "?id=" + created.id));
  assert.equal(stored.status, 200);
  assert.equal(JSON.stringify(await stored.json()).includes("privada"), false);
  assert.equal((await PUT(request(owner, "PUT", { ...manifest, extra: true }, "?id=" + created.id))).status, 400);
  const status = await GET(request(owner, "GET", null, "?id=" + created.id));
  assert.equal(JSON.stringify(await status.json()).includes("privada"), false);
  assert.equal((await validate.POST(request(other, "POST", null, "?id=" + created.id))).status, 404);
  const validation = await validate.POST(request(owner, "POST", null, "?id=" + created.id));
  assert.equal(validation.status, 200);
  const checked = await validation.json();
  assert.equal(checked.ready, false);
  assert.ok(checked.issues.some((issue) => issue.code === "surprise_mode_not_ready"));
  assert.equal(JSON.stringify(checked).includes("privada"), false);
  const missing = { ...manifest, tests: [{ ...manifest.tests[0], assets: { mediaUrl: "a".repeat(64) } }] };
  assert.equal((await PUT(request(owner, "PUT", missing, "?id=" + created.id))).status, 200);
  const missingResult = await validate.POST(request(owner, "POST", null, "?id=" + created.id));
  assert.ok((await missingResult.json()).issues.some((issue) => issue.code === "asset_missing"));
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
  const upload = (token, type) => new Request("http://localhost/api/import/assets?id=" + created.id, { method: "POST", headers: { authorization: "Bearer " + token, "content-type": type }, body: png });
  assert.equal((await assets.POST(upload(other, "image/png"))).status, 404);
  assert.equal((await assets.POST(upload(owner, "audio/mpeg"))).status, 415);
  const uploaded = await assets.POST(upload(owner, "image/png"));
  assert.equal(uploaded.status, 201);
  const media = await uploaded.json();
  assert.equal(media.validated, false);
  const target = `http://127.0.0.1:9298/v0/b/demo-noshe-generador.appspot.com/o/${encodeURIComponent(`importDraftAssets/${created.id}/${media.id}`)}?alt=media`;
  assert.notEqual((await fetch(target)).status, 200);
});

const finalize = require("../src/app/api/import/finalize/route.ts");
const media = require("../src/app/api/import/media/route.ts");
const { serverServices } = require("../src/lib/contest-generator/firebase-server.ts");
const { canActivateTest } = require("../src/lib/test-readiness.ts");
const { readHostTest } = require("../src/lib/read-host-test.ts");
const { publicTestForPhase, mobilePilotDataForPhase } = require("../src/lib/host-projection.ts");
const { MOBILE_PILOT_TEST_ID } = require("../src/lib/domain.ts");
const { initializeApp, deleteApp } = require("firebase/app");
const { getAuth, connectAuthEmulator, signInAnonymously, createUserWithEmailAndPassword } = require("firebase/auth");
const { doc, collection, getDocs, getDoc, getFirestore, connectFirestoreEmulator, terminate, setDoc,
  updateDoc, query, where, orderBy, serverTimestamp, increment } = require("firebase/firestore");
const { execFileSync } = require("node:child_process");

async function client(t, registered) {
  const app = initializeApp({projectId:"demo-noshe-generador",apiKey:"fake-key"},randomUUID());
  const auth = getAuth(app);
  connectAuthEmulator(auth,"http://127.0.0.1:9198",{disableWarnings:true});
  const db = getFirestore(app);
  connectFirestoreEmulator(db,"127.0.0.1",8188);
  t.after(async () => { await terminate(db); await deleteApp(app); });
  const {user} = registered ? await createUserWithEmailAndPassword(auth,randomUUID()+"@example.test",randomUUID()) : await signInAnonymously(auth);
  return {db,uid:user.uid,token:await user.getIdToken()};
}
function generated(source, ...args) {
  return execFileSync("ffmpeg",["-v","error","-f","lavfi","-i",source,...args,"pipe:1"],{windowsHide:true,maxBuffer:5000000});
}
test("importación convencional completa, publicación única, permisos y sesión con piloto y seis pruebas", async t => {
  const host = await client(t,true), player = await client(t,false), outsider = await login();
  const requestId = randomUUID();
  const {id} = await (await POST(request(host.token,"POST",{requestId}))).json();
  const suffix = "?id="+id;
  const evidence = {};
  async function upload(type, bytes) {
    const response = await assets.POST(new Request("http://localhost/api/import/assets"+suffix,{
      method:"POST",headers:{authorization:"Bearer "+host.token,"content-type":type},body:bytes,
    }));
    assert.equal(response.status,201);
    const key = (await response.json()).id;
    evidence[key] = {source:"Señal sintética local",permission:"Creación propia de pruebas",transformation:"FFmpeg",playbackChecked:true};
    return key;
  }
  const picture = color => generated("color="+color+":s=160x90","-frames:v","1","-c:v","png","-f","image2pipe");
  const mystery = await upload("image/png",picture("green"));
  const original = await upload("image/png",picture("yellow"));
  const audio = await upload("audio/wav",generated("sine=frequency=440:duration=40:sample_rate=16000","-f","wav"));
  const video = await upload("video/mp4",generated("testsrc2=s=160x90:d=2","-c:v","libx264","-movflags","frag_keyframe+empty_moov","-f","mp4"));
  const make = (libraryId, content, solution, points=1, assets={}) => ({libraryId,content,solution,points,assets,participationMode:"team",duration:"0"});
  const manifest = {schemaVersion:1,contest:{name:"Ensayo local",subtitle:"Edición simulada",surprise:false,
    participants:{mode:"team",teamSize:4,allowTeamCreation:true,requireName:true,showLeaderboard:true,allowLateJoin:false}},
    pilot:{question:"Piloto",answers:{A:"Uno",B:"Dos",C:"Tres",D:"Cuatro"},correctOption:"C",duration:"1",participationMode:"team"},
    tests:[
      make(17,"Texto de prueba","Respuesta de prueba"),
      make(1,"","Marca inventada",1,{logoMysteryImageUrl:mystery,logoSolutionImageUrl:original}),
      make(6,"","Tono de prueba",2,{mediaUrl:audio}),
      make(37,"","Anuncio de prueba",1,{mediaUrl:video}),
      make(20,JSON.stringify({clues:[1,2,3,4].map(i=>({kind:"text",text:"Indicio "+i}))}),"Final",4),
      make(19,JSON.stringify({letters:{A:"L1",B:"L2",C:"L3",D:"L4",E:"L5"},numbers:{1:"R1",2:"R2",3:"R3",4:"R4",5:"R5"}}),JSON.stringify({A:"3",B:"2",C:"1",D:"5",E:"4"})),
    ]};
  const save = data => PUT(request(host.token,"PUT",data,suffix));
  const check = async () => {
    const response = await validate.POST(request(host.token,"POST",null,suffix));
    const data = await response.json();
    assert.equal(response.status,200,JSON.stringify(data));
    return data;
  };
  const submit = (revision,token=host.token) => finalize.POST(request(token,"POST",{revision,editorialChecked:true,evidence},suffix));
  const {db} = serverServices();
  const contests = db.collection("contests").where("ownerId","==",host.uid);
  assert.equal((await save({...manifest,tests:[...manifest.tests.slice(0,-1),make(19,"{}","{}")]})).status,200);
  const invalid = await check();
  assert.ok(invalid.issues.length);
  assert.equal((await submit(invalid.revision)).status,422);
  assert.equal((await contests.get()).size,0);
  assert.equal((await save(manifest)).status,200);
  assert.equal((await submit(invalid.revision)).status,409);
  assert.equal((await submit(invalid.revision,outsider)).status,404);
  assert.equal((await submit(invalid.revision,player.token)).status,403);
  const checked = await check();
  assert.deepEqual(checked.issues,[]);
  assert.equal((await finalize.POST(request(host.token,"POST",{revision:checked.revision},suffix))).status,422);
  const results = await Promise.all([submit(checked.revision),submit(checked.revision)]);
  const imported = await results[0].json();
  assert.equal(results[0].status,200,JSON.stringify(imported));
  assert.deepEqual(await results[1].json(),imported);
  assert.equal(imported.status,"imported");
  assert.equal(imported.ready,false);
  assert.equal((await contests.get()).size,1);
  assert.equal((await save(manifest)).status,409);
  assert.deepEqual(await (await POST(request(host.token,"POST",{requestId}))).json(),imported);
  assert.deepEqual(await (await GET(request(host.token,"GET",null,suffix))).json(),imported);
  const studio = await getDocs(query(collection(host.db,"contests"),where("ownerId","==",host.uid)));
  assert.equal(studio.docs[0].id,imported.contestId);
  const contest = studio.docs[0].data();
  assert.deepEqual(contest.settings.pilot,manifest.pilot);
  assert.equal(contest.testCount,6);
  assert.deepEqual(contest.settings.participants,{...manifest.contest.participants,mode:"Por equipos",teamSize:"4 personas"});
  const saved = await getDocs(query(collection(studio.docs[0].ref,"tests"),orderBy("order")));
  const tests = saved.docs.map((d,i)=>readHostTest(d.id,d.data(),i));
  assert.equal(tests.length,6);
  assert.ok(tests.every(canActivateTest));
  await assert.rejects(getDoc(doc(player.db,"contests",imported.contestId,"tests",tests[0].id)),/permission-denied/i);
  await assert.rejects(getDoc(doc(host.db,"importDrafts",id)),/permission-denied/i);
  const sid = randomUUID();
  const session = doc(host.db,"sessions",sid);
  await setDoc(session,{status:"waiting",hostId:host.uid,contestId:imported.contestId,settings:{participationMode:"team"}});
  await assert.rejects(updateDoc(session,{hostId:player.uid}),/permission-denied/i);
  const team = doc(player.db,"sessions",sid,"teams","one");
  await setDoc(team,{name:"Equipo de prueba",captainUid:"",captainName:"",createdBy:player.uid,score:0});
  await setDoc(doc(player.db,"sessions",sid,"participants",player.uid),{authUid:player.uid,teamId:"one",displayName:"Invitado"});
  await updateDoc(team,{captainUid:player.uid,captainName:"Invitado"});
  const fetchMedia = (path,token=player.token,live=true) => media.GET(new Request("http://localhost"+path+(live?"&session="+sid:""),{headers:{authorization:"Bearer "+token}}));
  const reveal = tests[1].logoSolutionImageUrl;
  assert.equal((await fetchMedia(reveal)).status,404);
  assert.equal((await fetchMedia(reveal,player.token,false)).status,404);
  assert.equal((await fetchMedia(reveal,host.token,false)).status,200);
  let score = 0;
  for (const test of [null,...tests]) {
    const testId = test?.id ?? MOBILE_PILOT_TEST_ID;
    const project = phase => test ? publicTestForPhase(test,phase) : mobilePilotDataForPhase(phase,[],contest.settings.pilot);
    if (test) {
      const intro = project("introduction");
      assert.equal(intro.content,"");
      assert.ok(!JSON.stringify(intro).includes("/api/import/media"));
    }
    const play = project("test");
    await updateDoc(session,{status:"live",activeTestId:testId,activePhase:"test",activeTestData:play});
    const live = (await getDoc(doc(player.db,"sessions",sid))).data().activeTestData;
    assert.equal(live.solution,undefined);
    assert.ok(!JSON.stringify(live).includes(reveal));
    assert.equal((await fetchMedia(reveal)).status,404);
    const asset = live.logoMysteryImageUrl || live.mediaUrl;
    if (asset) {
      const response = await fetchMedia(asset);
      assert.equal(response.status,200);
      assert.ok((await response.arrayBuffer()).byteLength > 50);
      assert.equal((await fetchMedia(asset,outsider)).status,404);
    }
    const pasito = play.isPasitoAPasito;
    if (pasito) assert.equal(live.content,"Indicio 1");
    const path = testId+(pasito?"_p0":"")+"_one";
    const value = test?.solution ?? "C";
    await setDoc(doc(player.db,"sessions",sid,"answers",path),{authUid:player.uid,testId,teamId:"one",value,participantName:"Invitado",reviewed:false,...(pasito ? {clueIndex:0} : {}),...(play.mechanicId==="hidden_ad" ? {roundKind:"hidden_ad"} : {}),submittedAt:serverTimestamp()});
    const response = await getDoc(doc(host.db,"sessions",sid,"answers",path));
    assert.equal(response.get("value"),value);
    await updateDoc(session,{activePhase:"answers",activeTestData:project("answers")});
    if (test) {
      score += test.points;
      await updateDoc(doc(host.db,"sessions",sid,"teams","one"),{score:increment(test.points)});
    }
    assert.equal((await getDoc(team)).get("score"),score);
    await updateDoc(session,{activePhase:"solution",activeTestData:project("solution")});
    assert.equal((await getDoc(doc(player.db,"sessions",sid))).get("activeTestData.solution"),value);
    if (test===tests[1]) assert.equal((await fetchMedia(reveal)).status,200);
  }
  const stagedAnswer = doc(player.db,"sessions",sid,"answers","observation_one");
  const stagedData = {authUid:player.uid,testId:"observation",teamId:"one",value:"QA",submittedAt:serverTimestamp()};
  await updateDoc(session,{activeTestId:"observation",activePhase:"test",activeTestData:{participationMode:"team",observationQuestions:false}});
  await assert.rejects(setDoc(stagedAnswer,stagedData),/permission-denied/i);
  await updateDoc(session,{"activeTestData.observationQuestions":true});
  await setDoc(stagedAnswer,stagedData);
  await updateDoc(session,{status:"finished"});
  assert.equal((await fetchMedia(reveal)).status,404);
});

test("sorpresa permanece privada y no se puede degradar a importación convencional",async()=>{
  const owner=await login();
  const {id}=await (await POST(request(owner,"POST",{requestId:randomUUID()}))).json();
  const suffix="?id="+id;
  const manifest={schemaVersion:1,contest:{name:"Privado",subtitle:"",surprise:true},
    pilot:{question:"Piloto",answers:{A:"A",B:"B",C:"C",D:"D"},correctOption:"C",duration:"1",participationMode:"team"},
    tests:[{libraryId:27,content:"Tres por dos",solution:"6",duration:"4",points:3,assets:{},participationMode:"team"}]};
  assert.equal((await PUT(request(owner,"PUT",manifest,suffix))).status,200);
  const check=await (await validate.POST(request(owner,"POST",null,suffix))).json();
  assert.deepEqual(check.issues,[{code:"surprise_mode_not_ready"}]);
  assert.equal((await finalize.POST(request(owner,"POST",{revision:check.revision,evidence:{},editorialChecked:true},suffix))).status,422);
  assert.equal((await GET(request(owner,"GET",null,suffix)).then(r=>r.json())).status,"draft");
  manifest.contest.surprise=false;
  assert.equal((await PUT(request(owner,"PUT",manifest,suffix))).status,409);
  const {db,auth}=serverServices();
  const {uid}=await auth.verifyIdToken(owner);
  assert.equal((await db.collection("contests").where("ownerId","==",uid).get()).size,0);
  assert.equal((await db.collection("generatedContests").where("ownerId","==",uid).get()).size,0);
});

test("motor autónomo aislado, piloto sin puntos, recuperación y revelación privada por revisión",async t=>{
  const {db}=serverServices();
  const {convertImport}=require("../src/lib/import-converter.ts");
  const {preparePrivateRounds}=require("../src/lib/contest-generator/import-rounds.ts");
  const {makeGame,displayRef,gameAction}=require("../src/lib/contest-generator/game.ts");
  const {defaults}=require("../src/lib/contest-generator/model.ts");
  const {jobRef}=require("../src/lib/contest-generator/jobs.ts");
  const player=await client(t,false);
  const owner=randomUUID(), jobId=randomUUID();
  const manifest={schemaVersion:1,contest:{name:"Ensayo del motor",subtitle:"",surprise:false},
    pilot:{question:"Piloto local",answers:{A:"A",B:"B",C:"C",D:"D"},correctOption:"C",duration:"1",participationMode:"team"},
    tests:[{libraryId:27,content:"Seis por siete",solution:"42",duration:"4",points:3,assets:{},participationMode:"team"}]};
  const plan=convertImport(manifest,"qa",new Map());
  const prepared=preparePrivateRounds(plan.contest.settings.pilot,plan.tests,plan.bindings);
  assert.ok(prepared.ok);
  // Fixed fixture, not a publication path. No owner index entry.
  await jobRef(db,jobId).set({ownerId:owner,settings:{...defaults,breaks:0},status:"completed",rounds:prepared.rounds});
  const id=await makeGame(db,owner,jobId);
  const display=displayRef(db,id);
  const state=async()=> (await display.get()).data();
  const act=async(uid,action,params={})=>gameAction(db,uid,id,{action,revision:(await state()).revision,...params});
  const tick=async()=>{
    await display.update({deadline:Date.now()-1});
    await act(player.uid,"tick");
  };
  await act(player.uid,"join",{name:"Invitado",teamName:"Prueba"});
  await assert.rejects(act(player.uid,"start"),e=>e.status===403);
  await act(owner,"start");
  await tick();
  assert.equal((await state()).phase,"intro");
  assert.ok(!JSON.stringify(await state()).includes("Piloto local"));
  await tick();
  await act(player.uid,"answer",{value:"C"});
  await tick();
  assert.equal((await state()).standings[0].points,0);
  await tick();
  assert.ok(!JSON.stringify(await state()).includes("Seis por siete"));
  await tick();
  assert.equal((await state()).round.question,"Seis por siete");
  assert.equal((await state()).solution,undefined);
  await act(owner,"pause");
  assert.equal(await makeGame(db,owner,jobId),id);
  await assert.rejects(act(player.uid,"answer",{value:"42"}),e=>e.status===409);
  await act(owner,"continue");
  await act(player.uid,"answer",{value:"42"});
  const revision=(await state()).revision;
  await tick();
  await gameAction(db,player.uid,id,{action:"tick",revision});
  assert.equal((await state()).solution,"42");
  assert.equal((await state()).standings[0].points,3);
  await assert.rejects(getDoc(doc(player.db,"generatedContests",jobId)),/permission-denied/i);
  await assert.rejects(getDoc(doc(player.db,"autonomousGames",id)),/permission-denied/i);
  await tick();
  assert.equal((await state()).phase,"finished");
});

test("un archivo truncado o sustituido en Storage impide la publicación",async()=>{
  const token=await login();
  const {id}=await (await POST(request(token,"POST",{requestId:randomUUID()}))).json();
  const suffix="?id="+id;
  const bytes=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]);
  const upload=await assets.POST(new Request("http://localhost/api/import/assets"+suffix,{method:"POST",
    headers:{authorization:"Bearer "+token,"content-type":"image/png"},body:bytes}));
  const key=(await upload.json()).id;
  const manifest={schemaVersion:1,contest:{name:"Corrupto",subtitle:"",surprise:false},
    pilot:{question:"Piloto",answers:{A:"A",B:"B",C:"C",D:"D"},correctOption:"C",duration:"1",participationMode:"team"},
    tests:[{libraryId:17,content:"Pregunta",solution:"Respuesta",duration:"0",points:1,assets:{mediaUrl:key},participationMode:"team"}]};
  assert.equal((await PUT(request(token,"PUT",manifest,suffix))).status,200);
  const result=await (await validate.POST(request(token,"POST",null,suffix))).json();
  assert.deepEqual(result.issues,[{code:"asset_decode_failed",testIndex:0}]);
  const {storage}=serverServices();
  const file=storage.bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET).file("importDraftAssets/"+id+"/"+key);
  await file.save(Buffer.concat([bytes,Buffer.from([3])]),{resumable:false,metadata:{contentType:"image/png"}});
  const blocked=await finalize.POST(request(token,"POST",{revision:result.revision,editorialChecked:true,
    evidence:{[key]:{source:"QA",permission:"QA",transformation:"QA",playbackChecked:true}}},suffix));
  assert.equal(blocked.status,422);
  assert.deepEqual((await blocked.json()).issues,[{code:"asset_integrity_invalid",testIndex:0}]);
  assert.equal((await (await GET(request(token,"GET",null,suffix))).json()).status,"draft");
});



test("sorpresa local: contenido por fase, doble rol, multimedia, revocación y revisiones",async t=>{
  const previous = process.env.CONTEST_SURPRISE_QA;
  process.env.CONTEST_SURPRISE_QA = "true";
  t.after(() => {
    if (previous === undefined) delete process.env.CONTEST_SURPRISE_QA;
    else process.env.CONTEST_SURPRISE_QA = previous;
  });
  const control = require("../src/app/api/surprise/route.ts");
  const {getDocFromServer,deleteDoc} = require("firebase/firestore");
  const host=await client(t,true),player=await client(t,false),tv=await client(t,false),other=await client(t,true);
  const api=(body,user=host)=>control.POST(request(user.token,"POST",body));
  const ok=async response=>{
    const data=await response.json();
    assert.equal(response.status,200,JSON.stringify(data));
    return data;
  };
  const denied=promise=>assert.rejects(promise,/permission-denied/i);
  const {id}=await (await POST(request(host.token,"POST",{requestId:randomUUID()}))).json();
  const suffix="?id="+id;
  const evidence={};
  async function upload(color) {
    const file=generated("color="+color+":s=160x90","-frames:v","1","-c:v","png","-f","image2pipe");
    // PNG tEXt chunk immediately before IEND, with a valid length and CRC.
    const tag=Buffer.from("tEXtTitle\0METADATO-RESERVADO");
    const length=Buffer.alloc(4),crc=Buffer.alloc(4);
    length.writeUInt32BE(tag.length-4);
    crc.writeUInt32BE(require("node:zlib").crc32(tag));
    const result=await assets.POST(new Request("http://localhost/api/import/assets"+suffix,{
      method:"POST",headers:{authorization:"Bearer "+host.token,"content-type":"image/png"},
      body:Buffer.concat([file.subarray(0,-12),length,tag,crc,file.subarray(-12)]),
    }));
    assert.equal(result.status,201);
    const key=(await result.json()).id;
    evidence[key]={source:"FFmpeg",permission:"QA",transformation:"Imagen sintética",playbackChecked:true};
    return key;
  }
  const logoMysteryImageUrl=await upload("green"),logoSolutionImageUrl=await upload("yellow"),clue=await upload("blue");
  const question={libraryId:17,content:"TEXTO-RESERVADO",solution:"CLAVE-RESERVADA",duration:"1",points:1,participationMode:"individual",assets:{}};
  const logo={...question,libraryId:1,content:"",solution:"MARCA-PRIVADA",duration:"0",participationMode:"team",assets:{logoMysteryImageUrl,logoSolutionImageUrl}};
  const pasito={...logo,libraryId:20,points:4,content:JSON.stringify({clues:[{kind:"text",text:"Indicio"},{kind:"image",imageAlt:"ALT-SECRETO"},{kind:"text",text:"PISTA-FUTURA"},{kind:"text",text:"Otra"}]}),solution:"FINAL-OCULTO",assets:{"clues.1":clue}};
  const manifest={schemaVersion:1,contest:{surprise:true,name:"NOMBRE-PRIVADO",subtitle:"SUBTITULO-PRIVADO"},
    pilot:{question:"PILOTO-PRIVADA",answers:{A:"I",B:"II",C:"III",D:"IV"},correctOption:"C",duration:"1",participationMode:"team"},
    tests:[logo,question,pasito]};
  const save=data=>PUT(request(host.token,"PUT",data,suffix));
  const check=async()=>ok(await validate.POST(request(host.token,"POST",null,suffix)));
  const submit=revision=>finalize.POST(request(host.token,"POST",{revision,editorialChecked:true,evidence},suffix));
  await ok(await save({...manifest,tests:[{...question,libraryId:34}]}));
  const blocked=await check();
  assert.ok(blocked.issues.some(i=>i.code==="surprise_unsupported"));
  assert.equal((await submit(blocked.revision)).status,422);
  await ok(await save(manifest));
  const valid=await check();
  assert.deepEqual(valid.issues,[]);
  const receipt=await ok(await submit(valid.revision));
  assert.deepEqual(await ok(await submit(valid.revision)),receipt);
  const {contestId}=receipt;
  const index=doc(host.db,"contests",contestId);
  const vault=doc(host.db,"surpriseContests",contestId);
  const privateData=(await serverServices().db.doc(vault.path).get()).data();
  const [logoId,questionId,pasitoId]=privateData.testIds;
  const [mystery,reveal,future]=privateData.mediaRefs;
  const card=(await getDocFromServer(index)).data();
  assert.equal(card.surprise,true);
  assert.doesNotMatch(JSON.stringify(card),/PRIVAD|RESERVAD|settings|tests|assets|media/i);
  await denied(getDocFromServer(vault));
  await denied(getDocFromServer(doc(vault,"tests",questionId)));
  await denied(getDocFromServer(doc(host.db,"importDrafts",id)));
  await denied(getDocFromServer(doc(host.db,"importMedia",reveal)));
  await denied(getDocs(collection(index,"tests")));
  await denied(setDoc(doc(index,"tests",logoId),{content:"fake"}));
  await denied(updateDoc(index,{surprise:false}));
  await denied(deleteDoc(index));
  assert.equal((await api({action:"open",contestId},other)).status,404);
  const room=await ok(await api({action:"open",contestId}));
  assert.deepEqual(await ok(await api({action:"open",contestId})),room);
  const sessionId=room.id;
  const path=(user,...parts)=>doc(user.db,"sessions",sessionId,...parts);
  const stage=(user=host)=>getDocFromServer(path(user,"stage","current")).then(s=>s.data());
  const getMedia=(ref,user=host,sid=sessionId)=>media.GET(new Request("http://localhost/api/import/media?ref="+ref+(sid?"&session="+sid:""),{headers:{authorization:"Bearer "+user.token}}));
  const command=(action,fields={},user=host)=>api({sessionId,action,...fields},user);
  const act=async(action,fields={})=>ok(await command(action,{revision:(await stage()).revision,...fields}));
  await denied(stage(tv));
  await denied(stage(other));
  await denied(getDocFromServer(path(other)));
  await denied(getDocs(collection(path(other),"teams")));
  await denied(setDoc(path(other,"teams","forged"),{name:"QA",createdBy:other.uid,captainUid:"",captainName:"",score:0}));
  await denied(setDoc(path(other,"admissions",other.uid),{expires:new Date(Date.now()+3600000)}));
  assert.equal((await api({action:"resolve",code:room.accessCode,role:"tv"},tv)).status,404);
  await denied(updateDoc(path(host),{status:"live",activePhase:"solution"}));
  await denied(updateDoc(path(host,"stage","current"),{activePhase:"solution"}));
  await denied(getDocFromServer(path(host,"private","pairing")));
  assert.equal((await command("invite",{},other)).status,404);
  const expired=await ok(await command("invite"));
  await serverServices().db.doc("sessions/"+sessionId+"/private/pairing").update({expires:Date.now()-1});
  assert.equal((await command("redeem",{ticket:expired.ticket},tv)).status,404);
  const expiredLink=await api({action:"resolve",code:room.accessCode,role:"tv",ticket:expired.ticket},tv);
  assert.equal(expiredLink.status,404);
  assert.match((await expiredLink.json()).error,/enlace de TV ha caducado/);
  await denied(stage(tv));
  const {ticket}=await ok(await command("invite"));
  assert.equal((await command("redeem",{ticket},host)).status,403);
  await ok(await command("redeem",{ticket},tv));
  assert.equal((await command("redeem",{ticket},player)).status,404);
  for (const [user,id] of [[host,"owner"],[player,"guest"]]) {
    const enrollment=await ok(await api({action:"resolve",code:room.accessCode,role:"player"},user));
    assert.equal(enrollment.id,sessionId);
    if(user===player) await denied(stage(user));
    const team=path(user,"teams",id);
    await setDoc(team,{name:id,createdBy:user.uid,captainUid:"",captainName:"",score:0});
    await setDoc(path(user,"participants",user.uid),{displayName:id,authUid:user.uid,teamId:id});
    await updateDoc(team,{captainUid:user.uid,captainName:id});
  }
  await denied(updateDoc(path(host,"teams","guest"),{score:20}));
  await denied(updateDoc(path(host,"teams","guest"),{captainUid:host.uid}));
  const attempt=async(action,fields={})=>command(action,{revision:(await stage()).revision,...fields});
  assert.equal((await attempt("pilot")).status,409);
  await act("opening",{screen:"welcome"});
  await act("opening",{screen:"rules"});
  for(const user of [host,player,tv]) {
    assert.doesNotMatch(JSON.stringify(await stage(user)),/PRIVAD|RESERVAD|media\?|pilotOptions/);
    assert.equal((await getMedia(mystery,user)).status,404);
  }
  await act("pilot");
  assert.equal((await stage()).activeTestData.pilotCorrectOption,undefined);
  assert.equal((await attempt("solution")).status,409);
  const answer=(user,testId,teamId,value,individual=false)=>setDoc(path(user,"answers",testId+"_"+(individual?user.uid:teamId)),
    {authUid:user.uid,testId,teamId,value,reviewed:false,submittedAt:serverTimestamp()});
  await act("timer");
  await denied(answer(player,MOBILE_PILOT_TEST_ID,"guest","A"));
  await act("timer");
  await answer(player,MOBILE_PILOT_TEST_ID,"guest","A");
  await answer(host,MOBILE_PILOT_TEST_ID,"owner","B");
  const submitted=path(host,"answers",MOBILE_PILOT_TEST_ID+"_guest");
  await denied(getDocFromServer(submitted));
  await denied(getDocs(collection(path(host),"answers")));
  await denied(getDocFromServer(path(tv,"answers",MOBILE_PILOT_TEST_ID+"_guest")));
  await act("answers");
  assert.equal((await getDocFromServer(submitted)).get("value"),"A");
  assert.equal((await stage()).activeTestData.solution,undefined);
  await act("solution");
  assert.equal((await stage(tv)).activeTestData.solution,"C");
  assert.equal((await attempt("score",{points:5,teamId:"owner"})).status,409);
  assert.equal((await attempt("activate",{testId:questionId})).status,409);
  await act("activate",{testId:logoId});
  assert.equal((await getMedia(mystery)).status,404);
  await act("test");
  assert.equal((await getMedia(mystery,host,"")).status,404);
  assert.equal((await getMedia(mystery,other)).status,404);
  assert.equal((await getMedia(mystery,host,"fake")).status,404);
  // Another real room, same owner. The active binding is still scoped to the first room.
  const reservation=await POST(request(host.token,"POST",{requestId:randomUUID()}));
  assert.equal(reservation.status,201);
  const second=await reservation.json();
  const secondUrl="?id="+second.id;
  await ok(await PUT(request(host.token,"PUT",{...manifest,tests:[question]},secondUrl)));
  const checked=await ok(await validate.POST(request(host.token,"POST",null,secondUrl)));
  const separate=await ok(await finalize.POST(request(host.token,"POST",{
    revision:checked.revision,editorialChecked:true,evidence:{},
  },secondUrl)));
  const otherRoom=await ok(await api({action:"open",contestId:separate.contestId}));
  assert.equal((await getMedia(mystery,host,otherRoom.id)).status,404);
  assert.equal((await api({action:"delete",contestId})).status,409);
  const derivative=await serverServices().db.doc("importMedia/"+mystery).get();
  for(const name of [derivative.get("location"),"importDraftAssets/"+id+"/"+logoMysteryImageUrl]) {
    const direct=await fetch("http://127.0.0.1:9298/v0/b/demo-noshe-generador.appspot.com/o/"+encodeURIComponent(name)+"?alt=media",
      {headers:{Authorization:"Firebase "+host.token}});
    assert.ok([401,403].includes(direct.status));
  }
  for(const user of [host,player,tv]) {
    const image=await getMedia(mystery,user);
    assert.equal(image.status,200);
    assert.ok(!Buffer.from(await image.arrayBuffer()).includes("METADATO-RESERVADO"));
    assert.equal((await getMedia(reveal,user)).status,404);
    assert.equal((await getMedia(future,user)).status,404);
    assert.ok(!JSON.stringify(await stage(user)).includes(reveal));
  }
  await ok(await command("revoke"));
  await denied(getDocs(collection(path(tv),"teams")));
  assert.equal((await api({action:"resolve",code:room.accessCode,role:"player"},tv)).status,404);
  await denied(stage(tv));
  assert.equal((await getMedia(mystery,tv)).status,404);
  await act("answers");
  await denied(answer(player,logoId,"guest","Tarde"));
  assert.equal((await getMedia(reveal)).status,404);
  await act("solution");
  assert.equal((await getMedia(reveal)).status,200);
  const revision=(await stage()).revision;
  const score=()=>command("score",{revision,teamId:"owner",points:2});
  assert.deepEqual((await Promise.all([score(),score()])).map(r=>r.status).sort(),[200,409]);
  assert.equal((await getDocFromServer(path(host,"teams","owner"))).get("score"),2);
  await act("activate",{testId:questionId});
  assert.equal((await getMedia(reveal)).status,404);
  assert.doesNotMatch(JSON.stringify(await stage()),/RESERVADO|CLAVE/);
  await act("test");
  assert.equal((await stage()).activeTestData.content,question.content);
  assert.equal((await stage()).activeTestData.solution,undefined);
  await denied(getDocFromServer(path(other)));
  assert.equal((await api({action:"resolve",code:room.accessCode,role:"player"},other)).status,404);
  await answer(player,questionId,"guest","Individual",true);
  await denied(getDocFromServer(path(host,"answers",questionId+"_"+player.uid)));
  await act("answers");
  await act("solution");
  assert.equal((await attempt("review",{answerId:questionId+"_"+player.uid,points:2})).status,409);
  await act("review",{answerId:questionId+"_"+player.uid,points:1});
  assert.equal((await attempt("review",{answerId:questionId+"_"+player.uid,points:1})).status,409);
  await act("activate",{testId:pasitoId});
  await act("activate",{testId:pasitoId});
  await act("test");
  assert.doesNotMatch(JSON.stringify(await stage()),/PISTA-FUTURA|FINAL-OCULTO/);
  assert.equal((await getMedia(future)).status,404);
  await act("answers");
  assert.equal((await attempt("solution")).status,409);
  await act("nextClue");
  assert.equal((await getMedia(future)).status,200);
  assert.doesNotMatch(JSON.stringify(await stage()),/PISTA-FUTURA|ALT-SECRETO|FINAL-OCULTO/);
  await act("finish");
  assert.equal((await getMedia(future)).status,404);
  assert.equal((await attempt("test")).status,404);
  await ok(await api({action:"delete",contestId}));
  assert.equal((await serverServices().db.doc(vault.path).get()).exists,false);
  assert.equal((await serverServices().db.collection("importMedia").doc(future).get()).exists,false);
});

test("contrato de turno simulado: solo el intérprete actual lee la consigna, incluso con Host participante",async t=>{
  const {getDocFromServer}=require("firebase/firestore");
  const host=await client(t,true), actor=await client(t,false), outsider=await client(t,false);
  const room=serverServices().db.collection("sessions").doc();
  const turn={id:"t1",teamId:"azul",performerUid:actor.uid,endsAt:null};
  // This is a rule fixture only. No turn-based import is enabled.
  await room.create({surprise:true,hostId:host.uid,status:"protected"});
  const stage=room.collection("stage").doc("current");
  await stage.set({surprise:true,status:"live",activePhase:"test",activeTestData:{mechanicId:"drawing",performance:{turn}}});
  for (const user of [host,actor]) await room.collection("participants").doc(user.uid).set({authUid:user.uid,teamId:"azul"});
  const prompt=room.collection("performancePrompts").doc(turn.id);
  const stroke=room.collection("performanceDrawings").doc(turn.id).collection("strokes").doc();
  await prompt.set({text:"Consigna ficticia"});
  await stroke.set({path:"M1 1L2 2"});
  const read=(user,ref)=>getDocFromServer(doc(user.db,ref.path));
  assert.equal((await read(actor,prompt)).get("text"),"Consigna ficticia");
  assert.ok((await read(host,stroke)).exists());
  for(const user of [host,outsider]) await assert.rejects(read(user,prompt),/permission-denied/i);
  await assert.rejects(read(outsider,stroke),/permission-denied/i);
  await stage.update({"activeTestData.performance.turn.id":"t2"});
  await assert.rejects(read(actor,prompt),/permission-denied/i);
  await stage.update({"activeTestData.performance.turn.id":"t1","activeTestData.performance.turn.endsAt":new Date(0)});
  await assert.rejects(read(actor,prompt),/permission-denied/i);
});

test("el código secreto conserva los aciertos por posición y limita los intentos a su participante", async t => {
  const { POST: guess } = require("../src/app/api/secret-code/route.ts");
  const { serverServices } = require("../src/lib/contest-generator/firebase-server.ts");
  const { getDocFromServer } = require("firebase/firestore");
  const [host, captain, teammate, rival] = await Promise.all([client(t, true), client(t, false), client(t, false), client(t, false)]);
  const { db } = serverServices();
  const previous = process.env.CONTEST_SURPRISE_QA;
  process.env.CONTEST_SURPRISE_QA = "true";
  t.after(() => {
    if (previous === undefined) delete process.env.CONTEST_SURPRISE_QA;
    else process.env.CONTEST_SURPRISE_QA = previous;
  });
  for (const surprise of [false, true]) {
    const contest = db.collection(surprise ? "surpriseContests" : "contests").doc();
    const room = db.collection("sessions").doc();
    const testId = "ronda";
    await contest.set({ ownerId: host.uid });
    await contest.collection("tests").doc(testId).set({ solution: "0123" });
    const header = { contestId: contest.id, hostId: host.uid, surprise };
    const state = { ...header, status: "live", activePhase: "test", activeTestId: testId,
      activeTestData: { mechanicId: "secret_code", participationMode: "team" } };
    await room.set(surprise ? { ...header, status: "protected" } : state);
    const stage = surprise ? room.collection("stage").doc("current") : room;
    if (surprise) await stage.set(state);
    for (const [member, teamId] of [[captain, "A"], [teammate, "A"], [rival, "B"]]) {
      await room.collection("participants").doc(member.uid).set({ authUid: member.uid, teamId, displayName: "Prueba" });
    }
    await room.collection("teams").doc("A").set({ captainUid: captain.uid });
    await room.collection("teams").doc("B").set({ captainUid: rival.uid });
    const send = (user, value, attempt = "0") => guess(request(user.token, "POST", { sessionId: room.id, testId, attempt, value }));
    await room.collection("answers").doc("ronda_A_code_0").set({ authUid: captain.uid, teamId: "A", testId,
      roundKind: "secret_code", attempt: "0", value: "9999" });
    assert.equal((await send(teammate, "0123", "1")).status, 404);
    assert.equal((await send(captain, "123", "1")).status, 400);
    assert.equal((await send(captain, "0199", "2")).status, 409);
    await contest.update({ ownerId: rival.uid });
    assert.equal((await send(captain, "0199", "1")).status, 404);
    await contest.update({ ownerId: host.uid });
    const response = await send(captain, "0199", "1");
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { submitted: true });
    assert.equal((await send(captain, "0199", "1")).status, 200);
    assert.equal((await send(captain, "0123", "1")).status, 409);
    const ref = user => doc(user.db, "sessions", room.id, "answers", "ronda_A_code_1");
    const saved = await getDocFromServer(ref(captain));
    assert.deepEqual(saved.get("correctDigits"), [true, true, false, false]);
    assert.equal(saved.get("solution"), undefined);
    await assert.rejects(getDocFromServer(ref(rival)), /permission-denied/i);
    assert.equal((await room.collection("receipts").doc("ronda_A_code_1").get()).exists, surprise);
    for (const slot of ["2", "3", "4"]) assert.equal((await send(captain, "9999", slot)).status, 200);
    assert.equal((await send(captain, "0123", "5")).status, 400);
    await stage.update({ activePhase: "answers" });
    assert.equal((await send(rival, "0123")).status, 409);
    await stage.update({ activePhase: "test", "activeTestData.participationMode": "individual" });
    await room.collection("participants").doc(teammate.uid).update({ teamId: null });
    assert.equal((await send(teammate, "0123")).status, 200);
    const solo = await getDocFromServer(doc(teammate.db, "sessions", room.id, "answers", `ronda_${teammate.uid}_code_0`));
    assert.deepEqual(solo.get("correctDigits"), [true, true, true, true]);
  }
});

test("El último en pie valida en Host y publica una sola imagen por turno", async t => {
  const { POST: api } = require("../src/app/api/last-standing/route.ts");
  const { Timestamp } = require("firebase-admin/firestore");
  const [host, alpha, beta] = await Promise.all([client(t,true),client(t,false),client(t,false)]);
  const db = serverServices().db;
  const room = db.collection("sessions").doc();
  const contest = db.collection("contests").doc();
  const images = ["Manzana","Radio","Faro"].map((answer,index) => ({ answer, imageUrl: "/imagen-"+index+".webp" }));
  await contest.set({ ownerId: host.uid });
  await contest.collection("tests").doc("reto").set({ mechanicId:"last_standing", content: JSON.stringify(images), duration:"1.5" });
  await room.set({ hostId:host.uid, contestId:contest.id, status:"live", activePhase:"test", activeTestId:"reto",
    activeTestData:{ mechanicId:"last_standing" } });
  for (const [member, name] of [[alpha,"A"],[beta,"B"]]) {
    await room.collection("teams").doc(name).set({ name });
    await room.collection("participants").doc(member.uid).set({ authUid:member.uid, connected:true, teamId:name, displayName:name+"1", joinedAt:Timestamp.now() });
  }
  async function act(user, action, fields = {}) {
    const progress = (await room.get()).get("activeTestData.lastStanding");
    return api(request(user.token,"POST",{ sessionId:room.id, testId:"reto", action, id:progress?.id, turn:progress?.turn, ...fields }));
  }
  assert.equal((await act(alpha,"start")).status,403);
  assert.equal((await act(host,"start")).status,200);
  let live = (await room.get()).get("activeTestData");
  assert.equal(live.mediaUrl,images[0].imageUrl);
  assert.equal(live.lastStanding.actorId,alpha.uid);
  assert.doesNotMatch(JSON.stringify(live),/Manzana|Radio|imagen-1/);
  assert.equal((await act(beta,"answer")).status,403);
  assert.equal((await (await act(host,"answer")).json()).answer,"Manzana");
  const attempts = await Promise.all([act(host,"correct",{turn:0}),act(host,"correct",{turn:0})]);
  assert.deepEqual(attempts.map(result=>result.status).sort(),[200,409]);
  live=(await room.get()).get("activeTestData");
  assert.equal(live.mediaUrl,images[1].imageUrl);
  assert.equal(live.lastStanding.actorId,beta.uid);
  assert.equal(live.lastStanding.teams[1].ms,90_000);
  assert.equal((await act(host,"incorrect")).status,200);
  const done=await room.get();
  assert.equal(done.get("activePhase"),"solution");
  assert.equal(done.get("activeTestData.lastStanding.teamId"),"A");
  assert.equal(done.get("activeTestData.lastStanding.teams")[1].players,0);

  const bank = contest.collection("tests").doc("reto");
  await room.update({ activePhase:"test", activeTestData:{ mechanicId:"last_standing" } });
  await bank.update({ content: JSON.stringify(images.slice(0,2)) });
  assert.equal((await act(host,"start")).status,200);
  assert.equal((await act(host,"correct")).status,200);
  assert.equal((await act(host,"correct")).status,200);
  const paused=(await room.get()).get("activeTestData.lastStanding");
  assert.equal(paused.status,"exhausted");
  assert.equal(paused.endsAt,0);
  assert.equal((await act(host,"resume")).status,409);
  await bank.update({ content: JSON.stringify(images) });
  assert.equal((await act(host,"resume")).status,200);
  const continued=(await room.get()).get("activeTestData");
  assert.equal(continued.mediaUrl,images[2].imageUrl);
  assert.deepEqual(continued.lastStanding.teams,paused.teams);
  assert.equal(continued.lastStanding.actorId,alpha.uid);
});

test("teléfono roto protege cada consigna, conserva el orden y revela la cadena completa", async t => {
  const { POST: api } = require("../src/app/api/telephone/route.ts");
  const [host, first, second, third, fourth, fifth, sixth] = await Promise.all([client(t,true), ...Array.from({ length: 6 }, () => client(t,false))]);
  const players = [first, second, third, fourth, fifth, sixth];
  const db = serverServices().db;
  const room = db.collection("sessions").doc();
  const contest = db.collection("contests").doc();
  await contest.set({ ownerId: host.uid });
  await contest.collection("tests").doc("telefono").set({ content: "Pulpo con paraguas" });
  await room.collection("teams").doc("uno").set({name:"Equipo Uno"});
  await room.collection("teams").doc("dos").set({name:"Equipo Dos"});
  await room.set({ hostId: host.uid, contestId: contest.id, status: "live", activePhase: "test",
    activeTestId: "telefono", activeTestData: { mechanicId: "drawing_telephone" } });
  for (const [index, player] of players.entries()) {
    await room.collection("participants").doc(player.uid).set({ authUid: player.uid, connected: true, displayName: "Jugador " + index, teamId:index < 3 ? "uno" : "dos" });
  }
  async function act(user, action, fields = {}) {
    const progress = (await room.get()).get("activeTestData.telephone");
    return api(request(user.token,"POST",{ sessionId: room.id, testId: "telefono", action, id: progress?.id, cursor: progress?.cursor, ...fields }));
  }
  const ids = players.map(player => player.uid);
  assert.equal((await act(first,"start",{ players: ids })).status,404);
  assert.equal((await act(host,"start",{ players: [...ids, ids[0]] })).status,400);
  assert.equal((await act(host,"start",{ players: ids })).status,200);
  assert.equal((await act(host,"reveal")).status,409);
  assert.equal((await act(second,"read")).status,404);
  assert.equal((await act(first,"history")).status,404);
  assert.doesNotMatch(JSON.stringify((await room.get()).data()),/Pulpo/);
  const { getDocFromServer } = require("firebase/firestore");
  await assert.rejects(getDocFromServer(doc(first.db, "sessions", room.id, "private", "telephoneChain")), /permission-denied/i);
  assert.deepEqual((await (await act(first,"read")).json()).entry, {kind:"word",text:"Pulpo con paraguas"});
  assert.equal((await act(first,"submit",{ value: ["M1 1L4 5<script>"] })).status,400);
  const drawing = ["M1 1L4 5"];
  const attempts = await Promise.all([act(first,"submit",{ value: drawing, cursor: 0 }),act(first,"submit",{ value: drawing, cursor: 0 })]);
  assert.deepEqual(attempts.map(response => response.status).sort(),[200,409]);
  assert.deepEqual((await (await act(second,"read")).json()).entry,{kind:"drawing",paths:drawing});
  assert.equal((await act(second,"submit",{ value: "Medusa" })).status,200);
  assert.equal((await act(third,"submit",{ value: drawing })).status,200);
  assert.equal((await act(second,"submit",{ value: "Otra definición" })).status,200);
  assert.deepEqual((await (await act(fourth,"read")).json()).entry,{kind:"word",text:"Pulpo con paraguas"});
  assert.equal((await act(fourth,"submit",{ value: drawing })).status,200);
  assert.equal((await act(fifth,"submit",{ value: "Paraguas con patas" })).status,200);
  assert.equal((await act(sixth,"submit",{ value: drawing })).status,200);
  assert.equal((await act(fifth,"submit",{ value: "Última definición" })).status,200);
  assert.equal((await act(host,"reveal")).status,200);
  const chain = room.collection("private").doc("telephoneChain");
  const { TELEPHONE_REVEAL_MS } = require("../src/lib/telephone.ts");
  for (const [index, author] of [1,2,1,0,4,5,4,3].entries()) {
    await chain.update({revealAt:Date.now() - index * TELEPHONE_REVEAL_MS});
    const frame = await (await act(second,"history")).json();
    assert.equal(frame.team,index < 4 ? "Equipo Uno" : "Equipo Dos");
    assert.equal(frame.contribution.author,"Jugador " + author);
    assert.equal(frame.original,undefined);
  }
  await chain.update({revealAt:Date.now() - 8 * TELEPHONE_REVEAL_MS});
  assert.deepEqual((await (await act(second,"history")).json()).original,{kind:"word",text:"Pulpo con paraguas"});
});

test("teléfono roto adapta los turnos a equipos de dos y cuatro y termina con definiciones", async t => {
  const { POST: api } = require("../src/app/api/telephone/route.ts");
  const [host, ...players] = await Promise.all([client(t,true), ...Array.from({length:6}, () => client(t,false))]);
  const db = serverServices().db, room = db.collection("sessions").doc(), contest = db.collection("contests").doc();
  await contest.set({ownerId:host.uid});
  await contest.collection("tests").doc("telefono").set({content:"Un gato"});
  await room.set({hostId:host.uid,contestId:contest.id,status:"live",activePhase:"test",activeTestId:"telefono",activeTestData:{mechanicId:"drawing_telephone"}});
  for (const [index, player] of players.entries()) await room.collection("participants").doc(player.uid).set({authUid:player.uid,connected:true,displayName:"Jugador "+index,teamId:index < 2 ? "pequeno" : "grande"});
  await room.collection("teams").doc("pequeno").set({name:"Pequeño"});
  await room.collection("teams").doc("grande").set({name:"Grande"});
  async function act(user, action, fields = {}) {
    const progress = (await room.get()).get("activeTestData.telephone");
    return api(request(user.token,"POST",{sessionId:room.id,testId:"telefono",action,id:progress?.id,cursor:progress?.cursor,...fields}));
  }
  assert.equal((await act(host,"start",{players:players.map(player=>player.uid)})).status,200);
  for (const [index, playerIndex] of [0,1,2,3,4,5].entries()) {
    const progress = (await room.get()).get("activeTestData.telephone");
    assert.equal(progress.actorId,players[playerIndex].uid);
    assert.equal(progress.kind,index % 2 ? "word" : "drawing");
    assert.equal((await act(players[playerIndex],"submit",{value:index % 2 ? "Una definición" : ["M1 1L4 5"]})).status,200);
  }
  assert.equal((await room.get()).get("activeTestData.telephone.kind"),"done");
  const chain=(await room.collection("private").doc("telephoneChain").get()).data();
  for (const index of [0,1]) {
    const group=(await room.collection("private").doc("telephoneChain").collection("groups").doc(chain.id+"-"+index).get()).data();
    assert.equal(group.entries.length,index === 0 ? 3 : 5);
    assert.equal(group.entries.at(-1).entry.kind,"word");
  }
});

test("teléfono roto aplica el plazo de cada turno y rechaza entregas tardías", async t => {
  const { POST: api } = require("../src/app/api/telephone/route.ts");
  const [host, first, second, third] = await Promise.all([client(t,true), ...Array.from({ length: 3 }, () => client(t,false))]);
  const db = serverServices().db, room = db.collection("sessions").doc(), contest = db.collection("contests").doc();
  await contest.set({ownerId:host.uid});
  await contest.collection("tests").doc("telefono").set({content:"Un gato",duration:"1"});
  await room.set({hostId:host.uid,contestId:contest.id,status:"live",activePhase:"test",activeTestId:"telefono",activeTestData:{mechanicId:"drawing_telephone"}});
  for (const player of [first,second,third]) await room.collection("participants").doc(player.uid).set({authUid:player.uid,connected:true,displayName:"Jugador"});
  async function act(user, action, fields = {}) {
    const progress = (await room.get()).get("activeTestData.telephone");
    return api(request(user.token,"POST",{sessionId:room.id,testId:"telefono",action,id:progress?.id,cursor:progress?.cursor,...fields}));
  }
  assert.equal((await act(host,"start",{players:[first.uid,second.uid,third.uid]})).status,200);
  const progress = (await room.get()).get("activeTestData.telephone");
  assert.ok(progress.endsAt > Date.now());
  assert.equal((await act(first,"expire")).status,409);
  await room.collection("private").doc("telephoneChain").update({endsAt:Date.now()-1});
  assert.equal((await act(first,"submit",{value:["M1 1L4 5"]})).status,409);
  assert.equal((await act(second,"expire")).status,404);
  assert.equal((await act(host,"expire")).status,200);
  const next = (await room.get()).get("activeTestData.telephone");
  assert.equal(next.actorId,second.uid);
  assert.ok(next.endsAt > Date.now());
  assert.deepEqual((await (await act(second,"read")).json()).entry,{kind:"word",text:"Un gato"});
});

test("cine convencional mantiene reloj e intérprete durante tres películas", async t => {
  const { POST: advance } = require("../src/app/api/performance/route.ts");
  const { Timestamp } = require("firebase-admin/firestore");
  const [host, actor, rival] = await Promise.all([client(t,true), client(t,false), client(t,false)]);
  const db = serverServices().db;
  const room = db.collection("sessions").doc();
  const contest = db.collection("contests").doc();
  await contest.set({ ownerId: host.uid });
  await contest.collection("tests").doc("cine").set({ content: "Primera\nRival uno\nSegunda\nRival dos\nTercera\nRival tres" });
  const endsAt = Timestamp.fromMillis(Date.now() + 60_000);
  const turn = { id: "inicial", cards: 3, card: 0, teamId: "A", performerUid: actor.uid, endsAt };
  await room.set({ hostId: host.uid, contestId: contest.id, status: "live", activePhase: "test", activeTestId: "cine",
    activeTestData: { mechanicId: "mime", performance: { completed: 0, teamIds: ["A","B"], turn } } });
  for (const [member,teamId] of [[actor,"A"],[rival,"B"]]) {
    await room.collection("participants").doc(member.uid).set({ authUid: member.uid, teamId });
  }
  const act = (user, turnId, action) => advance(request(user.token,"POST",{ sessionId: room.id, turnId, action }));
  const state = async () => (await room.get()).get("activeTestData.performance");
  assert.equal((await act(rival,"inicial","invalid")).status,403);
  assert.equal((await act(host,"inicial","invalid")).status,403);
  const both = await Promise.all([act(actor,"inicial","skip"),act(actor,"inicial","skip")]);
  assert.deepEqual(both.map(r => r.status).sort(),[200,409]);
  const second = (await state()).turn;
  assert.equal((await room.collection("performancePrompts").doc(second.id).get()).get("text"),"Segunda");
  assert.equal((await act(host,second.id,"correct")).status,200);
  const last = (await state()).turn;
  assert.equal(last.endsAt.toMillis(), endsAt.toMillis());
  assert.equal(last.performerUid, actor.uid);
  assert.equal((await room.collection("performancePrompts").doc(last.id).get()).get("text"),"Tercera");
  await room.update({ "activeTestData.performance.turn.endsAt": Timestamp.fromMillis(Date.now() - 1000) });
  assert.equal((await act(host,last.id,"correct")).status,409);
  assert.deepEqual((await state()).hits,[1,0]);
});

test("el presentador marca una infracción de Tabú y conserva el reloj", async t => {
  const { POST: advance } = require("../src/app/api/performance/route.ts");
  const { Timestamp } = require("firebase-admin/firestore");
  const [host, actor, teammate] = await Promise.all([client(t,true), client(t,false), client(t,false)]);
  const db = serverServices().db, room = db.collection("sessions").doc(), contest = db.collection("contests").doc();
  const endsAt = Timestamp.fromMillis(Date.now() + 60_000);
  await contest.set({ownerId:host.uid});
  await contest.collection("tests").doc("tabu").set({content:"Uno|a\nDos|b"});
  await room.set({hostId:host.uid,contestId:contest.id,status:"live",activePhase:"test",activeTestId:"tabu",activeTestData:{mechanicId:"taboo",performance:{completed:0,teamIds:["A"],hits:[0],turn:{id:"primera",cards:2,card:0,teamId:"A",performerUid:actor.uid,endsAt}}}});
  await room.collection("participants").doc(teammate.uid).set({authUid:teammate.uid,teamId:"A"});
  const act = (user, turnId, action) => advance(request(user.token,"POST",{sessionId:room.id,turnId,action}));
  assert.equal((await act(teammate,"primera","invalid")).status,403);
  assert.equal((await act(host,"primera","invalid")).status,200);
  assert.equal((await act(host,"primera","invalid")).status,409);
  const next = (await room.get()).get("activeTestData.performance");
  assert.equal(next.turn.card,1);
  assert.equal(next.turn.endsAt.toMillis(),endsAt.toMillis());
  assert.deepEqual(next.hits,[0]);
});

test("la sala convencional publica solo la lista proyectada y acepta una decisión del equipo en turno", async t => {
  const { getDocFromServer } = require("firebase/firestore");
  const { serverServices } = require("../src/lib/contest-generator/firebase-server.ts");
  const [host, member, rival, tv] = await Promise.all([client(t, true), client(t, false), client(t, false), client(t, false)]);
  const sessionId = randomUUID();
  const room = serverServices().db.collection("sessions").doc(sessionId);
  const ref = (user, ...parts) => doc(user.db, "sessions", sessionId, ...parts);
  await room.set({ hostId: host.uid, status: "waiting" });
  await room.collection("participants").doc(member.uid).set({ authUid: member.uid, teamId: "A", displayName: "Compañera" });
  await room.collection("participants").doc(rival.uid).set({ authUid: rival.uid, teamId: "B" });
  const roster = { membersByTeam: { A: ["Compañera"] } };
  await setDoc(ref(host, "lobby", "roster"), roster);
  assert.deepEqual((await getDocFromServer(ref(tv, "lobby", "roster"))).data(), roster);
  await assert.rejects(getDocFromServer(ref(tv, "participants", member.uid)), /permission-denied/i);
  await assert.rejects(setDoc(ref(member, "lobby", "roster"), roster), /permission-denied/i);

  await room.update({ status: "live", activePhase: "test", activeTestId: "ronda", activeTestData: {
    mechanicId: "auction", participationMode: "team", advanced: {
      status: "bidding", bids: [{ teamId: "B", bid: 2 }],
      auction: { turnId: "turno", queue: [{ id: "A" }] },
    },
  } });
  await assert.rejects(getDocFromServer(ref(tv, "lobby", "roster")), /permission-denied/i);
  await assert.rejects(setDoc(ref(rival, "auctionMoves", "turno"), { testId: "ronda", value: 5 }), /permission-denied/i);
  const move = ref(member, "auctionMoves", "turno");
  await assert.rejects(setDoc(move, { testId: "ronda", value: 5 }), /permission-denied/i);
  await room.collection("teams").doc("A").set({ captainUid: member.uid });
  await assert.rejects(setDoc(move, { testId: "ronda", value: 2 }), /permission-denied/i);
  await setDoc(move, { testId: "ronda", value: 5 });
  await assert.rejects(setDoc(move, { testId: "ronda", value: 0 }), /permission-denied/i);
  assert.equal((await getDocFromServer(ref(host, "auctionMoves", "turno"))).get("value"), 5);
});

test("sorpresa protege posiciones, consignas, pujas y el reloj oculto en la partida importada",async t=>{
  const previous = process.env.CONTEST_SURPRISE_QA;
  process.env.CONTEST_SURPRISE_QA = "true";
  t.after(() => {
    if (previous === undefined) delete process.env.CONTEST_SURPRISE_QA;
    else process.env.CONTEST_SURPRISE_QA = previous;
  });
  const control = require("../src/app/api/surprise/route.ts");
  const {getDocFromServer} = require("firebase/firestore");
  const host=await client(t,true), rival=await client(t,false), teammate=await client(t,false);
  const api=(body,user=host)=>control.POST(request(user.token,"POST",body));
  const ok=async response=>{
    const data=await response.json();
    assert.equal(response.status,200,JSON.stringify(data));
    return data;
  };
  const draft=await POST(request(host.token,"POST",{requestId:randomUUID()}));
  assert.equal(draft.status,201);
  const suffix="?id="+(await draft.json()).id;
  const round=(libraryId,content,solution,duration,points,participationMode="team")=>({
    libraryId,content,solution,duration,points,participationMode,assets:{},
  });
  const rank = Array.from({length:10},(_,i)=>"Item "+i).join("\n");
  const manifest={schemaVersion:1,contest:{surprise:true,name:"Ensayo del Host",subtitle:""},
    pilot:{question:"Piloto",answers:{A:"I",B:"II",C:"III",D:"IV"},correctOption:"C",duration:"0",participationMode:"team"},
    tests:[
      round(31,"Clasificación privada",rank,"1.5",3),
      round(32,"Centro|uno|dos|tres|cuatro|cinco|seis\nFinal|primero|segundo|tercero|cuarto|quinto|sexto\nExtra|sal|mar|agua|ola|arena|pez\nOtra|sol|luz|día|calor|brillo|rayo","","1",1,"oral"),
      round(28,"Faro\nGato\nSol\nCasa\nLuna\nTren\nSobrante","","1",1,"oral"),
      round(33,"Categoría de pujas","","",2),
      round(34,"Categoría de patata","","0",1,"oral"),
    ]};
  await ok(await PUT(request(host.token,"PUT",manifest,suffix)));
  const validation=await ok(await validate.POST(request(host.token,"POST",null,suffix)));
  assert.deepEqual(validation.issues,[]);
  const receipt=await ok(await finalize.POST(request(host.token,"POST",{
    revision:validation.revision,editorialChecked:true,evidence:{},
  },suffix)));
  const room=await ok(await api({action:"open",contestId:receipt.contestId}));
  const sessionId=room.id;
  const ref=(user,...parts)=>doc(user.db,"sessions",sessionId,...parts);
  const stage=(user=host)=>getDocFromServer(ref(user,"stage","current")).then(snapshot=>snapshot.data());
  const command=(action,fields={},user=host)=>api({action,sessionId,...fields},user);
  const act=async(action,fields={})=>ok(await command(action,{revision:(await stage()).revision,...fields}));
  const adminRoom=serverServices().db.collection("sessions").doc(sessionId);
  for(const [user,id] of [[host,"A"],[rival,"B"]]) {
    await ok(await api({action:"resolve",code:room.accessCode,role:"player"},user));
    const team=ref(user,"teams",id);
    await setDoc(team,{name:id,createdBy:user.uid,captainUid:"",captainName:"",score:0});
    await setDoc(ref(user,"participants",user.uid),{displayName:id,authUid:user.uid,teamId:id,connected:true});
    await updateDoc(team,{captainUid:user.uid,captainName:id});
  }
  await ok(await api({action:"resolve",code:room.accessCode,role:"player"},teammate));
  await setDoc(ref(teammate,"participants",teammate.uid),{displayName:"Compañera",authUid:teammate.uid,teamId:"A",connected:true});
  await act("opening",{screen:"welcome"});
  await act("opening",{screen:"rules"});
  await act("pilot");
  await act("answers");
  await act("solution");
  const [ten,taboo,drawing,auction,potato]=(await stage()).testIds;
  await act("activate",{testId:ten});
  await act("test");
  const tenDoc=(user,team)=>ref(user,"topTen",ten,"teams",team);
  for(const value of ["Item 0","item 0","Candidato incorrecto"])
    await ok(await command("topTenGuess",{value}));
  assert.deepEqual((await getDocFromServer(tenDoc(host,"A"))).get("hits"),{1:"Item 0"});
  await assert.rejects(getDocFromServer(tenDoc(rival,"A")),/permission-denied/i);
  await assert.rejects(getDocs(collection(ref(host),"answers")),/permission-denied/i);
  assert.doesNotMatch(JSON.stringify(await stage()),/Item 0|Candidato incorrecto/);
  const afterGuess=await getDocFromServer(ref(host,"teams","A"));
  assert.equal(afterGuess.get("score"),0);
  await act("answers");
  assert.doesNotMatch(JSON.stringify(await stage()),/Item 0|Item 9/);
  assert.equal((await command("topTenGuess",{value:"Item 1"})).status,409);
  await act("topTenAward");
  const scoreAfterTen=(await getDocFromServer(ref(host,"teams","A"))).get("score");
  assert.equal(scoreAfterTen,2);
  await act("solution");

  await act("activate",{testId:taboo});
  await act("test");
  assert.doesNotMatch(JSON.stringify(await stage()),/Centro|Final/);
  assert.equal((await command("startTurn",{performerUid:rival.uid,revision:(await stage()).revision})).status,409);
  await act("startTurn",{performerUid:host.uid});
  let turn=(await stage()).activeTestData.performance.turn.id;
  assert.match((await getDocFromServer(ref(host,"performancePrompts",turn))).get("text"),/^Centro\|/);
  assert.match((await getDocFromServer(ref(rival,"performancePrompts",turn))).get("text"),/^Centro/);
  await assert.rejects(getDocFromServer(ref(teammate,"performancePrompts",turn)),/permission-denied/i);
  const moveCard = (actor, id, action) => require("../src/app/api/performance/route.ts").POST(request(actor.token, "POST", { sessionId, turnId: id, action }));
  const deadline = (await stage()).activeTestData.performance.turn.endsAt.toMillis();
  assert.equal((await moveCard(teammate,turn,"invalid")).status,403);
  assert.equal((await moveCard(rival,turn,"correct")).status,403);
  await ok(await moveCard(rival,turn,"invalid"));
  assert.equal((await moveCard(host,turn,"skip")).status,409);
  const nextCard=(await stage()).activeTestData.performance.turn;
  assert.equal(nextCard.endsAt.toMillis(),deadline);
  assert.match((await getDocFromServer(ref(host,"performancePrompts",nextCard.id))).get("text"),/^Extra/);
  assert.equal((await command("answers",{revision:(await stage()).revision})).status,409);
  await ok(await moveCard(host,nextCard.id,"correct"));
  assert.deepEqual((await stage()).activeTestData.performance.hits,[1,0]);
  await assert.rejects(getDocFromServer(ref(host,"performancePrompts",turn)),/permission-denied/i);
  await act("startTurn",{performerUid:rival.uid});
  turn=(await stage()).activeTestData.performance.turn.id;
  assert.match((await getDocFromServer(ref(rival,"performancePrompts",turn))).get("text"),/^Final\|/);
  assert.match((await getDocFromServer(ref(host,"performancePrompts",turn))).get("text"),/^Final/);
  await ok(await moveCard(rival,turn,"skip"));
  const rivalNext=(await stage()).activeTestData.performance.turn;
  await ok(await moveCard(host,rivalNext.id,"invalid"));
  await act("answers");
  await act("solution");
  assert.equal((await stage()).activeTestData.solution,"Centro\nFinal\nExtra\nOtra");

  await act("activate",{testId:drawing});
  await act("test");
  for (const [artist, words] of [[host, ["Faro","Sol","Luna"]], [rival, ["Gato","Casa","Tren"]]]) {
    await act("startTurn",{performerUid:artist.uid});
    const expires = (await stage()).activeTestData.performance.turn.endsAt.toMillis();
    for (const [index, word] of words.entries()) {
      const current = (await stage()).activeTestData;
      const card = current.performance.turn;
      assert.equal(card.cards, 3);
      assert.equal(card.card, index);
      assert.equal(card.endsAt.toMillis(), expires);
      assert.doesNotMatch(JSON.stringify(current), /Faro|Gato|Sol|Casa|Luna|Tren|Sobrante/);
      const prompt = ref(artist,"performancePrompts",card.id);
      assert.equal((await getDocFromServer(prompt)).get("text"), word);
      await assert.rejects(getDocFromServer(ref(teammate,"performancePrompts",card.id)), /permission-denied/i);
      await setDoc(ref(artist,"performanceDrawings",card.id,"strokes","first"), {path:"M1 1L4 5"});
      await ok(index === 1 ? await moveCard(artist,card.id,"skip") : await moveCard(host,card.id,"correct"));
      assert.equal((await moveCard(host,card.id,"correct")).status, 409);
    }
    assert.equal((await stage()).activeTestData.performance.turn, null);
  }
  assert.deepEqual((await stage()).activeTestData.performance.hits, [2,2]);
  await act("answers");
  await act("solution");
  assert.equal((await stage()).activeTestData.solution,"Faro\nGato\nSol\nCasa\nLuna\nTren");

  await act("activate",{testId:auction});
  await act("activate",{testId:auction});
  await act("test");
  assert.equal((await stage()).activeTestData.answerDeadline,undefined);
  await act("startAuction");
  const openingAuction=(await stage()).activeTestData.advanced.auction;
  const first=openingAuction.queue[0].id==="A"?host:rival;
  const next=first===host?rival:host;
  const firstTurn=openingAuction.turnId;
  assert.equal((await command("auctionBid",{turnId:firstTurn,value:1},teammate)).status,404);
  assert.equal((await command("auctionBid",{turnId:firstTurn,value:1},next)).status,404);
  await ok(await command("auctionBid",{turnId:firstTurn,value:1},first));
  assert.equal((await command("auctionBid",{turnId:firstTurn,value:2},next)).status,409);
  await ok(await command("auctionBid",{turnId:(await stage()).activeTestData.advanced.auction.turnId,value:0},next));
  const winner=(await stage()).activeTestData.advanced.teamId;
  await act("auctionChallenge");
  await act("auctionCount");
  await act("answers");
  await act("solution");
  await act("advanced");
  assert.equal((await getDocFromServer(ref(host,"teams",winner))).get("score"),winner==="A"?4:2);

  await act("activate",{testId:potato});
  await act("test");
  await act("startPotato");
  const privateClock=adminRoom.collection("private").doc("potato");
  const hidden=(await privateClock.get()).get("endsAt").toMillis();
  assert.ok(hidden-Date.now()>58_000 && hidden-Date.now()<120_000);
  await assert.rejects(getDocFromServer(ref(host,"private","potato")),/permission-denied/i);
  assert.doesNotMatch(JSON.stringify(await stage()),/endsAt|answerDeadline/);
  const running=await stage();
  await act("tickCompetition");
  assert.equal((await stage()).revision,running.revision);
  await act("passPotato");
  const beforeExpiry=await stage();
  // Advance only the emulator fixture clock. The API still decides expiry from server time.
  await privateClock.update({endsAt:new Date(0)});
  const race=await Promise.all([
    command("passPotato",{revision:beforeExpiry.revision}),
    command("tickCompetition",{revision:beforeExpiry.revision}),
  ]);
  const statuses=race.map(response=>response.status).sort();
  assert.equal(statuses[0],200);
  assert.ok([409,503].includes(statuses[1]));
  // The emulator can exhaust its transaction deadline under contention.
  // A retry with the spent revision must still conflict.
  assert.equal((await command("tickCompetition",{revision:beforeExpiry.revision})).status,409);
  const ended=(await stage()).activeTestData.advanced;
  assert.equal(ended.status,"done");
  assert.equal(ended.teamId,beforeExpiry.activeTestData.advanced.teamId);
  await act("answers");
  await act("solution");
  const standings=(await stage()).activeTestData.advanced.results;
  assert.equal(standings.find(entry=>entry.teamId===ended.teamId).points,-1);
  assert.equal(standings.find(entry=>entry.teamId!==ended.teamId).points,0);
  await act("advanced");
  await act("finish");
});

test("historial privado por propietario, confirmación concurrente, registros retenidos y agente revocable", async t => {
  const prior = process.env.CONTEST_SURPRISE_QA;
  process.env.CONTEST_SURPRISE_QA = "true";
  t.after(() => prior === undefined ? delete process.env.CONTEST_SURPRISE_QA : process.env.CONTEST_SURPRISE_QA = prior);
  const history = require("../src/app/api/import/history/route.ts");
  const surprise = require("../src/app/api/surprise/route.ts");
  const {backfillConventionalHistory} = require("../src/lib/history-backfill.ts");
  const {getDocFromServer,deleteDoc} = require("firebase/firestore");
  const owner=await client(t,true), agent=await client(t,true), other=await client(t,true), foreign=await client(t,true), player=await client(t,false);
  const admin=serverServices().db;
  const grant=(actor,ownerId)=>admin.collection("importAgentGrants").doc(actor.uid)
    .set({ownerId,enabled:true,expiresAt:new Date(Date.now()+60000)});
  await grant(agent,owner.uid);
  await grant(foreign,other.uid);
  const ask=(route,user,suffix,body)=>route.POST(request(user.token,"POST",body,suffix));
  const ok=async response=>{
    const data=await response.json();
    assert.ok(response.ok,JSON.stringify(data));
    return data;
  };
  const manifest=(surprise,content)=>({
    schemaVersion:1,contest:{surprise,name:"QA historial",subtitle:""},
    pilot:{question:"Piloto común",answers:{A:"uno",B:"dos",C:"tres",D:"cuatro"},correctOption:"C",duration:"0",participationMode:"team"},
    tests:[{libraryId:17,content,solution:"Respuesta reservada",duration:"1",points:1,participationMode:"team",assets:{}}],
  });
  const archived=manifest(true,"¿Dónde está Ávila?");
  async function draft(user,data) {
    const reservation=await ok(await POST(request(user.token,"POST",{requestId:randomUUID()})));
    const suffix="?id="+reservation.id;
    await ok(await PUT(request(user.token,"PUT",data,suffix)));
    return suffix;
  }
  async function confirm(user,suffix) {
    const validation=await ok(await ask(validate,user,suffix));
    if (validation.status === "imported") return ask(finalize,user,suffix);
    assert.deepEqual(validation.issues,[]);
    return ask(finalize,user,suffix,{revision:validation.revision,editorialChecked:true,evidence:{}});
  }
  const suffix=await draft(agent,archived);
  const abandoned=await draft(agent,manifest(false,"Enunciado abandonado"));
  const collection=admin.collection("contentHistory").doc(owner.uid).collection("contests");
  assert.equal((await collection.get()).size,0);
  assert.equal((await ask(finalize,agent,abandoned,{revision:"invalid"})).status,409);
  assert.equal((await collection.get()).size,0);
  const validated=await ok(await ask(validate,agent,suffix));
  assert.deepEqual(validated.issues,[]);
  const confirmation={revision:validated.revision,editorialChecked:true,evidence:{}};
  const candidates=await Promise.all([ask(finalize,agent,suffix,confirmation),ask(finalize,agent,suffix,confirmation)]);
  assert.deepEqual(await ok(candidates[0]),await ok(candidates[1]));
  const receipt=await ok(await GET(request(agent.token,"GET",null,suffix)));
  assert.equal((await collection.get()).size,1);
  assert.equal((await GET(request(owner.token,"GET",null,suffix))).status,404);
  assert.equal((await PUT(request(owner.token,"PUT",archived,suffix))).status,404);
  const protectedEntry=doc(owner.db,"contentHistory",owner.uid,"contests",receipt.contestId);
  await assert.rejects(getDocFromServer(protectedEntry),/permission-denied/i);
  await assert.rejects(getDocFromServer(doc(agent.db,protectedEntry.path)),/permission-denied/i);
  assert.equal((await ask(history,owner,suffix)).status,403);
  assert.equal((await ask(history,player,suffix)).status,403);
  assert.equal((await ask(history,foreign,suffix)).status,404);
  assert.equal((await ask(history,agent,suffix,{query:"arbitraria"})).status,400);
  const check=await draft(agent,manifest(false,"DONDE ESTA AVILA!!!"));
  const report=await ok(await ask(history,agent,check));
  assert.ok(report.findings.some(f=>f.testIndex===0 && f.code==="exact_question"));
  assert.doesNotMatch(JSON.stringify(report),/Avila|Ávila|Respuesta reservada/);
  const isolated=await draft(foreign,archived);
  assert.deepEqual((await ok(await ask(history,foreign,isolated))).findings,[]);
  await ok(await surprise.POST(request(owner.token,"POST",{action:"delete",contestId:receipt.contestId})));
  assert.equal((await collection.get()).size,1);
  assert.deepEqual((await ok(await ask(history,agent,check))).findings,report.findings);
  const manual=admin.collection("contests").doc();
  await manual.set({ownerId:owner.uid,name:"Manual"});
  await manual.collection("tests").doc().set({libraryId:17,content:"Pregunta manual",solution:"Respuesta manual"});
  const options={ownerId:owner.uid,contestIds:[manual.id],apply:false};
  assert.equal((await backfillConventionalHistory(admin,options)).eligible,1);
  assert.equal((await collection.get()).size,1);
  assert.equal((await backfillConventionalHistory(admin,{...options,apply:true})).written,1);
  assert.equal((await backfillConventionalHistory(admin,{...options,apply:true})).alreadyRecorded,1);
  assert.equal((await backfillConventionalHistory(admin,{...options,ownerId:other.uid,apply:true})).skipped,1);
  const ordinary=await draft(owner,manifest(false,"Un nuevo enunciado"));
  const regular=await ok(await confirm(owner,ordinary));
  await deleteDoc(doc(owner.db,"contests",regular.contestId));
  assert.equal((await collection.get()).size,3);
  assert.deepEqual(await ok(await confirm(owner,ordinary)),regular);
  const twoDrafts=await Promise.all(["Pregunta paralela A","Pregunta paralela B"].map(
    question=>draft(owner,manifest(false,question))));
  const simultaneous=await Promise.all(twoDrafts.map(async candidate=>ok(await confirm(owner,candidate))));
  assert.notEqual(simultaneous[0].contestId,simultaneous[1].contestId);
  assert.equal((await collection.get()).size,5);
  async function preparePicture(bytes, title) {
    const reservation=await ok(await POST(request(agent.token,"POST",{requestId:randomUUID()})));
    const pictureSuffix="?id="+reservation.id;
    const upload=await ok(await assets.POST(new Request("http://localhost/api/import/assets"+pictureSuffix,{
      method:"POST",headers:{authorization:"Bearer "+agent.token,"content-type":"image/png"},body:bytes,
    })));
    const data=manifest(false,title);
    data.tests[0].assets={mediaUrl:upload.id};
    data.tests[0].history={media:{mediaUrl:"archivo:foto-47"}};
    await ok(await PUT(request(agent.token,"PUT",data,pictureSuffix)));
    return {pictureSuffix,assetId:upload.id};
  }
  const image=color=>generated("color="+color+":s=160x90","-frames:v","1","-c:v","png","-f","image2pipe");
  const original=image("red");
  const uploaded=await preparePicture(original,"¿Qué lugar muestra el amanecer?");
  const assetReview=await ok(await ask(validate,agent,uploaded.pictureSuffix));
  assert.deepEqual(assetReview.issues,[]);
  await ok(await ask(finalize,agent,uploaded.pictureSuffix,{
    revision:assetReview.revision,editorialChecked:true,evidence:{[uploaded.assetId]:{
      source:"FFmpeg",permission:"QA",transformation:"Imagen sintética",playbackChecked:true,
    }},
  }));
  const same=await preparePicture(original,"¿Cuántas figuras aparecen?");
  const recoded=await preparePicture(image("blue"),"¿Qué se ve en primer plano?");
  const identical=(await ok(await ask(history,agent,same.pictureSuffix))).findings;
  const editorial=(await ok(await ask(history,agent,recoded.pictureSuffix))).findings;
  assert.ok(identical.some(f=>f.code==="exact_bytes"));
  assert.ok(editorial.some(f=>f.code==="possible_resource"));
  assert.ok(!editorial.some(f=>f.code==="exact_bytes" || f.code==="exact_test"));
  await admin.collection("importAgentGrants").doc(agent.uid).update({enabled:false});
  assert.equal((await ask(history,agent,check)).status,403);
});

test("archivo temporal MCP, lista cerrada, rechazo de redirecciones y grabación privada",async t=>{
  const https=require("node:https");
  const {Readable}=require("node:stream");
  const {EventEmitter}=require("node:events");
  const {allowedAddress,fileTarget,receiveFile}=require("../src/lib/mcp/media.ts");
  const {importAccess}=require("../src/lib/import-access.ts");
  const previous=process.env.STUDIO_MCP_FILE_HOSTS;
  process.env.STUDIO_MCP_FILE_HOSTS="files.example.test";
  t.after(()=>{if(previous===undefined) delete process.env.STUDIO_MCP_FILE_HOSTS;else process.env.STUDIO_MCP_FILE_HOSTS=previous;});
  for(const ip of ["127.0.0.1","169.254.169.254","10.0.0.9","172.16.0.1","192.168.0.1","::1","100.64.0.1","224.0.0.1"])
    assert.equal(allowedAddress(ip),false);
  assert.equal(allowedAddress("8.8.8.8"),true);
  for(const target of ["https://other.example.test/a","http://files.example.test/a","https://files.example.test:8080/a",
    "https://files.example.test.evil.test/a","https://user@files.example.test/a","https://[::1]/"])
    assert.throws(()=>fileTarget(target));
  const owner=await login();
  const access=await importAccess(request(owner,"GET"));
  const {id}=await (await POST(request(owner,"POST",{requestId:randomUUID()}))).json();
  const png=generated("color=orange:s=160x90","-frames:v","1","-c:v","png","-f","image2pipe");
  const jpeg=generated("color=orange:s=160x90","-frames:v","1","-c:v","mjpeg","-f","image2pipe");
  const webp=generated("color=orange:s=160x90","-frames:v","1","-c:v","libwebp","-f","webp");
  const {IMPORT_MEDIA_LIMIT}=require("../src/lib/import-media.ts");
  const warnings=t.mock.method(console,"warn",()=>{});
  let status=302;
  let chunks=[png];
  let headers={location:"http://127.0.0.1/"};
  const mock=t.mock.method(https,"get",(url,options,resolve)=>{
    assert.equal(url.hostname,"files.example.test");
    assert.deepEqual(options.headers,{"Accept-Encoding":"identity"});
    const res=Object.assign(Readable.from(chunks),{statusCode:status,complete:true,headers});
    queueMicrotask(()=>resolve(res));
    return new EventEmitter();
  });
  const file={download_url:"https://files.example.test/media?qa=NEVER_SHOW",file_id:"file_qa",file_name:"NEVER_SHOW.png"};
  const rejects=async(input,phase,check,upstreamStatus)=>{
    await assert.rejects(receiveFile(access,id,input),e=>e.status===415);
    assert.deepEqual(warnings.mock.calls.at(-1).arguments,["[studio-file]",{
      phase,check,status:415,...(upstreamStatus===undefined?{}:{upstreamStatus}),
    }]);
  };
  await rejects("file_qa","reference","file_object_required");
  await rejects({file_id:"file_qa"},"reference","download_url_required");
  for (const download_url of ["/mnt/data/NEVER_SHOW.jfif","file_qa"])
    await rejects({...file,download_url},"reference","download_url_not_absolute");
  await rejects({...file,download_url:"https://other.example.test/"},"reference","download_host_not_allowed");
  process.env.STUDIO_MCP_FILE_HOSTS="";
  await rejects(file,"reference","download_allowlist_empty");
  process.env.STUDIO_MCP_FILE_HOSTS="files.example.test";
  assert.equal(mock.mock.callCount(),0);
  await assert.rejects(receiveFile(access,id,file),e=>e.status===415);
  assert.equal(mock.mock.callCount(),1);
  for (const code of [403,410]) {
    status=code;
    await rejects(file,"download","download_http_status",code);
  }
  status=200;
  headers={"content-length":String(IMPORT_MEDIA_LIMIT)};
  await rejects(file,"download","download_size_header");
  headers={};
  const mib=Buffer.alloc(1024*1024);
  chunks=Array(IMPORT_MEDIA_LIMIT/mib.length).fill(mib);
  await rejects(file,"download","download_size_stream");
  chunks=[Buffer.from("<html>NEVER_SHOW</html>")];
  await rejects(file,"format","media_signature_unsupported");
  chunks=[jpeg];
  const imported=await receiveFile(access,id,{...file,file_name:"NEVER_SHOW.jfif",mime_type:"image/jfif"});
  const jpegAsset=await imported.json();
  assert.equal((await access.db.doc("importDrafts/"+id+"/assets/"+jpegAsset.id).get()).get("contentType"),"image/jpeg");
  chunks=[webp];
  assert.equal((await receiveFile(access,id,{...file,mime_type:"image/webp"})).status,201);
  chunks=[png];
  await rejects({...file,mime_type:"audio/wav"},"format","media_mime_mismatch");
  await rejects({...file,mime_type:"image/jfif"},"format","media_mime_mismatch");
  const response=await receiveFile(access,id,file);
  assert.equal(response.status,201);
  const asset=await response.json();
  const row=await access.db.doc("importDrafts/"+id+"/assets/"+asset.id).get();
  assert.equal(row.get("contentType"),"image/png");
  assert.ok(!JSON.stringify([asset,row.data()]).includes("NEVER_SHOW"));
  assert.ok(!JSON.stringify(warnings.mock.calls.map(call=>call.arguments)).includes("NEVER_SHOW"));
});

test("fuentes HTTPS registradas verifican bytes, derechos y cuarentena privada",async t=>{
  const {completeImport}=require("./import-fixture.cjs");
  const https=require("node:https");
  const {Readable}=require("node:stream");
  const {EventEmitter}=require("node:events");
  const {createHash}=require("node:crypto");
  const {receiveApprovedMedia}=require("../src/lib/mcp/media-sources.ts");
  const {renderDraftImage}=require("../src/lib/mcp/media-image.ts");
  const {importAccess}=require("../src/lib/import-access.ts");
  const previous=process.env.STUDIO_MCP_MEDIA_SOURCES;
  t.after(()=>previous===undefined ? delete process.env.STUDIO_MCP_MEDIA_SOURCES : process.env.STUDIO_MCP_MEDIA_SOURCES=previous);
  const wav=generated("sine=frequency=440:duration=1","-f","wav");
  // The pipe muxer leaves both WAV lengths unknown. Write the lengths of this in-memory fixture.
  const dataOffset=wav.indexOf(Buffer.from("data"));
  wav.writeUInt32LE(wav.length-8,4);
  wav.writeUInt32LE(wav.length-dataOffset-8,dataOffset+4);
  const resources=[
    ["photo","image/png",generated("color=orange:s=64x64","-frames:v","1","-c:v","png","-f","image2pipe")],
    ["audio","audio/wav",wav],
    ["video","video/mp4",generated("testsrc2=s=64x64:d=1","-c:v","libx264","-movflags","frag_keyframe+empty_moov","-f","mp4")],
  ];
  const urls=resources.map(([id,,bytes])=>({id,url:"https://media.example.test/"+id+"?token=NEVER_SHOW",
    sha256:createHash("sha256").update(bytes).digest("hex"),source:"Biblioteca sintética",permission:"Autorización de ensayo",
    allowDerivatives:id!=="photo"}));
  process.env.STUDIO_MCP_MEDIA_SOURCES=JSON.stringify(urls);
  let status=200, tampered=false;
  const mock=t.mock.method(https,"get",(url,options,resolve)=>{
    assert.equal(url.hostname,"media.example.test");
    const bytes=resources.find(([id])=>url.pathname==="/"+id)[2];
    const res=Object.assign(Readable.from([tampered?Buffer.from("fake"):bytes]),{
      statusCode:status,complete:true,headers:status===302?{location:"http://127.0.0.1/"}:{},
    });
    queueMicrotask(()=>resolve(res));
    return new EventEmitter();
  });
  const owner=await login();
  const access=await importAccess(request(owner,"GET"));
  const {id}=await (await POST(request(owner,"POST",{requestId:randomUUID()}))).json();
  const reject=(source,code)=>assert.rejects(receiveApprovedMedia(access,id,source),{message:code});
  for(const url of ["https://media.example.test/unlisted","http://127.0.0.1/a","https://[::1]/a"])
    await reject(url,"media_source_not_approved");
  const stranger=await importAccess(request(await login(),"GET"));
  await assert.rejects(receiveApprovedMedia(stranger,id,"photo"),e=>e.status===404);
  assert.equal(mock.mock.callCount(),0);
  process.env.STUDIO_MCP_MEDIA_SOURCES=JSON.stringify([{...urls[0],url:"https://127.0.0.1/a"}]);
  await reject("photo","media_sources_config_invalid");
  process.env.STUDIO_MCP_MEDIA_SOURCES=JSON.stringify(urls);
  status=302;
  await reject("photo","media_redirect_denied");
  status=410;
  await reject("photo","media_source_unavailable");
  status=200;tampered=true;
  await reject("photo","media_source_hash_mismatch");
  const invalidBytes=Buffer.from("<html>not an image</html>");
  // The exact approved bytes still have to be a supported, decodable medium.
  const html=t.mock.method(https,"get",(_url,_options,resolve)=>{
    queueMicrotask(()=>resolve(Object.assign(Readable.from([invalidBytes]),{statusCode:200,complete:true,headers:{}})));
    return new EventEmitter();
  });
  process.env.STUDIO_MCP_MEDIA_SOURCES=JSON.stringify([{...urls[0],sha256:createHash("sha256").update(invalidBytes).digest("hex")}]);
  await reject("photo","media_invalid");
  html.mock.restore();
  process.env.STUDIO_MCP_MEDIA_SOURCES=JSON.stringify(urls);
  tampered=false;
  for (const [source,mime] of resources) {
    let result;
    await assert.doesNotReject(async()=>{
      result=await receiveApprovedMedia(access,id,source==="photo"?urls[0].url:source);
    },source);
    assert.equal(result.status,201);
    const asset=await result.json();
    const row=(await access.db.doc("importDrafts/"+id+"/assets/"+asset.id).get()).data();
    assert.equal(row.contentType,mime);
    assert.equal(row.provenance.sources[0].id,source);
    assert.ok(!JSON.stringify([asset,row]).includes("NEVER_SHOW"));
    if (source==="photo") {
      await assert.rejects(renderDraftImage(access,id,{operation:"blur",assetId:asset.id,strength:3}),
        {message:"image_derivatives_not_authorized"});
      const {manifest}=completeImport((await (await catalog.GET(request(owner,"GET"))).json()).tests.map(item=>({...item,id:item.libraryId})));
      manifest.contest.surprise=true;
      manifest.tests=manifest.tests.filter(test=>test.libraryId===17);
      manifest.tests[0].assets={mediaUrl:asset.id};
      const suffix="?id="+id;
      assert.equal((await PUT(request(owner,"PUT",manifest,suffix))).status,200);
      const result=await (await validate.POST(request(owner,"POST",null,suffix))).json();
      assert.ok(result.issues.some(issue=>issue.code==="surprise_media_derivatives_denied"));
    }
  }
});
