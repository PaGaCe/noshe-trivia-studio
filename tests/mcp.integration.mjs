import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash,randomBytes,randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {setTimeout as pause} from "node:timers/promises";
import {initializeApp} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import {completeImport} from "./import-fixture.cjs";
import {inspectCard} from "./mcp-browser.mjs";

const origin="http://127.0.0.1:"+(process.env.STUDIO_MCP_TEST_PORT ?? "3188");
const resource=origin+"/mcp",client_id="studio-qa",redirect_uri="http://127.0.0.1:3190/callback";
if (process.env.STUDIO_MCP_ISSUER!==origin || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!=="demo-noshe-generador"
  || process.env.FIRESTORE_EMULATOR_HOST!=="127.0.0.1:8188" || process.env.FIREBASE_AUTH_EMULATOR_HOST!=="127.0.0.1:9198")
  throw Error("Ejecutar con node scripts/test-mcp.mjs");
const admin=getAuth(initializeApp({projectId:"demo-noshe-generador"}));
const auth=token=>({authorization:"Bearer "+token});
const secret=process.env.STUDIO_MCP_CLIENT_SECRET;
const rand=()=>randomBytes(32).toString("base64url");
const sha=s=>createHash("sha256").update(s);
async function account(anonymous=false) {
  const response=await fetch("http://127.0.0.1:9198/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key",{
    method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(anonymous?{returnSecureToken:true}:
      {email:randomUUID()+"@example.test",password:rand(),returnSecureToken:true})});
  assert.equal(response.status,200);
  return response.json();
}
async function googleAccount() {
  const sub=randomUUID();
  const postBody=new URLSearchParams({providerId:"google.com",
    id_token:JSON.stringify({sub,email:sub+"@example.test",email_verified:true})});
  const response=await fetch("http://127.0.0.1:9198/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-key",{
    method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({requestUri:origin,postBody:postBody.toString(),returnSecureToken:true})});
  assert.equal(response.status,200);
  const owner=await response.json();
  assert.equal((await admin.getUser(owner.localId)).tokensValidAfterTime,undefined);
  return owner;
}
const consent=(owner,query,action="approve")=>fetch(origin+"/oauth/consent",{method:"POST",
  headers:{origin,"content-type":"application/json",...auth(owner.idToken)},body:JSON.stringify({query,action})});
const token=(p,path="token")=>fetch(origin+"/oauth/"+path,{method:"POST",body:new URLSearchParams({client_id,client_secret:secret,...p})});
const all="studio:read studio:drafts studio:media studio:history studio:confirm offline_access";
async function authorize(owner,scope=all,basic=false) {
  const code_verifier=rand(),state=rand();
  const params={client_id,redirect_uri,resource,response_type:"code",code_challenge_method:"S256",
    code_challenge:sha(code_verifier).digest("base64url"),scope,state};
  const query=new URLSearchParams(params).toString();
  const denied=await consent(owner,query,"reject");
  assert.equal(denied.status,200);
  assert.equal(new URL((await denied.json()).redirect).searchParams.get("error"),"access_denied");
  for (const change of [{redirect_uri:redirect_uri+"/evil"},{resource:origin},{code_challenge_method:"plain"},{scope:"admin"}])
    assert.equal((await consent(owner,new URLSearchParams({...params,...change}).toString())).status,400);
  const approved=await consent(owner,query);
  assert.equal(approved.status,200);
  const url=new URL((await approved.json()).redirect);
  assert.ok(url.searchParams.get("state")===state && url.searchParams.get("iss")===origin);
  const grant={resource,redirect_uri,grant_type:"authorization_code",code:url.searchParams.get("code"),code_verifier};
  assert.equal((await token({...grant,client_secret:rand()})).status,401);
  assert.equal((await token({...grant,resource:origin})).status,400);
  assert.equal((await token({...grant,code_verifier:rand()})).status,400);
  const response=basic ? await fetch(origin+"/oauth/token",{method:"POST",
    headers:{authorization:"Basic "+Buffer.from(client_id+":"+secret).toString("base64")},
    body:new URLSearchParams(grant)}) : await token(grant);
  assert.equal(response.status,200);
  assert.equal((await token(grant)).status,400);
  return response.json();
}
async function rpc(method,params={},bearer,extra={}) {
  const id=randomUUID();
  const response=await fetch(resource,{method:"POST",headers:{"content-type":"application/json",
    accept:"application/json, text/event-stream",...(bearer?auth(bearer):{}),...extra},body:JSON.stringify({jsonrpc:"2.0",method,id,params})});
  const raw=await response.text();
  assert.ok(!/NEVER_SHOW|Consulta 17|Destino|Nombre 1|findings|possible_answer|exact_test|access_token|refresh_token|mcpTokens/.test(raw),"Proyección MCP");
  const parsed=JSON.parse(raw);
  if (response.ok) assert.equal(parsed.id,id);
  return {status:response.status,headers:response.headers,...parsed};
}
const request=(t,name,args={})=>rpc("tools/call",{name:"studio_"+name,arguments:args},t);
async function call(t,name,args={}) {
  const r=await request(t,name,args);
  assert.equal(r.status,200,name);
  assert.ok(r.result && !r.result.isError,name+" "+JSON.stringify(r.result?.structuredContent?.issues??r.result?.structuredContent?.error));
  return r.result.structuredContent;
}
const stored=(path,t)=>fetch("http://127.0.0.1:8188/v1/projects/demo-noshe-generador/databases/(default)/documents/"+path,{headers:auth(t)});

test("ChatGPT CIMD por túnel, cuenta Google emulada, PKCE y revocación",async()=>{
  const callback=randomUUID();
  const clientId="https://chatgpt.com/oauth/"+callback+"/client.json";
  const redirect="https://chatgpt.com/connector/oauth/"+callback;
  const owner=await googleAccount();
  const metadata=await (await fetch(origin+"/.well-known/oauth-authorization-server")).json();
  assert.equal(metadata.client_id_metadata_document_supported,true);
  assert.ok(metadata.token_endpoint_auth_methods_supported.includes("none"));
  assert.ok(!metadata.token_endpoint_auth_methods_supported.includes("private_key_jwt"));
  const verifier=rand()+".~";
  const params={client_id:clientId,redirect_uri:redirect,resource,response_type:"code",code_challenge_method:"S256",
    code_challenge:sha(verifier).digest("base64url"),scope:all,state:rand()};
  const inspect=await consent(owner,new URLSearchParams(params).toString(),"inspect");
  assert.deepEqual((await inspect.json()).scopes,all.split(" "));
  for (const bad of [{client_id:clientId+"?test=true"},{redirect_uri:redirect+"/"},{redirect_uri:redirect+"?x=1"}]) {
    assert.equal((await consent(owner,new URLSearchParams({...params,...bad}).toString())).status,400);
  }
  async function approve() {
    const response=await consent(owner,new URLSearchParams(params).toString());
    assert.equal(response.status,200);
    const url=new URL((await response.json()).redirect);
    assert.equal(url.origin+url.pathname,redirect);
    assert.equal(url.searchParams.get("iss"),origin);
    assert.ok(url.searchParams.get("state")===params.state);
    return url.searchParams.get("code");
  }
  const form=(fields,headers={},extra="")=>fetch(origin+"/oauth/token",{method:"POST",
    headers:{"content-type":"Application/X-WWW-Form-Urlencoded; charset=UTF-8",...headers},
    body:new URLSearchParams({client_id:clientId,...fields}).toString()+extra});
  async function rejects(response,status,error) {
    const result=await response;
    assert.equal(result.status,status);
    assert.deepEqual(await result.json(),{error});
  }
  const code=await approve();
  const other={code,code_verifier:verifier,grant_type:"authorization_code"};
  const grant={resource,redirect_uri:redirect,...other};
  await rejects(form({...other,redirect_uri:redirect}),400,"invalid_target");
  await rejects(form({...other,resource}),400,"invalid_grant");
  await rejects(form({...grant,redirect_uri:redirect+"/"}),400,"invalid_grant");
  await rejects(form({...grant,code_verifier:rand()}),400,"invalid_grant");
  await rejects(form({...grant,client_id:"https://chatgpt.com/oauth/client.json",
    redirect_uri:"https://chatgpt.com/connector_platform_oauth_redirect"}),400,"invalid_grant");
  await rejects(form({...grant,client_secret:"fake"}),401,"invalid_client");
  await rejects(form({...grant,client_assertion:"ignored-before-fix"}),401,"invalid_client");
  await rejects(form(grant,{authorization:"Basic "+Buffer.from(encodeURIComponent(clientId)+":").toString("base64")}),401,"invalid_client");
  await rejects(form(grant,{},"&resource=duplicate"),400,"invalid_request");
  await rejects(form(grant,{"content-type":"application/json"}),400,"invalid_request");
  const response=await form(grant);
  assert.equal(response.status,200);
  assert.match(response.headers.get("cache-control"),/no-store/);
  const issued=await response.json();
  assert.equal(issued.scope,all);
  assert.equal(issued.token_type,"Bearer");
  await rejects(form(grant),400,"invalid_grant");
  assert.equal((await call(issued.access_token,"catalog")).tests.length,37);
  const refresh={grant_type:"refresh_token",refresh_token:issued.refresh_token,resource};
  await rejects(form({...refresh,scope:all+" invalid"}),400,"invalid_scope");
  const renewed=await form({...refresh,scope:all.split(" ").reverse().join(" ")});
  assert.equal(renewed.status,200);
  const next=await renewed.json();
  assert.equal((await request(next.access_token,"catalog")).status,200);
  assert.equal((await consent(owner,"","disconnect")).status,200);
  assert.equal((await request(next.access_token,"catalog")).status,401);
  await rejects(form({...refresh,refresh_token:next.refresh_token}),400,"invalid_grant");

  const laterCode=await approve();
  // Firebase records revocation at whole-second precision.
  await pause(1100);
  await admin.revokeRefreshTokens(owner.localId);
  assert.ok((await admin.getUser(owner.localId)).tokensValidAfterTime);
  await rejects(form({...grant,code:laterCode}),400,"invalid_grant");
  assert.equal((await stored("mcpCodes/"+sha(laterCode).digest("hex"),"owner")).status,200);
});

test("Descubrimiento MCP, negociación, OAuth, renovación, revocación y separación de roles",async()=>{
  const sse=await fetch(resource,{headers:{accept:"text/event-stream"}});
  assert.equal(sse.status,405);
  assert.equal(sse.headers.get("allow"),"POST");
  assert.equal((await fetch(resource,{method:"POST"})).status,415);
  assert.equal((await fetch(resource,{method:"POST",body:"probe"})).status,415);
  for (const path of ["oauth-protected-resource/mcp","oauth-authorization-server"]) {
    const meta=await (await fetch(origin+"/.well-known/"+path)).json();
    assert.equal(meta.resource??meta.issuer,path.includes("protected")?resource:origin);
  }
  assert.equal((await rpc("initialize",{protocolVersion:"2025-11-25"})).result.protocolVersion,"2025-11-25");
  const version="2026-07-28";
  const meta={"io.modelcontextprotocol/protocolVersion":version,"io.modelcontextprotocol/clientInfo":{name:"qa",version:"1"},"io.modelcontextprotocol/clientCapabilities":{}};
  const headers={"MCP-Protocol-Version":version,"Mcp-Method":"server/discover"};
  assert.equal((await rpc("server/discover",{_meta:meta},null,headers)).result.resultType,"complete");
  assert.equal((await rpc("tools/list",{_meta:meta},null,headers)).status,400);
  assert.equal((await rpc("tools/list",{},null,{origin:"https://other.invalid"})).status,403);
  const {tools}=(await rpc("tools/list")).result;
  assert.equal(tools.length,12);
  assert.ok(tools.some(t=>t.name==="studio_media_url"));
  assert.ok(tools.some(t=>t.name==="studio_image"));
  assert.deepEqual(tools.find(t=>t.name==="studio_file")._meta["openai/fileParams"],["file"]);
  const missing=await request(null,"catalog");
  assert.equal(missing.status,200);
  assert.ok(missing.result.isError);
  assert.match(missing.result._meta["mcp/www_authenticate"][0],/error_description/);
  assert.match(missing.headers.get("www-authenticate"),/resource_metadata/);
  const owner=await account();
  assert.equal((await consent(await account(true),"")).status,403);
  const first=await authorize(owner,"studio:read offline_access");
  assert.equal((await request(first.access_token,"reserve",{requestId:randomUUID()})).status,403);
  for (const t of [rand(),first.refresh_token,owner.idToken]) assert.equal((await request(t,"catalog")).status,401);
  const renew={grant_type:"refresh_token",refresh_token:first.refresh_token,resource};
  const next=await (await token(renew)).json();
  assert.equal((await request(next.access_token,"catalog")).status,200);
  assert.equal((await request(first.access_token,"catalog")).status,401);
  assert.equal((await token(renew)).status,400);
  assert.equal((await request(next.access_token,"catalog")).status,401);
  const short=await authorize(owner,"studio:read");
  assert.ok(!short.refresh_token);
  const path="http://127.0.0.1:8188/v1/projects/demo-noshe-generador/databases/(default)/documents/mcpTokens/"+sha(short.access_token).digest("hex");
  const expired=await fetch(path+"?updateMask.fieldPaths=expiresAt",{method:"PATCH",headers:{...auth("owner"),"content-type":"application/json"},
    body:JSON.stringify({fields:{expiresAt:{timestampValue:"2001-01-01T00:00:00Z"}}})});
  assert.equal(expired.status,200);
  assert.equal((await request(short.access_token,"catalog")).status,401);
  const final=await authorize(owner,all,true);
  assert.equal((await token({token:final.access_token},"revoke")).status,200);
  assert.equal((await request(final.access_token,"catalog")).status,401);
  const limited=await authorize(owner);
  for (let i=0;i<5;i++) assert.equal((await request(limited.access_token,"history",{id:"0".repeat(64)})).result.structuredContent.error,"draft_not_found");
  assert.equal((await request(limited.access_token,"history",{id:"0".repeat(64)})).result.structuredContent.error,"rate_limited");
});

test("MCP por HTTP, piloto y seis pruebas, multimedia, historial ciego, Mis concursos y desconexión",async()=>{
  const owner=await account();
  const {access_token:t}=await authorize(owner);
  const {access_token:other}=await authorize(await account());
  const catalog=await call(t,"catalog");
  assert.equal(catalog.tests.length,37);
  for(const document of ["creatividad","manual","multimedia","adaptadores"]) assert.ok((await call(t,"guide",{document})).text);
  assert.equal((await call(t,"schema")).surpriseLibraryIds.length,37);
  const requestId=randomUUID();
  const {id}=await call(t,"reserve",{requestId});
  assert.equal((await call(t,"reserve",{requestId})).id,id);
  assert.equal((await request(other,"status",{id})).result.structuredContent.error,"draft_not_found");
  assert.equal((await fetch(origin+"/api/import/drafts?id="+id,{headers:auth(owner.idToken)})).status,404);
  assert.equal((await fetch(origin+"/api/import/drafts?id="+id,{headers:auth(t)})).status,401);
  assert.equal((await request(t,"file",{id,file:{download_url:"http://127.0.0.1:8188/NEVER_SHOW",file_id:"abc"}})).result.isError,true);
  const {manifest,assets}=completeImport(catalog.tests.map(x=>({...x,id:x.libraryId})));
  manifest.contest={name:"NEVER_SHOW",subtitle:"",surprise:true};
  manifest.pilot.question="NEVER_SHOW";
  manifest.tests=manifest.tests.filter(x=>[1,6,17,20,26,37].includes(x.libraryId));
  const evidence={};
  const image=async recipe=>{
    const asset=await call(t,"image",{id,recipe});
    assert.deepEqual(Object.keys(asset).sort(),["id","status","validated"]);
    assert.equal(asset.status,"uploaded");
    evidence[asset.id]={source:"Render local de QA",permission:"Ilustración original de QA",
      transformation:recipe.operation,playbackChecked:true};
    return asset.id;
  };
  const markRecipe={operation:"compose",width:240,height:160,background:"#efead0",layers:[
    {kind:"ellipse",x:60,y:20,width:120,height:120,color:"#184332"},
    {kind:"text",x:100,y:100,color:"#ffdf48",fontSize:42,text:"QA"},
  ]};
  const mark=await image(markRecipe);
  const hidden=await image({operation:"compose",width:240,height:160,background:"#efead0",layers:[
    {kind:"image",x:0,y:0,width:240,height:160,assetId:mark},
    {kind:"rect",x:100,y:60,width:90,height:50,color:"#184332"},
  ]});
  const coarse=await image({operation:"pixelate",assetId:mark,strength:22});
  const blurred=await image({operation:"blur",assetId:mark,strength:5});
  const cropped=await image({operation:"crop",assetId:mark,area:{x:50,y:0,width:140,height:140}});
  const mask=await image({operation:"compose",width:240,height:160,background:"#000000",layers:[
    {kind:"ellipse",x:60,y:20,width:120,height:120,color:"#ffffff"},
  ]});
  const silhouette=await image({operation:"silhouette",assetId:mark,maskId:mask});
  assert.equal(new Set([mark,hidden,coarse,blurred,cropped,silhouette]).size,6);
  assert.equal((await request(t,"image",{id,recipe:{operation:"compose",width:100,height:100,background:"#ffffff",
    layers:[{kind:"image",x:0,y:0,width:100,height:100,assetId:"https://example.test/a"}]}})).result.isError,true);
  assert.equal((await request(t,"media_url",{id,source:"https://127.0.0.1/a"})).result.isError,true);
  const rebus=await image({operation:"compose",width:320,height:140,background:"#efead0",layers:[
    {kind:"text",x:20,y:90,fontSize:56,text:"SOL +",color:"#184332"},
    {kind:"ellipse",x:230,y:32,width:80,height:80,color:"#ffdf48"},
  ]});
  const generatedFields={
    1:{logoMysteryImageUrl:hidden,logoSolutionImageUrl:mark},
    20:{"clues.1":coarse,"clues.2":blurred},
    26:{mediaUrl:rebus},
  };
  const pasito=manifest.tests.find(test=>test.libraryId===20);
  const clues=JSON.parse(pasito.content);
  clues.clues[2]={kind:"image",imageAlt:"Pista visual QA"};
  pasito.content=JSON.stringify(clues);
  pasito.assets["clues.2"]=blurred;
  let i=0;
  const gen=(filter,...args)=>execFileSync("ffmpeg",["-v","error","-f","lavfi","-i",filter,...args,"pipe:1"],
    {windowsHide:true,maxBuffer:5000000});
  for(const row of manifest.tests) for(const [field,key] of Object.entries(row.assets)) {
    const generatedId=generatedFields[row.libraryId]?.[field];
    if (generatedId) {row.assets[field]=generatedId;continue;}
    const {contentType:mime}=assets.get(key);
    const bytes=mime==="image/png"?gen("color=0x"+(100000+ ++i*4000).toString(16).padStart(6,"0")+":s=160x90","-frames:v","1","-c:v","png","-f","image2pipe"):
      mime==="audio/wav"?gen("sine=frequency=440:duration=40:sample_rate=16000","-f","wav"):
      gen("testsrc2=s=160x90:d=2","-c:v","libx264","-movflags","frag_keyframe+empty_moov","-f","mp4");
    const upload=(user,type)=>fetch(resource+"/media?id="+id,{method:"POST",headers:{...auth(user),"content-type":type},body:bytes});
    assert.equal((await upload(other,mime)).status,404);
    assert.equal((await upload(t,"text/plain")).status,415);
    const response=await upload(t,mime);
    assert.equal(response.status,201);
    const asset=await response.json();
    assert.equal(asset.id,sha(id+"\0"+sha(bytes).digest("hex")).digest("hex"));
    row.assets[field]=asset.id;
    evidence[asset.id]={source:"FFmpeg local",permission:"Sintético",transformation:"Generado",playbackChecked:true};
  }
  await call(t,"save",{id,manifest});
  assert.equal((await request(t,"history",{id,query:"NEVER_SHOW"})).result.isError,true);
  assert.equal((await call(t,"history",{id})).checked,true);
  const {revision,issues}=await call(t,"validate",{id});
  assert.deepEqual(issues,[]);
  const used=new Set(manifest.tests.flatMap(test=>Object.values(test.assets)));
  const approval={id,revision,editorialChecked:true,evidence:Object.fromEntries(Object.entries(evidence).filter(([key])=>used.has(key)))};
  assert.equal((await request(t,"confirm",{id,revision,technicalOnly:true})).result.isError,true);
  assert.equal((await request(t,"confirm",{...approval,revision:"old"})).result.isError,true);
  const receipt=await call(t,"confirm",approval);
  assert.equal(receipt.status,"imported");
  assert.equal(receipt.testCount,6);
  assert.equal(receipt.ready,false);
  assert.deepEqual(await call(t,"confirm",approval),receipt);
  assert.deepEqual(await call(t,"status",{id}),receipt);
  const card=await (await stored("contests/"+receipt.contestId,owner.idToken)).json();
  assert.ok(card.fields.surprise.booleanValue && !JSON.stringify(card).includes("NEVER_SHOW"));
  for (const path of ["surpriseContests/"+receipt.contestId,"mcpReviews/"+id,"mcpTokens/"+sha(t).digest("hex"),"importDrafts/"+id])
    assert.equal((await stored(path,owner.idToken)).status,403);
  const next=await call(t,"reserve",{requestId:randomUUID()});
  const knownOriginal=await call(t,"image",{id:next.id,recipe:markRecipe});
  const conventionalImage=await call(t,"image",{id:next.id,recipe:{operation:"crop",assetId:knownOriginal.id,
    area:{x:50,y:15,width:140,height:130}}});
  const publicSource=process.env.STUDIO_MCP_TEST_PUBLIC_SOURCE;
  const publicAsset=publicSource ? await call(t,"media_url",{id:next.id,source:publicSource}) : null;
  if (publicAsset) {
    assert.deepEqual(Object.keys(publicAsset).sort(),["id","status","validated"]);
    assert.equal(publicAsset.status,"uploaded");
  }
  const conventional={...manifest,contest:{name:"QA",subtitle:"",surprise:false},
    tests:manifest.tests.filter(x=>[17,26].includes(x.libraryId)).map(test=>test.libraryId===26?
      {...test,assets:{mediaUrl:conventionalImage.id}}:publicAsset ? {...test,assets:{mediaUrl:publicAsset.id}} : test)};
  await call(t,"save",{id:next.id,manifest:conventional});
  assert.equal((await call(t,"history",{id:next.id})).checked,true);
  const report=await (await stored("mcpReviews/"+next.id,"owner")).json();
  assert.match(JSON.stringify(report.fields.findings),/possible_resource/);
  const checked=await call(t,"validate",{id:next.id});
  const standard=await call(t,"confirm",{id:next.id,revision:checked.revision,technicalOnly:true});
  assert.equal(standard.status,"imported");
  assert.equal(standard.ready,false);
  const pilotQa=await call(t,"reserve",{requestId:randomUUID()});
  const art=await call(t,"image",{id:pilotQa.id,recipe:{operation:"compose",width:160,height:90,
    background:"#efead0",layers:[{kind:"ellipse",x:20,y:20,width:40,height:30,color:"#184332"}]}});
  const originalRebus=manifest.tests.find(test=>test.libraryId===26);
  await call(t,"save",{id:pilotQa.id,manifest:{...manifest,tests:[{...originalRebus,assets:{mediaUrl:art.id}}]}});
  const prepared=await call(t,"validate",{id:pilotQa.id});
  assert.deepEqual(prepared.issues,[]);
  const auto={id:pilotQa.id,revision:prepared.revision,technicalOnly:true};
  assert.equal((await request(t,"confirm",auto)).result.isError,true);
  await call(t,"history",{id:pilotQa.id});
  const confirmed=await call(t,"confirm",auto);
  assert.equal(confirmed.status,"imported");
  assert.equal(confirmed.ready,false);
  const autoCard=await (await stored("contests/"+confirmed.contestId,owner.idToken)).json();
  assert.equal(autoCard.fields.surprise.booleanValue,true);
  await inspectCard(owner,receipt.contestId,conventional.contest.name,origin);
  assert.equal((await request(t,"status",{id})).status,401);
});
