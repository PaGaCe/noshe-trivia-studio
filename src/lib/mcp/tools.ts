import { readFile } from "node:fs/promises";
import { ApiError } from "../contest-generator/firebase-server";
import { importCatalog } from "../import-catalog";
import { importSchema } from "../import-schema";
import { reserveDraft, getDraft, saveDraft } from "../import-drafts";
import { processAuthorizedImport } from "../import-service";
import { assertCurrentGrant, type ImportAccess } from "../import-access";
import { receiveFile } from "./media";
import { imageRecipeSchema, renderDraftImage } from "./media-image";
import { MediaToolError, receiveApprovedMedia, sourceHandles } from "./media-sources";

type ObjectMap=Record<string,unknown>;
export const record=(x:unknown):x is ObjectMap=>!!x && typeof x==="object" && !Array.isArray(x);
const string={type:"string"};
const obj={type:"object"};
const id={...string,pattern:"^[a-f0-9]{64}$",description:"ID opaco del borrador de esta conexión."};
const docs=["manual","creatividad","multimedia","adaptadores"];
const file={...obj,description:"Archivo adjunto seleccionado por ChatGPT mediante sus parámetros nativos de archivo.",
  properties:{download_url:{...string,description:"URL HTTPS temporal que entrega ChatGPT para el adjunto."},
    file_id:{...string,description:"Identificador nativo del mismo adjunto."},mime_type:string,file_name:string},
  required:["download_url","file_id"],additionalProperties:false};
const receipt={id:string,status:string,ready:{type:"boolean"},contestId:string,revision:string,
  issues:{type:"array",items:{...obj,properties:{code:string,testIndex:{type:"integer"}},required:["code"]}},
  checked:{type:"boolean"},testCount:{type:"integer"}};

function tool(name:string,description:string,permission:string,properties:ObjectMap={},write=false,output:ObjectMap=receipt,optional=["page"]) {
  const securitySchemes=[{type:"oauth2",scopes:["studio:"+permission]}];
  return {name,description,securitySchemes,
    inputSchema:{...obj,properties,required:Object.keys(properties).filter(k=>!optional.includes(k)),additionalProperties:false},
    outputSchema:{...obj,properties:output},
    annotations:{readOnlyHint:!write,destructiveHint:name==="studio_save",openWorldHint:name==="studio_file" || name==="studio_media_url",
      idempotentHint:!write || ["studio_reserve","studio_confirm"].includes(name)},
    _meta:{securitySchemes,...(name==="studio_file"?{"openai/fileParams":["file"]}:{})}};
}
export const tools=[
  tool("studio_catalog","Consulta las 38 mecánicas, sus valores y la piloto independiente.","read",{},false,
    {version:{type:"integer"},tests:{type:"array",items:obj},pilot:obj}),
  tool("studio_guide","Lee una página de la guía solicitada. Empieza por 1 y sigue nextPage hasta el final.","read",
    {document:{...string,enum:docs},page:{type:"integer",minimum:1}},false,{text:string,nextPage:{type:"integer"}}),
  tool("studio_schema","Obtén el contrato v1, límites y campos. Consulta también la guía adaptadores.","read",{},false,
    {schemaVersion:{type:"integer"},contest:obj,tests:{type:"array",items:obj},pilot:obj}),
  tool("studio_reserve","Reserva un borrador privado. Reutiliza el mismo requestId aleatorio al reintentar.","drafts",
    {requestId:{...string,pattern:"^[A-Za-z0-9_-]{16,128}$"}},true),
  tool("studio_file","Importa un archivo adjunto autorizado mediante la referencia de archivo que entrega ChatGPT. Usa esa referencia completa en file y devuelve un id para assets.","media",
    {id,file},true,{id:string,status:string,validated:{type:"boolean"}}),
  tool("studio_media_url","Incorpora imagen, audio o vídeo de una fuente aprobada en studio_schema. Usa el identificador de fuente o su URL HTTPS registrada. Devuelve un id opaco para assets.","media",
    {id,source:{...string,maxLength:8192}},true,{id:string,status:string,validated:{type:"boolean"}}),
  tool("studio_image","Compone o edita una imagen PNG en el borrador mediante una receta estructurada. Usa id de recursos aprobados para las imágenes de entrada. Devuelve un id opaco para assets.","media",
    {id,recipe:imageRecipeSchema},true,{id:string,status:string,validated:{type:"boolean"}}),
  tool("studio_save","Sustituye el manifiesto completo v1 del borrador. Consulta studio_schema. Los argumentos pueden ser visibles. No pegues el contenido en el chat.","drafts",
    {id,manifest:{...obj,properties:{schemaVersion:{type:"integer",enum:[1]},contest:obj,pilot:obj,tests:{type:"array",items:obj,minItems:1,maxItems:38}},
      required:["schemaVersion","contest","pilot","tests"],additionalProperties:false}},true),
  tool("studio_history","Comprueba el candidato validado y registra un informe privado. checked indica ejecución, nunca ausencia de coincidencias.","history",{id},true),
  tool("studio_validate","Valida el borrador y sus medios. Corrige issues y vuelve a validar antes de confirmar.","drafts",{id}),
  tool("studio_confirm","Confirma una revisión validada. En QA, technicalOnly permite importar como borrador con procedencia registrada e historial comprobado. Para revisión editorial usa sus evidencias.","confirm",
    {id,revision:string,technicalOnly:{type:"boolean",enum:[true]},editorialChecked:{type:"boolean",enum:[true]},evidence:{...obj,additionalProperties:{...obj,
      properties:{source:string,permission:string,transformation:string,playbackChecked:{type:"boolean",enum:[true]}},
      required:["source","permission","transformation","playbackChecked"],additionalProperties:false}}},true,receipt,
    ["technicalOnly","editorialChecked","evidence"]),
  tool("studio_status","Consulta el estado y el recibo de esta importación sin leer el contenido.","drafts",{id}),
];

async function guide(which:unknown,page:unknown=1) {
  if (!Number.isSafeInteger(page) || Number(page)<1) throw new ApiError(400,"page");
  let text:string;
  switch(which) {
    case "manual": text=await readFile(process.cwd()+"/TRIVIA_GENERATION_MANUAL.md","utf8"); break;
    case "creatividad": text=await readFile(process.cwd()+"/TRIVIA_CREATIVE_GUIDELINES.md","utf8"); break;
    case "multimedia": text=await readFile(process.cwd()+"/TRIVIA_MULTIMEDIA_PROTOCOL.md","utf8"); break;
    case "adaptadores": {
      const doc=await readFile(process.cwd()+"/TRIVIA_INTEGRATION_HANDOFF.md","utf8");
      const section=doc.match(/### Adaptadores y recursos[\s\S]*?(?=\r?\n## )/);
      if (!section) throw new ApiError(503,"guide");
      text=section[0]; break;
    }
    default: throw new ApiError(400,"document");
  }
  const lines=Array.from(text),start=(Number(page)-1)*6000;
  if (start>=lines.length) throw new ApiError(400,"page");
  return {text:lines.slice(start,start+6000).join(""),...(lines.length>start+6000?{nextPage:Number(page)+1}:{})};
}

export async function budget(access:ImportAccess,group:string,limit:number) {
  const ref=access.db.collection("mcpLimits").doc(access.actorId+"_"+group);
  await access.db.runTransaction(async tx=>{
    await assertCurrentGrant(access,tx);
    const previous=(await tx.get(ref)).data(), now=Date.now();
    const start=previous?.start??0;
    const reset=now-start>=60000;
    if (!reset && previous!.count>=limit) throw new ApiError(429,"rate_limited");
    tx.set(ref,{start:reset?now:start,count:reset?1:previous!.count+1});
  });
}

let activeMediaJobs=0;
async function mediaJob(run:()=>Promise<Response>) {
  if (activeMediaJobs>=2) throw new ApiError(429,"media_busy");
  activeMediaJobs++;
  try { return await run(); }
  finally { activeMediaJobs--; }
}

export async function invoke(tool:typeof tools[number],args:ObjectMap,access:ImportAccess) {
  const {name,inputSchema}=tool;
  if (Object.keys(args).some(k=>!Object.hasOwn(inputSchema.properties,k)) ||
      inputSchema.required.some(k=>!Object.hasOwn(args,k)) ||
      (Object.hasOwn(args,"id") && (typeof args.id!=="string" || !/^[a-f0-9]{64}$/.test(args.id)))) {
    if (name==="studio_file") console.warn("[studio-file]",{phase:"reference",check:"tool_arguments_invalid",status:400});
    throw new ApiError(400,"arguments");
  }
  const history=name==="studio_history";
  const mediaBudget=name==="studio_media_url" ? {group:"mediaUrls",limit:8}
    : name==="studio_image" ? {group:"mediaImages",limit:12} : null;
  await budget(access,history?"history":mediaBudget?.group??"calls",history?5:mediaBudget?.limit??120);
  if (name==="studio_guide") return guide(args.document,args.page);
  if (name==="studio_catalog") return (await importCatalog().json());
  if (name==="studio_schema") {
    const schema=await importSchema().json();
    schema.history={tool:"studio_history",results:"private"};
    let approvedSources:string[]|null;
    try { approvedSources=sourceHandles(); } catch(error) {
      if (!(error instanceof MediaToolError)) throw error;
      approvedSources=null;
    }
    schema.mediaIngest={urlTool:"studio_media_url",approvedSources,imageTool:"studio_image",imageRecipe:imageRecipeSchema,
      output:"id opaco para tests[].assets",workflow:["reserve","crear recursos","save","history","validate","confirm"]};
    return schema;
  }
  const id=args.id as string;
  const req=(body?:unknown)=>new Request("https://studio.invalid/?id="+id,
    body===undefined?{}:{method:"POST",body:JSON.stringify(body)});
  let response:Response;
  switch(name) {
    case "studio_reserve": response=await reserveDraft(req(args),access); break;
    case "studio_file":
      response=await receiveFile(access,id,args.file); break;
    case "studio_media_url":
      response=await mediaJob(()=>receiveApprovedMedia(access,id,args.source)); break;
    case "studio_image":
      response=await mediaJob(()=>renderDraftImage(access,id,args.recipe)); break;
    case "studio_save": response=await saveDraft(req(args.manifest),access); break;
    case "studio_status": response=await getDraft(req(),access); break;
    case "studio_history": case "studio_validate": case "studio_confirm":
      response=await processAuthorizedImport(req({revision:args.revision,editorialChecked:args.editorialChecked,
        evidence:args.evidence,technicalOnly:args.technicalOnly}),
        history?"history":name==="studio_confirm",access); break;
    default: throw new ApiError(400,"tool");
  }
  const data=await response.json();
  if (history && data.findings) {
    // The conversation must never become a membership oracle, even via error codes or counts.
    await access.db.runTransaction(async tx=>{
      await assertCurrentGrant(access,tx);
      tx.set(access.db.collection("mcpReviews").doc(id),{agentId:access.actorId,revision:data.revision,findings:data.findings});
    });
    data.checked=true;
  }
  if (data.status==="imported") {
    const contest=await access.db.collection("contests").doc(data.contestId).get();
    if (contest.get("ownerId")===access.ownerId) data.testCount=contest.get("testCount");
  }
  await assertCurrentGrant(access);
  return Object.fromEntries(["id","status","ready","contestId","testCount","validated","revision","issues","checked"]
    .filter(key=>data[key]!==undefined).map(key=>[key,data[key]]));
}
