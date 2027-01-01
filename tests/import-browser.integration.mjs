import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { completeImport } from "./import-fixture.cjs";

const origin = "http://127.0.0.1:3188";
const debug = "http://127.0.0.1:" + (process.env.CONTEST_QA_CHROME_PORT || "9318");
const surprise = process.argv.includes("--surprise");
const sequences = process.argv.includes("--sequences");
const lastStanding = surprise && process.argv.includes("--last-standing");
const telephone = process.argv.includes("--telephone");
const turns = surprise && process.argv.includes("--turns");
const catalogue = surprise && process.argv.includes("--catalogue");
const standard = catalogue || (surprise && process.argv.includes("--standard"));
const secretCode = surprise && !standard && process.argv.includes("--secret-code");
const standardRounds = [2,3,4,7,11,12,13,16,21,22,23,24,25,26,27,35,36,8,14,18,9,30];
const turnRounds = [15,31,28,29,32,33,34];
const surpriseRounds = [1,6,17,37,20,19,...(sequences ? [10,5] : []),
  ...(standard ? standardRounds : secretCode ? [36] : []),...(catalogue || turns ? turnRounds : []), ...(telephone ? [38] : []), ...(lastStanding ? [39] : [])];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await (await fetch(debug + "/json/version")).json();
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const pending = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const result = JSON.parse(data);
    pending.get(result.id)?.(result);
    pending.delete(result.id);
  };
  return async (method, params = {}, sessionId) => {
    const message = { id: ++id, method, params, sessionId };
    return new Promise((resolve, reject) => {
      pending.set(message.id, ({ error, result }) => error ? reject(new Error(error.message)) : resolve(result));
      socket.send(JSON.stringify(message));
    });
  };
}
const send = await connect(browser.webSocketDebuggerUrl);
const contexts = [];
async function tab(context, pathname, mobile = false) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId: context });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  if (mobile) await call("Emulation.setDeviceMetricsOverride", { width:390, height:844, deviceScaleFactor:1, mobile:true });
  await call("Page.navigate", { url: origin + pathname });
  const run = async expression => {
    const reply = await call("Runtime.evaluate", { expression, awaitPromise:true, returnByValue:true, userGesture:true });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description ?? "Error de navegador");
    return reply.result.value;
  };
  async function wait(expression, label = expression, attempts = 280) {
    for (let attempt = 0; attempt < attempts; attempt++) {
      try { const result = await run(expression); if (result) return result; } catch { /* La página puede estar recargando. */ }
      await pause(125);
    }
    const body = await run("document.body.innerText.slice(0,2500)");
    throw new Error("No se encontró " + label + "\n" + body);
  }
  const contains = value => wait("document.body?.innerText.includes(" + JSON.stringify(value) + ")", value);
  const click = (value, within = "document") => wait("(()=>{const el=[..." + within + ".querySelectorAll('button,a')].find(e=>!e.disabled&&e.getClientRects().length&&(e.textContent.trim()===" + JSON.stringify(value) + "||e.getAttribute('aria-label')===" + JSON.stringify(value) + "));if(!el)return false;el.click();return true})()", value);
  const input = async (selector, value) => {
    await call("Page.bringToFront");
    await wait("(()=>{const el=document.querySelector(" + JSON.stringify(selector) + ");if(!el||el.disabled||!el.getClientRects().length)return false;el.focus();el.select();return true})()", selector);
    await call("Input.insertText", {text:value});
  };
  return {run,wait,contains,click,input,call};
}
async function context() {
  const {browserContextId} = await send("Target.createBrowserContext");
  contexts.push(browserContextId);
  return browserContextId;
}
const encode = (source, ...options) => execFileSync("ffmpeg", ["-v","error","-f","lavfi","-i",source,...options,"pipe:1"], {maxBuffer:5_000_000,windowsHide:true});
async function importer(token) {
  async function request(route, method = "GET", data, mime = "application/json") {
    const response = await fetch(origin + "/api/import/" + route, {
      method,headers:{authorization:"Bearer " + token,"content-type":mime},
      body: data === undefined ? undefined : mime === "application/json" ? JSON.stringify(data) : data,
    });
    const result = await response.json();
    assert.ok(response.ok, JSON.stringify(result));
    return result;
  }
  const { tests } = await request("catalog");
  const {manifest,assets} = completeImport(tests.map(({libraryId,...test}) => ({...test,id:libraryId})));
  const demo = surprise ? surpriseRounds : [1,6,17,37,20,19,10,5, ...(telephone ? [38] : [])];
  manifest.tests = [...demo.map(id => manifest.tests.find(test => test.libraryId === id)),
    ...manifest.tests.filter(test => !demo.includes(test.libraryId))];
  if (surprise) {
    manifest.contest.surprise = true;
    manifest.contest.name = "Título reservado";
    manifest.pilot.question = "Pregunta de ensayo reservada";
    manifest.tests = manifest.tests.slice(0,surpriseRounds.length);
    const taboo = manifest.tests.find(test=>test.libraryId===32);
    if (taboo) taboo.content = "Cuarzo turquesa|uno|dos|tres|cuatro|cinco|seis\nDelta violeta|astro|noche|satélite|cielo|órbita|cráter";
    if (turns) {
      manifest.tests.find(test => test.libraryId === 29).content = "Viaje\nTren\nHorizonte\nBosque\nFaro\nEstrella";
      taboo.content += "\nBosque|árbol|hoja|rama|raíz|tronco|verde\nNube|cielo|agua|lluvia|viento|gris|blanco\nMesa|silla|madera|pata|comer|tabla|mueble\nLlave|puerta|cerradura|metal|abrir|diente|bolsillo";
    }
    const used = new Set(manifest.tests.flatMap(test => Object.values(test.assets)));
    for (const id of assets.keys()) if (!used.has(id)) assets.delete(id);
  }
  const {id} = await request("drafts","POST",{requestId:randomUUID()});
  const suffix = "?id=" + id;
  const evidence = {};
  const mapping = new Map();
  let serial = 0;
  for (const [ref, {contentType}] of assets) {
    serial++;
    const long = manifest.tests.find(test => Object.values(test.assets).includes(ref));
    let bytes;
    if (contentType === "image/png") bytes = encode("color=0x" + (12800 * serial).toString(16).padStart(6,"0") + ":s=160x90","-frames:v","1","-c:v","png","-f","image2pipe");
    if (contentType === "audio/wav") bytes = encode("sine=frequency=" + (440 + serial) + ":duration=40:sample_rate=16000","-f","wav");
    if (contentType === "video/mp4") {
      const source = sequences && [5,10].includes(long.libraryId)
        ? "testsrc2=s=1280x720:r=15:d=4,hue=h=" + serial
        : "color=0x" + (12800 * serial).toString(16).padStart(6,"0") + ":s=160x90:r=10:d=" + (long.libraryId === 8 && long.assets.mediaUrl === ref ? 61 : 2);
      bytes = encode(source,"-c:v","libx264","-preset","ultrafast","-pix_fmt","yuv420p","-movflags","frag_keyframe+empty_moov","-f","mp4");
    }
    const upload = await request("assets"+suffix,"POST",bytes,contentType);
    mapping.set(ref,upload.id);
    evidence[upload.id] = {source:"Señal sintética local generada con FFmpeg",permission:"Material propio de prueba",transformation:"Generación sintética",playbackChecked:true};
  }
  for (const test of manifest.tests) for (const field of Object.keys(test.assets)) test.assets[field] = mapping.get(test.assets[field]);
  await request("drafts"+suffix,"PUT",manifest);
  const checked = await request("validate"+suffix,"POST");
  assert.deepEqual(checked.issues,[]);
  const result = await request("finalize"+suffix,"POST",{revision:checked.revision,editorialChecked:true,evidence});
  assert.equal(result.status,"imported");
  assert.equal(result.ready,false);
  return {manifest,contestId:result.contestId,draftId:id};
}

try {
  const account = await (await fetch("http://127.0.0.1:9198/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key", {
    method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({email:randomUUID()+"@example.test",password:randomUUID(),returnSecureToken:true}),
  })).json();
  assert.ok(account.idToken,"Auth Emulator");
  const {manifest,contestId,draftId} = await importer(account.idToken);
  console.log("API HTTP:",manifest.tests.length,"pruebas y piloto",surprise ? "sorpresa" : "convencional");
  const studioContext = await context();
  const studio = await tab(studioContext,"/");
  if (telephone && lastStanding) await studio.call("Page.bringToFront");
  await studio.contains("Entrar con Google");
  const browserUser = {uid:account.localId,email:account.email,emailVerified:false,isAnonymous:false,providerData:[],
    stsTokenManager:{refreshToken:account.refreshToken,accessToken:account.idToken,expirationTime:Date.now()+3_500_000},
    createdAt:String(Date.now()),lastLoginAt:String(Date.now()),apiKey:"fake-key",appName:"[DEFAULT]"};
  await studio.run("localStorage.setItem('firebase:authUser:fake-key:[DEFAULT]',"+JSON.stringify(JSON.stringify(browserUser))+")");
  await studio.call("Page.reload");
  if (surprise) {
    await studio.contains(surpriseRounds.length+" pruebas");
    if (telephone && lastStanding) {
      await studio.click("Abrir concurso sorpresa");
    } else {
      await studio.click("Ver todos");
      await studio.click("Abrir concurso Concurso sorpresa · "+contestId.slice(-5));
    }
    await studio.contains("Las preguntas se descubren");
    assert.equal(await studio.run("/Título reservado|Consulta 17|Destino|Nombre 1|Pregunta de ensayo reservada|Clonar concurso/.test(document.body.innerText)"),false);
  } else {
  await studio.contains(manifest.tests.length + " pruebas");
  await studio.click("Mis concursos");
  await studio.wait("document.querySelector('button[aria-label=\"Abrir concurso QA\"]')?.innerText.includes(" + JSON.stringify(manifest.tests.length + " pruebas") + ")", "concurso importado en Mis concursos");
  await studio.click("Abrir concurso QA");
  await studio.contains("Publicidad encubierta");
  // Comprobar la persistencia de todos los documentos a través de Firestore Emulator.
  const snapshot = await fetch("http://127.0.0.1:8188/v1/projects/demo-noshe-generador/databases/(default)/documents/contests/"+contestId+"/tests?pageSize=100", {headers:{Authorization:"Bearer "+account.idToken}});
  assert.equal(snapshot.status,200);
  const rows = (await snapshot.json()).documents.map(row=>row.fields).sort((a,b)=>a.order.integerValue-b.order.integerValue);
  assert.equal(rows.length, manifest.tests.length);
  for (const [i,row] of rows.entries()) {
    const test=manifest.tests[i];
    assert.equal(Number(row.libraryId.integerValue),test.libraryId);
    assert.equal(row.duration.stringValue,test.duration);
    assert.equal(Number(row.points.integerValue),test.points);
    assert.equal(row.participationMode.stringValue,test.participationMode);
    assert.equal(row.solution.stringValue,test.solution);
    const versionField = {22:"numericScoringVersion",31:"topTenScoringVersion",34:"potatoRulesVersion"}[test.libraryId];
    if (versionField) assert.equal(Number(row[versionField].integerValue),2);
    // Los campos multimedia también pueden estar dentro de JSON serializado.
    const stored = JSON.stringify(row);
    const refs = new Set(stored.match(/\/api\/import\/media\?ref=[a-f0-9]{64}/g) ?? []);
    assert.equal(refs.size,Object.keys(test.assets).length,"Asociaciones de la prueba " + test.libraryId);
    assert.ok(!stored.includes("importDraftAssets/"));
  }
  }
  await studio.click("Abrir sesión");
  const hostLink = await studio.wait("document.querySelector('a[href^=\"/host?session=\"]')?.getAttribute('href')");
  const host = await tab(studioContext,hostLink);
  const firebase = "http://127.0.0.1:8188/v1/projects/demo-noshe-generador/databases/(default)/documents";
  const ownerHeaders = {Authorization:"Bearer "+account.idToken};
  let surpriseSession;
  if (surprise) {
    const card = await fetch(firebase+"/contests/"+contestId,{headers:ownerHeaders}).then(r=>r.json());
    surpriseSession = card.fields.latestSessionId.stringValue;
    const vault = await fetch(firebase+"/surpriseContests/"+contestId,{headers:ownerHeaders});
    assert.equal(vault.status,403);
  }
  async function stageData() {
    const result = await fetch(firebase+"/sessions/"+surpriseSession+"/stage/current",{headers:ownerHeaders});
    assert.equal(result.status,200);
    return (await result.json()).fields.activeTestData.mapValue.fields ?? {};
  }
  function testAssets(id) {
    const order = manifest.tests.findIndex(test=>test.libraryId===id);
    return Object.entries(manifest.tests[order].assets).map(([field,assetId])=>[
      field,createHash("sha256").update(JSON.stringify([draftId,order,field,assetId])).digest("hex"),
    ]);
  }
  async function checkAsset(ref,status) {
    const response = await fetch(origin+"/api/import/media?ref="+ref+"&session="+surpriseSession,{headers:ownerHeaders});
    assert.equal(response.status,status,"acceso multimedia por fase");
    if (response.body) await response.body.cancel();
  }
  const privateRequests = "performance.getEntriesByType('resource').filter(e=>e.name.includes('/api/import/media'))";
  let tv;
  async function pairTV(browserContext) {
    await host.click("Vincular TV");
    const link = await host.wait("document.querySelector('a[href*=\"#pair=\"]')?.href");
    return tab(browserContext ?? await context(),link.slice(origin.length));
  }
  if (surprise) {
    await host.contains("Vincular TV");
    assert.equal(await host.run("/Pregunta de ensayo reservada|Consulta 17|Destino|Nombre 1|Culturetas|Ver recurso/.test(document.body.innerText)"),false);
    assert.equal(await host.run(privateRequests+".length"),0);
    tv = await pairTV(studioContext);
  } else {
  await host.contains("Ver recurso · Imagen por descubrir");
  assert.equal(await host.run(privateRequests + ".length"),0,"Host no descarga vistas previas sin abrirlas");
  await host.click("Ver recurso · Imagen por descubrir");
  const ownerBlob = await host.wait("[...document.images].find(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)?.src");
  await host.click("Cerrar vista previa");
  await host.wait("fetch("+JSON.stringify(ownerBlob)+").then(()=>false,()=>true)","URL privada revocada al cerrar la vista previa");
  await host.run(`(() => {
    const fetchResource = window.fetch;
    window.fetch = (url, options) => {
      if (typeof url !== "string" || !url.startsWith("/api/import/media?ref=")) return fetchResource(url,options);
      window.qaPreviewPending = true;
      return new Promise((resolve,reject) => options.signal.addEventListener("abort", () => {
        window.qaPreviewCancelled = true;
        reject(options.signal.reason);
      }, {once:true}));
    };
    window.restoreQaFetch = () => { window.fetch = fetchResource; };
  })()`);
  await host.click("Ver recurso · Imagen por descubrir");
  await host.wait("window.qaPreviewPending", "descarga de vista previa en curso");
  await host.click("Cerrar vista previa");
  await host.wait("window.qaPreviewCancelled", "descarga cancelada al cerrar la vista previa");
  await host.run("window.restoreQaFetch()");
  tv = await tab(studioContext,hostLink.replace("/host","/tv"));
  }
  const qrLink = await tv.wait("document.querySelector('a[aria-label=\"Abrir el acceso del código QR\"]')?.href", "QR de TV");
  let qrUrl = qrLink;
  if (process.argv.includes("--scan-qr")) {
    const png = await tv.run(`(async () => {
      const svg = document.querySelector("svg.noshe-lobby__qr");
      const image = new Image();
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 384;
      canvas.getContext("2d").drawImage(image, 0, 0, 384, 384);
      return canvas.toDataURL("image/png").split(",")[1];
    })()`);
    qrUrl = execFileSync("python",["-c",
      "import cv2,numpy as np,sys; img=cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(),np.uint8),cv2.IMREAD_GRAYSCALE); print(cv2.QRCodeDetector().detectAndDecode(img)[0])",
    ],{input:Buffer.from(png,"base64"),encoding:"utf8",windowsHide:true}).trim();
    assert.equal(qrUrl,qrLink,"el contenido del QR coincide con el enlace que ofrece la sala");
    console.log("QR de la TV decodificado a partir de sus píxeles");
  }
  assert.equal(qrUrl,origin+hostLink.replace("/host","/join"));
  const sameStudioIdentity = surprise && !turns && !standard && !secretCode && !telephone && !lastStanding;
  const mobile = await tab(sameStudioIdentity ? studioContext : await context(),qrUrl.slice(origin.length),true);
  if (telephone || lastStanding) await mobile.call("Page.bringToFront");
  await mobile.wait("document.querySelector('input[placeholder=\"000000\"]')?.value.length===6","código leído del enlace QR");
  await mobile.input('input[placeholder="Ej. Pablo"]',"Capitana QA");
  await mobile.input('input[placeholder="Ej. Los Trivialistas"]',"Equipo QA");
  await mobile.click("Unirme a la sesión");
  await mobile.wait("(()=>{const select=[...document.querySelectorAll('select')].find(e=>[...e.options].some(o=>o.text==='Capitana QA'));if(!select)return false;select.value=[...select.options].find(o=>o.text==='Capitana QA').value;select.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
  await mobile.click("Confirmar anfitrión");
  await mobile.contains("Tú enviarás las respuestas");
  const secondMobile = await tab(await context(),qrUrl.slice(origin.length),true);
  if (telephone || lastStanding) await secondMobile.call("Page.bringToFront");
  let teammateMobile;
  await secondMobile.wait("Boolean([...document.querySelectorAll('option')].find(o=>o.text==='Unirse a Equipo QA'))","equipo en el segundo móvil");
  await secondMobile.input('input[placeholder="Ej. Pablo"]',"Compañera QA");
  if (surprise) {
    await secondMobile.input('input[placeholder="Ej. Los Trivialistas"]',"Rivales QA");
    await secondMobile.click("Unirme a la sesión");
    await secondMobile.wait("(()=>{const select=[...document.querySelectorAll('select')].find(e=>[...e.options].some(o=>o.text==='Compañera QA'));if(!select)return false;select.value=[...select.options].find(o=>o.text==='Compañera QA').value;select.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
    await secondMobile.click("Confirmar anfitrión");
    await secondMobile.contains("Tú enviarás las respuestas");
    const rest = "http://127.0.0.1:8188/v1/projects/demo-noshe-generador/databases/(default)/documents/";
    const ownerRead = path => fetch(rest+path,{headers:{Authorization:"Bearer "+account.idToken}});
    const sid = (await (await ownerRead("contests/"+contestId)).json()).fields.latestSessionId.stringValue;
    if (sameStudioIdentity) {
      const membership = await ownerRead("sessions/"+sid+"/participants/"+account.localId);
      assert.equal(membership.status,200,"la cuenta propietaria también participa desde el móvil");
      assert.equal((await membership.json()).fields.displayName.stringValue,"Capitana QA");
    }
  } else {
  await secondMobile.wait("(()=>{const option=[...document.querySelectorAll('option')].find(o=>o.text==='Unirse a Equipo QA');if(!option)return false;const select=option.closest('select');select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
  await secondMobile.click("Unirme a la sesión");
  await secondMobile.contains("Esta persona responderá por el equipo.");
  }
  if (turns || telephone) {
    teammateMobile = await tab(await context(), qrUrl.slice(origin.length), true);
    if (telephone) await teammateMobile.call("Page.bringToFront");
    await teammateMobile.wait("[...document.querySelectorAll('option')].some(option=>option.text==='Unirse a Equipo QA')",
      "equipos cargados en el tercer móvil");
    await teammateMobile.input('input[placeholder="Ej. Pablo"]', "Suplente QA");
    await teammateMobile.wait("(()=>{const option=[...document.querySelectorAll('option')].find(o=>o.text==='Unirse a Equipo QA');if(!option)return false;const select=option.closest('select');select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
    await teammateMobile.click("Unirme a la sesión");
    await teammateMobile.contains("Esta persona responderá por el equipo.");
  }
  const teamMembers = surprise ? ["Capitana QA"] : ["Capitana QA", "Compañera QA"];
  if (turns || telephone) teamMembers.push("Suplente QA");
  await tv.wait(`[...document.querySelectorAll('.noshe-lobby__team-grid > li')].some(team =>
    team.querySelector('strong').textContent === 'Equipo QA' &&
    ${JSON.stringify(teamMembers)}.every(name => team.innerText.includes(name)))`, "participantes agrupados en la TV");
  if (surprise) await tv.contains("Rivales QA");
  assert.equal(await tv.run("Boolean(document.querySelector('aside[aria-label=Marcador]'))"), false);
  await tv.wait(`(() => {
    const lobby = document.querySelector('.noshe-lobby');
    const sound = [...document.querySelectorAll('button')].find(button => button.textContent.includes('sonido en la TV'));
    return lobby && sound && lobby.getBoundingClientRect().bottom <= sound.getBoundingClientRect().top;
  })()`, "franja del sonido fuera de la sala de espera");
  await host.click("Mostrar bienvenida en TV");
  await host.click("Mostrar normas en TV");
  await host.click("Empezar pregunta piloto");
  await mobile.click("CTres");
  await mobile.click("Enviar respuesta");
  async function closeAnswers(label="Respuestas") {
    await mobile.contains("Respuesta enviada");
    await host.click(label);
  }
  if (surprise) await closeAnswers();
  await host.contains("Mostrando respuesta");
  await host.click("Solución");
  await tv.contains("Tres");
  await host.click("Empezar pruebas");
  await host.click("Prueba");
  await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)", "imagen de pregunta privada en TV");
  if (surprise) {
    await secondMobile.input('textarea[placeholder="Escribe tu respuesta..."]',"Respuesta rival");
    await secondMobile.click("Enviar respuesta");
    await secondMobile.contains("Respuesta enviada");
    await host.contains("1 recibida");
    for (const screen of [host,mobile,tv]) assert.equal(await screen.run("document.body.innerText.includes('Respuesta rival')"),false);
  }
  await mobile.input('textarea[placeholder="Escribe tu respuesta..."]',"Nombre 1");
  await mobile.click("Enviar respuesta");
  if (surprise) {
    await mobile.contains("Respuesta enviada");
    assert.equal(await host.run("document.body.innerText.includes('Nombre 1')"),false);
    await host.click("Respuestas");
    await host.contains("Nombre 1");
    await host.contains("Respuesta rival");
    await host.click("Solución");
  }
  await tv.wait("document.querySelector('main').dataset.tvRound==='solution'","revelación del logo");
  await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)", "imagen de solución privada en TV");
  await mobile.call("Page.reload");
  await mobile.contains("Equipo QA");
  if (surprise) {
    await host.click("Ocultar marcador");
    await host.click("Mostrar marcador");
  }
  await host.click("Sumar 1 a Equipo QA");
  await tv.contains("Equipo QA");
  await mobile.wait("document.querySelector('[aria-label=\"Clasificación\"]')?.innerText.includes('1 pt')","marcador del móvil");
  await secondMobile.wait("document.querySelector('[aria-label=\"Clasificación\"]')?.innerText.includes('1 pt')","marcador del segundo móvil");
  console.log("Piloto, imagen privada, puntuación y reconexión del móvil comprobadas");
  let activeRound = "";
  let surpriseRoundIndex = 0;
  const roundCard = title => "[...document.querySelectorAll('h3')].find(e=>e.textContent===" +
    JSON.stringify(title) + ").closest('div.rounded-2xl.border.p-4')";
  async function checkTurnPresentation(title) {
    const scene = title === "Teléfono roto dibujado" ? "telephone" : title === "El último en pie" ? "last-standing" : null;
    if (!scene) return;
    await tv.call("Page.bringToFront");
    await tv.wait(`Boolean(document.querySelector('[data-scene=${scene}] img'))`, "mascota de la presentación");
    await tv.wait(`Boolean(document.querySelector('audio[src$="${scene}.mp3"]'))`, "sintonía de la presentación");
    const readableTitle = String.raw`(() => {
      const title = document.querySelector("h1.noshe-readable-title");
      if (!title) return false;
      const { color, backgroundColor } = getComputedStyle(title);
      const luminance = value => value.match(/\d+/g).slice(0, 3).map(Number)
        .map(channel => channel / 255)
        .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
        .reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
      const [dark, light] = [luminance(color), luminance(backgroundColor)].sort((a, b) => a - b);
      const { left, right } = title.getBoundingClientRect();
      return backgroundColor === "rgb(246, 238, 220)" && (light + .05) / (dark + .05) >= 4.5
        && left >= 0 && right <= innerWidth && title.scrollWidth <= title.clientWidth;
    })()`;
    const relay = scene === "telephone" ? ".telephone-set__relay" : ".standing-set__relay";
    const step = scene === "telephone" ? ".telephone-set__card--result" : ".standing-set__winner";
    const fits = `(() => {
      const relay = document.querySelector("${relay}").getBoundingClientRect();
      const title = document.querySelector("h1.noshe-readable-title").getBoundingClientRect();
      return relay.left >= 0 && relay.right <= innerWidth && relay.bottom <= innerHeight && relay.top >= title.bottom;
    })()`;
    const stepStyle = `getComputedStyle(document.querySelector("${step}"))`;
    await tv.wait(`document.querySelector("${step}") && ${stepStyle}.animationName !== "none" && ${stepStyle}.opacity === "1"`, "secuencia de presentación completada");
    await tv.wait(readableTitle + " && " + fits, "título y secuencia visibles en TV");
    if (scene === "last-standing") {
      await tv.wait('[...document.querySelectorAll(".standing-set__time i")].every(clock => getComputedStyle(clock).opacity === "0")',
        "los relojes conservan su resultado al terminar la presentación");
    }
    try {
      await tv.call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await tv.wait("innerWidth === 390 && " + readableTitle + " && " + fits, "presentación legible en una pantalla estrecha");
      await tv.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      await tv.wait(`${stepStyle}.animationName === "none" && ${stepStyle}.opacity === "1"`, "escena completa con movimiento reducido");
    } finally {
      await tv.call("Emulation.setEmulatedMedia", { features: [] });
      await tv.call("Emulation.clearDeviceMetricsOverride");
    }
  }
  async function activate(title) {
    if (surprise) {
      await host.click("Activar");
      await host.wait("document.body.innerText.includes("+JSON.stringify(title)+")||document.body.innerText.includes('Continuar concurso')");
      if (await host.run("[...document.querySelectorAll('button')].some(el=>el.textContent.trim()==='Continuar concurso')"))
        await host.click("Continuar concurso");
      await tv.contains(title);
      await checkTurnPresentation(title);
      // The active index is determined by the synthetic manifest order, not by Firestore.
      surpriseRoundIndex++;
      if (standard) {
        const {libraryId} = manifest.tests[surpriseRoundIndex];
        const safe = await stageData();
        assert.equal(safe.content,undefined,title+" sin pregunta en introducción");
        assert.equal(safe.solution,undefined,title+" sin solución en introducción");
        for (const [,ref] of testAssets(libraryId)) await checkAsset(ref,404);
      }
      await host.click("Prueba",roundCard(title));
      await tv.wait("document.querySelector('main')?.dataset.tvRound==='test'","inicio de "+title);
      if (standard) {
        const safe = await stageData();
        assert.equal(safe.solution,undefined,title+" sin solución durante la pregunta");
        const future = manifest.tests[surpriseRoundIndex+1];
        if (future) {
          const [asset] = testAssets(future.libraryId);
          if (asset) await checkAsset(asset[1],404);
        }
      }
      activeRound = title;
      console.log("Prueba sorpresa en TV:",title);
      return;
    }
    const heading = JSON.stringify(title);
    await host.wait("(()=>{const label=[...document.querySelectorAll('h3')].find(e=>e.textContent===" + heading + ");const activate=[...label?.parentElement.parentElement.querySelectorAll('button')??[]].find(e=>e.textContent.trim()==='Activar'&&!e.disabled);if(!activate)return false;activate.click();return true})()",title);
    await tv.contains(title);
    await checkTurnPresentation(title);
    if (await tv.run("document.querySelector('main').dataset.tvRound") !== "test") await host.click("Prueba",roundCard(title));
    activeRound = title;
    console.log("Prueba en TV:",title);
  }
  async function reveal(solution) {
    await host.click("Solución",roundCard(activeRound));
    await tv.wait("document.querySelector('main')?.dataset.tvRound==='solution'","fase de solución");
    await tv.contains(solution);
  }
  async function textAnswer(text, placeholder = "Escribe tu respuesta...") {
    await mobile.input("textarea[placeholder=" + JSON.stringify(placeholder) + "]",text);
    await mobile.click("Enviar respuesta");
    if (surprise) {
      await mobile.contains("Respuesta enviada");
      assert.equal(await host.run("document.body.innerText.includes("+JSON.stringify(text)+")"),false);
      await host.click(activeRound === "Pasito a pasito" ? "Cerrar pista y mostrar respuestas" : "Respuestas");
    }
    await host.contains(text);
  }
  async function plays(kind) {
    await tv.call("Page.bringToFront");
    const selection = "Array.from(document.querySelectorAll('" + kind + "')).find(el=>el.currentSrc.startsWith('blob:')&&el.readyState>=2)";
    await tv.wait("Boolean(" + selection + ")",kind + " privado cargado");
    await tv.run("void (" + selection + ").play().catch(()=>{})");
    await tv.wait("(" + selection + ")?.currentTime>0",kind + " privado en reproducción");
  }
  await activate("¿Cómo decIA?");
  await plays("audio");
  const audioRequest = await tv.run("performance.getEntriesByType('resource').filter(e=>e.name.includes('/api/import/media')).at(-1)?.name");
  assert.ok(audioRequest);
  assert.equal(await mobile.run("performance.getEntriesByType('resource').some(e=>e.name===" + JSON.stringify(audioRequest) + ")"),false);
  if (surprise) {
    await host.click("Pausar en TV");
    await tv.wait("document.querySelector('audio[src^=blob]')?.paused");
    await host.click("Reanudar en TV");
    await tv.wait("document.querySelector('audio[src^=blob]')?.paused===false");
    await host.click("Pausar tiempo");
    await tv.contains("En pausa");
    await mobile.contains("En pausa");
    await tv.wait("document.querySelector('audio[src^=blob]')?.paused");
    await host.click("Reanudar tiempo");
    await tv.wait("document.querySelector('audio[src^=blob]')?.paused===false");
  }
  await textAnswer("Tema 6","Escribe el nombre de la canción...");
  await reveal("Tema 6");
  await activate("Culturetas");
  await tv.wait("document.querySelector('audio[loop]')?.readyState >= 2", "melodía preparada");
  if (await tv.run("document.body.innerText.includes('Activar sonido en la TV')")) await tv.click("Activar sonido en la TV");
  await tv.wait("document.querySelector('audio[loop]')?.currentTime > 0", "melodía en reproducción");
  if (surprise) {
    await host.call("Page.reload");
    await host.contains("Consulta 17");
    assert.equal(await host.run("document.body.innerText.includes('Solución 17')"),false);
  }
  await textAnswer("Solución 17");
  await host.wait(roundCard("Culturetas")+".querySelector('section')?.innerText.includes('Solución 17')", "respuesta bajo la prueba activa");
  await reveal("Solución 17");
  await activate("Publicidad encubierta");
  await plays("video");
  assert.equal(await tv.run("Boolean(document.querySelector('audio[loop]'))"),false);
  await mobile.input("form input","Anuncio");
  await mobile.click("Enviar respuesta");
  // Wait for the server receipt before reloading and replacing the TV.
  if (surprise) await host.contains("1 recibida");
  await tv.call("Page.reload");
  await plays("video");
  if (surprise) {
    await host.click("Desvincular TV");
    await tv.contains("Televisión desvinculada");
    await host.wait("!document.querySelector('a[href*=\"#pair=\"]')");
    tv = await pairTV();
    await plays("video");
  }
  if (surprise) await closeAnswers();
  await reveal("Anuncio");
  if (surprise) {
    await host.click("Aplicar puntuación");
    await host.contains("Puntos aplicados");
  }
  await activate("Pasito a pasito");
  await textAnswer("Ensayo sin acierto");
  await host.click("Siguiente pista");
  await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)", "pista visual privada");
  await textAnswer("Destino");
  await host.click("Mostrar solución");
  await host.click("Confirmar +3 puntos por acierto");
  await activate("La unión");
  for (let i=0;i<5;i++) {
    await mobile.wait("(()=>{const el=document.querySelectorAll('form select')[" + i + "];if(!el||el.matches(':disabled'))return false;el.value='" + (i+1) + "';el.dispatchEvent(new Event('change',{bubbles:true}));return true})()","pareja " + (i+1));
  }
  await mobile.click("Enviar respuesta");
  if (surprise) await closeAnswers();
  await host.click("Solución");
  await tv.wait("document.querySelector('main').dataset.tvRound==='solution'","solución de La unión");
  await tv.contains("Cinco");
  if (surprise) {
    await host.click("+1","[...document.querySelectorAll('section')].find(el=>el.querySelector('h2')?.textContent==='Respuestas recibidas')");
    await mobile.wait("document.querySelector('[aria-label=\"Clasificación\"]')?.innerText.includes('6 pt')","seis puntos tras la revisión manual");
  }
  await host.call("Page.reload");
  await host.contains("La unión");
  await host.wait("document.querySelector('[aria-labelledby=\"host-scoreboard-heading\"]')?.innerText.includes('"+(surprise ? 6 : 4)+" puntos')","puntos recuperados en Presentador");
  if (sequences) {
    await tv.run(`(() => {
      const tracked = new Map();
      const create = URL.createObjectURL.bind(URL);
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.createObjectURL = blob => { const url = create(blob); tracked.set(url,blob.size); return url; };
      URL.revokeObjectURL = url => { tracked.delete(url); return revoke(url); };
      window.qaMedia = () => ({ count:tracked.size, bytes:[...tracked.values()].reduce((sum,size)=>sum+size,0) });
      performance.clearResourceTimings();
    })()`);
    async function checkClips(title, letters) {
      await tv.run("performance.clearResourceTimings()");
      await mobile.run("performance.clearResourceTimings()");
      await activate(title);
      await host.call("Page.bringToFront");
      let peakBytes = 0;
      for (const [index, letter] of [...letters].entries()) {
        await tv.wait(`[...document.querySelectorAll('video')].some(el=>el.getAttribute('aria-label')==='Fragmento de vídeo ${letter}'&&el.readyState>=2&&el.currentSrc.startsWith('blob:'))`, title + " " + letter);
        const stats = await tv.run("window.qaMedia()");
        assert.equal(stats.count,1,"solo se retiene el clip actual");
        peakBytes = Math.max(peakBytes,stats.bytes);
        assert.equal(await tv.run(privateRequests + ".length"),index+1,"la TV solo descarga un clip por turno");
        if (surprise) {
          const libraryId = title === "Cinéfilos" ? 10 : 5;
          const refs = testAssets(libraryId);
          const projection = await stageData();
          assert.equal(projection.solution,undefined);
          assert.equal(projection.answerDeadline,undefined);
          for (const [field,ref] of refs) {
            assert.equal(JSON.stringify(projection).includes(ref),field.endsWith("."+letter));
            if (!field.endsWith("."+letter)) await checkAsset(ref,404);
          }
        }
        console.log(title + " · clip " + letter + " comprobado");
      }
      assert.equal(await mobile.run(privateRequests + ".length"),0,"el móvil no descarga clips");
      console.log(title + " · máximo de bytes en URL de objeto durante los clips:",peakBytes);
    }
    await checkClips("Cinéfilos","ABCDEFG");
    for (const [index,letter] of [..."ABCDEFG"].entries()) {
      await mobile.input(`form fieldset label:nth-of-type(${index+1}) input`,"Cinta "+letter);
    }
    await mobile.click("Enviar las siete respuestas");
    if (surprise) await closeAnswers();
    await reveal("Cinta G");
    if (surprise) {
      for (const letter of "ABCDEFG") await host.click(letter+" · Cinta "+letter+"Solución · Cinta "+letter);
      await host.click("Confirmar · 3 puntos");
      await host.contains("REVISADA");
    }
    await tv.wait("window.qaMedia().count===0","vídeos de Cinéfilos liberados");
    await checkClips("El orden de los factores","ABCDE");
    await tv.wait("[...document.querySelectorAll('video[aria-label^=\"Fragmento\"]')].filter(el=>el.currentSrc.startsWith('blob:')&&el.readyState>=2).length===5","mosaico de 5 clips");
    assert.equal((await tv.run("window.qaMedia()")).count,5);
    console.log("El orden de los factores · bytes en el mosaico:",(await tv.run("window.qaMedia()")).bytes);
    for (const [letter,moves] of [["E",4],["D",3],["C",2],["B",1]]) {
      for (let move=0; move<moves; move++) await mobile.click("Mover "+letter+" hacia arriba");
    }
    await mobile.click("Enviar respuesta");
    if (surprise) await closeAnswers();
    await reveal("2025");
    if (surprise) {
      await host.click("+1","[...document.querySelectorAll('section')].find(el=>el.querySelector('h2')?.textContent==='Respuestas recibidas')");
      await host.contains("REVISADA");
    }
    await tv.wait("window.qaMedia().count===0","vídeos del mosaico liberados");
  }
  const review = "[...document.querySelectorAll('section')].find(el=>el.querySelector('h2')?.textContent==='Respuestas recibidas')";
  const baseScore = (standard ? 38 : 6)+(sequences ? 4 : 0);
  async function checkSecretCode() {
    await activate("El código secreto");
    await mobile.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)");
    await mobile.input("form input", "0199");
    await mobile.click("Probar código");
    await mobile.contains("1 de 5 intentos enviados");
    const greenDigits = "[...document.querySelectorAll('[aria-label=\"Cifras comprobadas\"] [data-correct=true] strong')]";
    await mobile.wait(greenDigits + ".map(digit=>digit.textContent).join('')==='01'", "primeras cifras acertadas en verde");
    await mobile.input("form input", "9993");
    await mobile.click("Probar código");
    await mobile.contains("2 de 5 intentos enviados");
    await mobile.call("Page.reload");
    await mobile.wait(greenDigits + ".map(digit=>digit.textContent).join('')==='013'", "aciertos acumulados tras recargar");
    await secondMobile.input("form input","0123");
    await secondMobile.click("Probar código");
    await secondMobile.contains("1 de 5 intentos enviados");
    assert.equal(await host.run("document.body.innerText.includes('0123')"),false);
    await host.call("Page.reload");
    await host.contains("El código secreto");
    assert.equal(await host.run("document.body.innerText.includes('0123')"),false);
    await host.click("Respuestas",roundCard(activeRound));
    await host.click("Solución",roundCard(activeRound));
    await tv.wait("Boolean(document.querySelector('[aria-label=\"Código 0123\"]'))","código revelado con cero inicial");
    await host.click("Aplicar puntuación");
    await host.contains("Puntos aplicados");
    console.log("El código secreto conserva las cifras verdes al reintentar y recargar");
  }
  if (secretCode) await checkSecretCode();
  if (standard) {
    async function award(label) { await host.click(label,review); await host.contains("REVISADA"); }
    await activate("Tiene los ojos de la madre");
    await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)","imagen inicial de infancia");
    await textAnswer("Nombre 2");
    await reveal("Nombre 2");
    await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)","imagen de revelación");
    await award("+1");
    await activate("Emojio engañao");
    await tv.contains("🎈🐝");
    await textAnswer("Vuelo");
    await reveal("Vuelo");
    await award("+1");
    await activate("Reacción en cadena");
    await mobile.input('input[placeholder="Escribe una sola palabra..."]',"C");
    await mobile.click("Enviar respuesta");
    await closeAnswers();
    await reveal("C");
    await award("+1");

    await activate("Alto el lápiz");
    const wordInput = 'input[placeholder^="Palabra que empiece"]';
    for (const screen of [mobile,secondMobile]) {
      await screen.input(wordInput,"Ardilla");
      await screen.click("Enviar respuesta");
      await screen.contains("Respuesta enviada");
    }
    await host.click("Respuestas");
    await award("Válida · 1");

    for (const [title,id,points] of [["Esta se las tRAE",11,1],["De sentido común",12,3],["La peruanada",13,1]]) {
      await activate(title);
      await tv.contains("Consulta "+id);
      await textAnswer("Solución "+id);
      await reveal("Solución "+id);
      await award("+"+points);
    }
    await activate("Batidora musical");
    await plays("audio");
    await textAnswer("Tema 16","Escribe el nombre de la canción...");
    await reveal("Tema 16");
    await award("+1");

    await activate("GEOGUESSR");
    await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)");
    await mobile.wait("(()=>{const map=document.querySelector('[aria-label^=\"Mapa interactivo\"]');if(!map)return false;map.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return true})()");
    await mobile.click("Confirmar ubicación");
    await closeAnswers();
    await host.click("Solución",roundCard(activeRound));
    await host.click("Aplicar puntuación");
    await host.contains("Puntos aplicados");

    await activate("Uno arriba uno abajo");
    await mobile.input("form input","34");
    await mobile.click("Enviar respuesta");
    await closeAnswers();
    await reveal("33");
    await award("Válida · +2");
    await activate("El precio justo");
    await tv.wait("[...document.images].filter(img=>img.src.startsWith('blob:')&&img.naturalWidth>0).length===3");
    await mobile.input("form input","5");
    await mobile.click("Enviar respuesta");
    await closeAnswers();
    await host.click("Solución",roundCard(activeRound));
    await award("Ganador · +2");

    for (const title of ["Fake news","Among us"]) {
      await activate(title);
      await mobile.contains("Cuál");
      if (title === "Among us") await mobile.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)");
      await mobile.click("BDos");
      await mobile.click("Enviar opción");
      await closeAnswers();
      await host.click("Solución",roundCard(activeRound));
      await award("+1");
    }
    await activate("Adivina adivinanza");
    await tv.wait("[...document.images].some(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)");
    await textAnswer("Solución 26");
    await reveal("Solución 26");
    await award("+2");
    await activate("La vuelta al cole");
    await mobile.input("form input","81");
    await mobile.click("Enviar respuesta");
    await closeAnswers();
    await reveal("81");
    await award("+3");

    await activate("La conexión oculta");
    for (const [index,group] of ["a","b","c"].entries()) {
      for (let i=1;i<=4;i++) await mobile.click(group+i);
      await mobile.click("Formar grupo ("+index+"/3)");
    }
    await mobile.click("Enviar respuesta");
    await closeAnswers();
    await host.click("Solución",roundCard(activeRound));
    await host.click("Aplicar puntuación");
    await host.contains("Puntos aplicados");

    await checkSecretCode();
    await activate("¿Qué pasará?");
    const whatNext = Object.fromEntries(testAssets(8));
    await plays("video");
    assert.equal((await stageData()).content.stringValue,"");
    await checkAsset(whatNext.mediaUrl,404);
    assert.equal(await mobile.run("document.body.innerText.includes('Enviar opción')"),false);
    await host.click("Mostrar opciones A–D");
    await mobile.contains("Uno");
    await checkAsset(whatNext.whatNextPreviewUrl,404);
    await checkAsset(whatNext.mediaUrl,404);
    await mobile.click("AUno");
    await mobile.click("Enviar opción");
    await closeAnswers();
    await host.click("Solución",roundCard(activeRound));
    await award("+1");
    await host.click("Reproducir vídeo completo");
    await plays("video");
    await checkAsset(whatNext.mediaUrl,200);

    await activate("Mil ojos quiero");
    await plays("video");
    assert.equal((await stageData()).content.stringValue,"");
    assert.equal((await stageData()).answerDeadline,undefined);
    assert.equal(await mobile.run("document.body.innerText.includes('P1')"),false);
    await tv.wait("document.querySelector('video[src^=blob]')?.ended", "Fin de Mil ojos");
    await host.contains("Vídeo terminado · Mostrar preguntas");
    await host.click("Vídeo terminado · Mostrar preguntas");
    await mobile.contains("P1");
    assert.ok((await stageData()).answerDeadline);
    await checkAsset(testAssets(14)[0][1],404);
    await mobile.input('input[placeholder="Respuesta 1"]',"R1");
    await mobile.input('input[placeholder="Respuesta 2"]',"R2");
    await mobile.click("Enviar las dos respuestas");
    await closeAnswers();
    await host.click("Solución",roundCard(activeRound));
    await award("+2");

    await activate("Al pie de la letra");
    const song = Object.fromEntries(testAssets(18));
    await plays("audio");
    await checkAsset(song.completeSong,404);
    await textAnswer("Tema 18");
    await reveal("Tema 18");
    await award("+1");
    await checkAsset(song.completeSong,404);
    await host.click("Iniciar canción completa");
    await plays("audio");
    await checkAsset(song.completeSong,200);
    await activate("La palabreja");
    await tv.contains("ODRANEDOR");
    await textAnswer("ORDENAR");
    await reveal("ORDENADOR");
    await award("+1");

    await activate("Yo a ti te conozco");
    const silhouette = Object.fromEntries(testAssets(30));
    await tv.contains("Pista 1 · Silueta");
    await checkAsset(silhouette.silhouetteUrl,200);
    await checkAsset(silhouette.blurredUrl,404);
    await checkAsset(silhouette.solutionUrl,404);
    await textAnswer("Otro personaje");
    await host.click("Mostrar imagen borrosa");
    await tv.contains("Pista 2 · Imagen borrosa");
    await checkAsset(silhouette.silhouetteUrl,404);
    await checkAsset(silhouette.blurredUrl,200);
    await checkAsset(silhouette.solutionUrl,404);
    await textAnswer("Silueta");
    await reveal("Silueta");
    await checkAsset(silhouette.solutionUrl,200);
    await host.click("+1",review);
    await mobile.wait("document.querySelector('[aria-label=\"Clasificación\"]')?.innerText.includes('"+baseScore+" pt')");
    console.log("Respuestas y confirmación de puntos en las pruebas adicionales:",standardRounds.length);
  }
  if (catalogue || turns) {
    await activate("La lista");
    for (const [screen,word] of [[mobile,"Río"],[mobile,"Río"],[secondMobile,"Mar"]]) {
      await screen.input('input[placeholder="Añade una palabra de la temática..."]',word);
      await screen.click("+ Añadir palabra");
      await screen.wait("document.querySelector('input[placeholder^=\"Añade una palabra\"]')?.value===''");
    }
    await host.wait("document.body.innerText.includes('3 recibidas')");
    await host.click("Respuestas",roundCard(activeRound));
    await host.wait("("+review+")?.innerText.includes('3 respuestas')");
    while (await host.run("("+review+")?.innerText.match(/PENDIENTE/g)?.length")) {
      const pending = await host.run("("+review+")?.innerText.match(/PENDIENTE/g)?.length");
      await host.click("Válida",review);
      await host.wait("(("+review+")?.innerText.match(/PENDIENTE/g)?.length||0)<"+pending);
    }
    await host.click("Aplicar puntuación de La lista");
    await host.contains("Puntuación de La lista aplicada");
    // Ties pay both teams because the second copy of Río does not increase the count.
    await mobile.wait("document.querySelector('[aria-label=\"Clasificación\"]')?.innerText.includes('"+(baseScore+1)+" pt')");

    await activate("Top 10");
    await mobile.input('input[placeholder="Escribe un nombre…"]',"Item 0");
    await mobile.click("+ Añadir nombre");
    await mobile.contains("1/10 acertados");
    await secondMobile.contains("0/10 acertados");
    assert.equal(JSON.stringify(await stageData()).includes("Item 0"),false);
    assert.equal(await host.run("document.body.innerText.includes('Item 0')"),false);
    assert.equal(await tv.run("document.body.innerText.includes('Item 0')"),false);
    await mobile.call("Page.reload");
    await mobile.contains("1/10 acertados");
    await host.click("Respuestas",roundCard(activeRound));
    await host.click("Confirmar y publicar puntos");
    await host.contains("Puntos publicados");
    await reveal("Item 9");

    const names = [["A lo Picasso","Casa","Coche"],["Cine para sordos","Viaje","Tren"],["Tabú","Cuarzo turquesa","Delta violeta"]];
    for (const [title,first,second] of names) {
      await activate(title);
      for (const [screen,other,person,word] of [
        [mobile,secondMobile,"Capitana QA",first],[secondMobile,mobile,"Compañera QA",second],
      ]) {
        const card = roundCard(title);
        await host.wait("(()=>{const sel="+card+".querySelector('select');const opt=[...sel?.options??[]].find(o=>o.text==="+JSON.stringify(person)+");if(!opt)return false;sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
        await host.click("Empezar turno",card);
        await screen.contains(word);
        if (title === "Tabú") await other.contains(word);
        else assert.equal(await other.run("document.body.innerText.includes("+JSON.stringify(word)+")"),false);
        assert.equal(await tv.run("document.body.innerText.includes("+JSON.stringify(word)+")"),false);
        assert.equal(await host.run("document.body.innerText.includes("+JSON.stringify(word)+")"),false);
        const turn = (await stageData()).performance.mapValue.fields.turn.mapValue.fields.id.stringValue;
        const url = firebase+"/sessions/"+surpriseSession+"/performancePrompts/"+turn;
        if (screen === secondMobile && title !== "Tabú") assert.equal((await fetch(url,{headers:ownerHeaders})).status,403);
        if (title === "A lo Picasso") {
          const point = await screen.wait(`(() => {
            const board = document.querySelector('[aria-label="Pizarra para dibujar con el dedo"]');
            if (!board) return false;
            board.scrollIntoView({block:"center"});
            const rect = board.getBoundingClientRect();
            return {x:Math.round(rect.left+rect.width/3),y:Math.round(rect.top+rect.height/3)};
          })()`);
          await screen.call("Page.bringToFront");
          await screen.call("Input.dispatchMouseEvent",{type:"mousePressed",...point,button:"left",buttons:1,clickCount:1});
          await screen.call("Input.dispatchMouseEvent",{type:"mouseMoved",x:point.x+25,y:point.y+25,button:"left",buttons:1});
          await screen.call("Input.dispatchMouseEvent",{type:"mouseReleased",x:point.x+25,y:point.y+25,button:"left",clickCount:1});
          await tv.wait("Boolean(document.querySelector('[aria-label^=\"Dibujo en directo\"] path'))","trazo del móvil en TV");
        }
        if (turns && title !== "A lo Picasso") {
          if (title === "Tabú") await other.click("Marcar como errónea");
          else await screen.click("Pasar tarjeta");
          await host.contains("Tarjeta 2 de 3");
          await host.click("Validar acierto",card);
          await host.contains("Tarjeta 3 de 3");
          await screen.click("Pasar tarjeta");
        } else await host.click("Cerrar turno",card);
        await host.wait("!"+card+".innerText.includes('Cerrar turno')","turno cerrado");
        await screen.wait("!document.body.innerText.includes("+JSON.stringify(word)+")","consigna retirada del móvil");
      }
      await host.click("Respuestas",roundCard(title));
      await reveal(second);
      await host.click("Sumar 1 a Equipo QA");
    }

    await activate("La subasta");
    await host.click("Sortear primer turno");
    await host.contains("Turno de");
    const status = (await stageData()).advanced.mapValue.fields;
    const queue = status.auction.mapValue.fields.queue.arrayValue.values;
    if (queue[0].mapValue.fields.name.stringValue === "Rivales QA") {
      await secondMobile.input("form input", "2");
      await secondMobile.click("Confirmar puja");
    }
    await teammateMobile.contains("El anfitrión de tu equipo");
    await mobile.contains("¡Os toca pujar!");
    await secondMobile.wait("!document.querySelector('form input[type=number]')", "controles ocultos fuera de turno");
    await mobile.input("form input", "5");
    await mobile.click(queue[0].mapValue.fields.name.stringValue === "Rivales QA" ? "Subir puja" : "Confirmar puja");
    await secondMobile.click("Retirarse");
    await host.click("Empezar prueba",roundCard(activeRound));
    for (let hits = 0; hits < 5; hits++) await host.click(`Respuesta válida (${hits}/5)`);
    await host.click("Respuestas",roundCard(activeRound));
    await host.click("Solución",roundCard(activeRound));
    await host.click("Aplicar puntuación");
    await host.contains("Puntos aplicados");

    await activate("La patata caliente");
    await host.click("Arrancar la patata");
    await host.contains("Tiene la patata");
    const hiddenClock = firebase+"/sessions/"+surpriseSession+"/private/potato";
    assert.equal((await fetch(hiddenClock,{headers:ownerHeaders})).status,403);
    assert.equal(JSON.stringify(await stageData()).includes("endsAt"),false);
    await host.click("Respuesta válida · Pasar la patata");
    await host.call("Page.reload");
    await host.wait("document.body.innerText.includes('Le ha explotado')","vencimiento del reloj oculto",1050);
    await host.click("Respuestas",roundCard(activeRound));
    await host.click("Solución",roundCard(activeRound));
    await host.click("Aplicar puntuación");
    await host.contains("Puntos aplicados");
    console.log("Listas, turnos privados, subasta y reloj oculto comprobados:",turnRounds.length);
  }
  if (telephone) {
    await activate("Teléfono roto dibujado");
    const card = roundCard("Teléfono roto dibujado");
    for (const name of ["Capitana QA","Compañera QA","Suplente QA"]) await host.click(name, card);
    await host.click("Empezar cadena",card);
    await tv.wait("document.querySelector('audio[loop]')?.currentSrc.includes('telefono-roto-bucle.mp3')", "bucle de la prueba");
    await mobile.contains("Dibuja: Pulpo con paraguas");
    assert.equal(await tv.run("document.body.innerText.includes('Pulpo con paraguas')"), false);
    assert.equal(await secondMobile.run("document.body.innerText.includes('Pulpo con paraguas')"), false);
    async function draw(screen) {
      const point = await screen.wait(`(() => {
        const board = document.querySelector('[aria-label="Pizarra para el teléfono roto"]');
        if (!board) return false;
        board.scrollIntoView({block:"center"});
        const rect = board.getBoundingClientRect();
        return {x:Math.round(rect.left+rect.width/3),y:Math.round(rect.top+rect.height/3)};
      })()`);
      await screen.call("Page.bringToFront");
      await screen.call("Input.dispatchMouseEvent",{type:"mousePressed",...point,button:"left",buttons:1,clickCount:1});
      await screen.call("Input.dispatchMouseEvent",{type:"mouseMoved",x:point.x+25,y:point.y+25,button:"left",buttons:1});
      await screen.call("Input.dispatchMouseEvent",{type:"mouseReleased",x:point.x+25,y:point.y+25,button:"left",clickCount:1});
      await screen.click("Enviar dibujo");
    }
    await draw(mobile);
    await secondMobile.wait("Boolean(document.querySelector('[aria-label=\"Dibujo de la cadena\"] path'))", "recepción del dibujo");
    await secondMobile.input("form input","Medusa con sombrero");
    await secondMobile.click("Enviar interpretación");
    await teammateMobile.contains("Dibuja: Medusa con sombrero");
    await draw(teammateMobile);
    await host.click("Revelar cadena en TV",card);
    await tv.contains("Pulpo con paraguas");
    await tv.contains("Medusa con sombrero");
    await mobile.contains("Resultado final");
  }
  if (lastStanding) {
    await activate("El último en pie");
    const card = roundCard("El último en pie");
    await host.click("Empezar ronda",card);
    await host.contains("Respuesta esperada · Una manzana");
    const [, futureImage] = testAssets(39)[1];
    if (surprise) {
      await checkAsset(futureImage,404);
      assert.doesNotMatch(JSON.stringify(await stageData()),/Una manzana|Una estrella/);
    }
    await tv.contains("Equipo QA · Capitana QA");
    await mobile.contains("¡Te toca!");
    const first = await tv.wait("document.querySelector('img[alt=\"Imagen por adivinar\"]')?.naturalWidth > 0 && document.querySelector('img[alt=\"Imagen por adivinar\"]').src", "primera imagen");
    await host.click("Correcta",card);
    await host.contains("Respuesta esperada · Una estrella");
    if (surprise) {
      await checkAsset(futureImage,200);
      await checkAsset(testAssets(39)[0][1],404);
    }
    await secondMobile.contains("¡Te toca!");
    await tv.wait("document.querySelector('img[alt=\"Imagen por adivinar\"]')?.naturalWidth > 0 && document.querySelector('img[alt=\"Imagen por adivinar\"]').src !== "+JSON.stringify(first), "segunda imagen");
    await host.click("Incorrecta · −2 s",card);
    await tv.contains("Gana Equipo QA");
    await secondMobile.contains("Gana Equipo QA");
  }
  await host.click("Finalizar sesión");
  await tv.wait("/Equipo ganador|Empate en el primer puesto/.test(document.body.innerText)", "resultado final");
  await mobile.contains("Concurso terminado");
  await secondMobile.contains("Concurso terminado");
  console.log("Studio, Host, TV, QR visible, móvil, piloto, respuestas, puntuación, reconexión, multimedia y cierre comprobados");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const browserContextId of contexts) await send("Target.disposeBrowserContext",{browserContextId});
  process.exitCode ??= 0;
  // Cerrar la conexión permite que termine Node sin cerrar el perfil de depuración.
  process.exit(process.exitCode);
}
