import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {setTimeout as pause} from "node:timers/promises";

// Only the isolated emulator account is seeded, as in import-browser.integration.mjs.
export async function inspectCard(account,contestId,conventionalName,origin) {
  const profile=await mkdtemp(join(tmpdir(),"noshe-mcp-qa-"));
  const chrome=spawn(process.env.CHROME_BIN || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    ["--user-data-dir="+profile,"--headless=new","--disable-background-networking","--no-first-run",
      "--disable-sync","--no-default-browser-check","--remote-debugging-pipe","about:blank"],
    {windowsHide:true,stdio:["ignore","ignore","ignore","pipe","pipe"],env:{...process.env,STUDIO_MCP_CLIENT_SECRET:""}});
  let id=0,buffer="";
  const pending=new Map();
  chrome.stdio[4].setEncoding("utf8").on("data",chunk=>{
    const messages=(buffer+chunk).split("\0");
    buffer=messages.pop();
    for (const msg of messages) {
      const row=JSON.parse(msg);
      pending.get(row.id)?.(row);
      pending.delete(row.id);
    }
  });
  const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
    const task=++id;
    const timeout=setTimeout(()=>reject(Error("CDP "+method)),15000);
    pending.set(task,row=>{clearTimeout(timeout);if (row.error) reject(Error(method));else resolve(row.result);});
    chrome.stdio[3].write(JSON.stringify({id:task,method,params,sessionId})+"\0");
  });
  try {
    async function tab(url,browserContextId) {
      const {targetId}=await send("Target.createTarget",{url:"about:blank",browserContextId});
      const {sessionId}=await send("Target.attachToTarget",{targetId,flatten:true});
      const call=(method,params)=>send(method,params,sessionId);
      const run=async expression=>(await call("Runtime.evaluate",{expression,returnByValue:true})).result.value;
      async function wait(expression,label) {
        for(let i=0;i<200;i++) {
          const value=await run(expression).catch(()=>false);
          if (value) return value;
          await pause(200);
        }
        throw Error(label);
      }
      const contains=text=>wait("document.body.innerText.includes("+JSON.stringify(text)+")",text);
      const click=name=>wait("(()=>{const el=[...document.querySelectorAll('button,a')].find(e=>!e.disabled&&e.getClientRects().length&&(e.textContent.trim()==="+JSON.stringify(name)+"||e.getAttribute('aria-label')==="+JSON.stringify(name)+")); if(!el)return false;el.click();return true})()",name);
      async function input(selector,value) {
        await call("Page.bringToFront");
        await wait(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});
          if(!el||el.disabled||!el.getClientRects().length)return false;el.focus();el.select();return true})()`,selector);
        await call("Input.insertText",{text:value});
      }
      await call("Page.navigate",{url});
      return {call,run,wait,contains,click,input};
    }
    const studio=await tab(origin+"/");
    await studio.contains("Entrar con Google");
    const user={uid:account.localId,email:account.email,emailVerified:false,isAnonymous:false,providerData:[],
      stsTokenManager:{refreshToken:account.refreshToken,accessToken:account.idToken,expirationTime:Date.now()+3500000},
      createdAt:String(Date.now()),lastLoginAt:String(Date.now()),apiKey:"fake-key",appName:"[DEFAULT]"};
    await studio.run("localStorage.setItem('firebase:authUser:fake-key:[DEFAULT]',"+JSON.stringify(JSON.stringify(user))+")");
    await studio.call("Page.reload");
    await studio.contains("6 pruebas");
    await studio.click("Mis concursos");
    await studio.click("Abrir concurso Concurso sorpresa · "+contestId.slice(-5));
    await studio.contains("Las preguntas se descubren");
    assert.equal(await studio.run("/NEVER_SHOW|Consulta 17|Destino|Nombre 1|Clonar concurso/.test(document.body.innerText)"),false);
    await studio.click("Abrir sesión");
    const link=await studio.wait("document.querySelector('a[href^=\"/host?session=\"]')?.href","enlace al Presentador");
    const host=await tab(link);
    await host.click("Vincular TV");
    const pair=await host.wait("document.querySelector('a[href*=\"#pair=\"]')?.href","enlace para la TV");
    const tv=await tab(pair);
    const qr="document.querySelector('a[aria-label=\"Abrir el acceso del código QR\"]')?.href";
    const join=await tv.wait(qr,"QR de TV en el mismo perfil que Presentador");
    const uidExpression="JSON.parse(sessionStorage.getItem('firebase:authUser:fake-key:noshe-tv'))?.uid";
    const screen=await tv.run(uidExpression);
    assert.ok(screen && screen!==account.localId,"la TV usa un UID distinto");
    assert.equal(await tv.run("location.hash"),"");
    await tv.call("Page.reload");
    await tv.wait(qr,"la TV recupera la vinculación al recargar");
    assert.equal(await tv.run(uidExpression),screen);

    async function joinRoom(url,team) {
      const {browserContextId}=await send("Target.createBrowserContext");
      const player=await tab(url,browserContextId);
      await player.wait("document.querySelector('input[placeholder=\"000000\"]')?.value.length===6","código de participantes");
      await player.input('input[placeholder="Ej. Pablo"]',"Participante QA");
      await player.input('input[placeholder="Ej. Los Trivialistas"]',team);
      await player.click("Unirme a la sesión");
      await player.contains("Tu equipo");
      return player;
    }
    const player=await joinRoom(join,"Equipo MCP QA");
    await host.contains("Equipo MCP QA");
    for (const page of [host,tv,player]) assert.equal(await page.run("/NEVER_SHOW|Consulta 17|Destino|Nombre 1/.test(document.body.innerText)"),false);
    await player.wait(`(()=>{const s=[...document.querySelectorAll('select')].find(e=>[...e.options].some(o=>o.text==='Participante QA'));
      if(!s)return false;s.value=[...s.options].find(o=>o.text==='Participante QA').value;
      s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`,"selección de anfitrión");
    await player.click("Confirmar anfitrión");
    await player.contains("Tú enviarás las respuestas");
    await host.click("Mostrar bienvenida en TV");
    await host.click("Mostrar normas en TV");
    await host.click("Empezar pregunta piloto");
    await host.click("Respuestas");
    await host.click("Solución");
    await host.click("Empezar pruebas");
    await tv.contains("Tu logo me suena");
    const loadedImage="[...document.images].find(img=>img.src.startsWith('blob:')&&img.naturalWidth>0)?.src";
    assert.ok(!await tv.run(loadedImage));
    await host.click("Prueba");
    const mystery=await tv.wait(loadedImage,"logo generado proyectado durante la pregunta");
    await host.click("Respuestas");
    await host.click("Solución");
    await tv.wait(`(()=>{const src=${loadedImage};return src && src!==${JSON.stringify(mystery)}})()`,"imagen distinta en la solución");
    await host.click("Desvincular TV");
    await tv.contains("Televisión desvinculada");
    await host.click("Vincular TV");
    const replacement=await host.wait(`(()=>{const link=document.querySelector('a[href*="#pair="]')?.href;
      return link!==${JSON.stringify(pair)}&&link})()`,"enlace renovado");
    const remote=await tab(replacement,(await send("Target.createBrowserContext")).browserContextId);
    await remote.wait(loadedImage,"TV en perfil aparte con la proyección vigente");

    await studio.call("Page.bringToFront");
    await studio.click("Mis concursos");
    await studio.click("Abrir concurso "+conventionalName);
    await studio.click("Abrir sesión");
    const conventionalLink=await studio.wait("document.querySelector('a[href^=\"/host?session=\"]')?.href","Presentador convencional");
    const conventionalHost=await tab(conventionalLink);
    await conventionalHost.contains("Finalizar sesión");
    const conventionalTv=await tab(conventionalLink.replace("/host?","/tv?"));
    await joinRoom(await conventionalTv.wait(qr,"QR convencional"),"Equipo convencional QA");

    await studio.call("Page.navigate",{url:origin+"/oauth/authorize"});
    await studio.click("Revocar acceso de ChatGPT");
    await studio.contains("Acceso revocado");
    await studio.run("localStorage.clear()");
  } finally { chrome.kill(); }
}
