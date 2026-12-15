import { ApiError, readBody, reply } from "../contest-generator/firebase-server";
import { authenticate, config } from "./oauth";
import { tools, invoke, record } from "./tools";
import { MediaToolError } from "./media-sources";

const current="2026-07-28";
const versions=[current,"2025-11-25","2025-06-18","2025-03-26"];
const serverInfo={name:"noshe-trivia-studio",version:"1.0.0"};
const capabilities={tools:{}};
const instructions="Usa studio_schema y studio_guide. En sorpresa no reproduzcas argumentos ni soluciones. El historial es privado. No certifiques revisiones que no has hecho.";
const errors:Record<number,string>={
  400:"invalid_arguments",404:"draft_not_found",409:"check_draft_revision",413:"payload_too_large",
  415:"file_unavailable_or_invalid",422:"check_editorial_evidence",429:"rate_limited",
};

const corsHeaders = "Content-Type,Authorization,MCP-Protocol-Version,Mcp-Method,Mcp-Name,Accept";

export function originAllowed(req:Request) {
  const origin=req.headers.get("origin");
  return origin===null || origin===config().issuer || origin==="https://chatgpt.com";
}

function withCors(response:Response,origin:string|null) {
  if (origin==="https://chatgpt.com") {
    response.headers.set("Access-Control-Allow-Origin",origin);
    response.headers.set("Access-Control-Expose-Headers","WWW-Authenticate");
  }
  return response;
}

export function preflight(req:Request) {
  try { config(); } catch { return new Response(null,{status:503}); }
  const origin=req.headers.get("origin");
  if (origin==="https://chatgpt.com") return new Response(null,{status:204,headers:{
    "Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST",
    "Access-Control-Allow-Headers":corsHeaders,"Access-Control-Max-Age":"86400","Cache-Control":"no-store"}});
  return new Response(null,{status:403});
}

export function challenge(status:number,scope:string) {
  const error=status===403?"insufficient_scope":"invalid_token";
  const response=reply({error},status);
  response.headers.set("WWW-Authenticate",'Bearer resource_metadata="'+config().issuer+'/.well-known/oauth-protected-resource/mcp", scope="'+scope+'", error="'+error+'", error_description="Link your Studio account with this permission."');
  return response;
}

export async function rpc(req:Request) {
  let id:string|number|null=null;
  const origin=req.headers.get("origin");
  const wrap=(r:Response)=>withCors(r,origin);
  const fail=(code:number,message:string,status=400,data?:unknown)=>wrap(reply({jsonrpc:"2.0",id,error:{code,message,data}},status));
  try {
    config();
    if (!originAllowed(req)) return fail(-32600,"Origin",403);
    const mediaType=req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (mediaType!=="application/json") {
      console.warn("[studio-mcp]",{status:415,check:mediaType?"post_content_type_unsupported":"post_content_type_missing"});
      return fail(-32600,"JSON",415);
    }
    const msg=await readBody(req,350000);
    if (!record(msg) || msg.jsonrpc!=="2.0" || typeof msg.method!=="string") return fail(-32600,"Invalid request");
    if (msg.id===undefined && msg.method.startsWith("notifications/")) return new Response(null,{status:202});
    if (typeof msg.id!=="string" && !Number.isSafeInteger(msg.id)) return fail(-32600,"Invalid id");
    id=msg.id as string|number;
    const params=msg.params??{};
    if (!record(params)) return fail(-32602,"Invalid params");
    const header=req.headers.get("mcp-protocol-version");
    const meta=record(params._meta)?params._meta:{};
    const protocol=meta["io.modelcontextprotocol/protocolVersion"];
    const modern=header===current || protocol!==undefined;
    if (header && !versions.includes(header)) return fail(-32022,"Unsupported protocol version",400,{requested:header,supported:versions});
    if (modern && (header!==current || protocol!==current || req.headers.get("mcp-method")!==msg.method ||
        (msg.method==="tools/call" && req.headers.get("mcp-name")!==params.name))) return fail(-32020,"HeaderMismatch");
    const ok=(value:object)=>wrap(reply({jsonrpc:"2.0",id,result:modern?{resultType:"complete",...value}:value}));
    if (msg.method==="server/discover" && modern) return ok({supportedVersions:versions,capabilities,instructions,
      _meta:{"io.modelcontextprotocol/serverInfo":serverInfo}});
    if (msg.method==="initialize" && !modern) return ok({serverInfo,capabilities,instructions,
      protocolVersion:versions.slice(1).find(v=>v===params.protocolVersion)??versions[1]});
    if (msg.method==="ping") return ok({});
    if (msg.method==="tools/list") return ok({tools});
    if (msg.method!=="tools/call") return fail(-32601,"Method not found",modern?404:200);
    const tool=tools.find(t=>t.name===params.name);
    if (!tool || !record(params.arguments??{})) return fail(-32602,"Invalid tool or arguments",200);
    const scope=tool.securitySchemes[0].scopes[0];
    const result=(data:unknown,isError=false)=>ok({content:[{type:"text",text:JSON.stringify(data)}],structuredContent:data,isError});
    try {
      const access=await authenticate(req,scope);
      const data=await invoke(tool,(params.arguments??{}) as Record<string,unknown>,access);
      return result(data,Array.isArray(data.issues) && data.issues.length>0);
    } catch (e) {
      if (e instanceof MediaToolError) return result({error:e.message},true);
      const status=e instanceof ApiError?e.status:503;
      if (status===401 || status===403) {
        const http=challenge(status,scope);
        const value=http.headers.get("WWW-Authenticate")!;
        const denied=ok({isError:true,content:[{type:"text",text:"Autoriza esta operación en Studio."}],
          _meta:{"mcp/www_authenticate":[value]}});
        denied.headers.set("WWW-Authenticate",value);
        return req.headers.has("authorization") ? wrap(new Response(denied.body,{status,headers:denied.headers})) : denied;
      }
      return result({error:errors[status]??"temporarily_unavailable"},true);
    }
  } catch(e) {
    if (e instanceof ApiError && e.status===400) return fail(-32700,"Parse error");
    return fail(-32603,"Request unavailable",e instanceof ApiError?e.status:503);
  }
}
