import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { ApiError, readBody, reply, serverServices } from "../contest-generator/firebase-server";
import { assertCurrentGrant, type ImportAccess } from "../import-access";

export const scopes = ["studio:read","studio:drafts","studio:media","studio:history","studio:confirm","offline_access"];
const sha = (s:string) => createHash("sha256").update(s);
const hash = (s:string) => sha(s).digest("hex");
const random = () => randomBytes(32).toString("base64url");
class OAuthError extends ApiError {
  constructor(status:number, error:string, readonly check:string) { super(status,error); }
}
const deny = (status=400, error="invalid_request", check=error):never => {
  throw new OAuthError(status,error,check);
};
const ttl = 600;
const lifetime = 30*86400_000;

const cimdPattern = /^https:\/\/chatgpt\.com\/oauth\/([\w-]+\/)?client\.json$/;
const cimdRedirects: Record<string,string> = {
  "https://chatgpt.com/oauth/client.json": "https://chatgpt.com/connector_platform_oauth_redirect",
};

function isCimd(id: string | undefined) { return typeof id === "string" && cimdPattern.test(id); }
function cimdRedirect(id: string) {
  if (cimdRedirects[id]) return cimdRedirects[id];
  const match = id.match(/^https:\/\/chatgpt\.com\/oauth\/([\w-]+)\/client\.json$/);
  return match ? "https://chatgpt.com/connector/oauth/" + match[1] : null;
}

export function config() {
  const issuer = process.env.STUDIO_MCP_ISSUER ?? "";
  const client = process.env.STUDIO_MCP_CLIENT_ID ?? "";
  const secret = process.env.STUDIO_MCP_CLIENT_SECRET ?? "";
  const redirect = process.env.STUDIO_MCP_REDIRECT_URI ?? "";
  const demo = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === "demo-noshe-generador";
  const local = process.env.NODE_ENV !== "production" && demo
    && /^http:\/\/127\.0\.0\.1:\d+$/.test(issuer) && /^http:\/\/127\.0\.0\.1:\d+\/callback$/.test(redirect);
  const tunnel = process.env.NODE_ENV !== "production" && demo
    && process.env.STUDIO_MCP_TUNNEL === "true" && /^http:\/\/127\.0\.0\.1:\d+$/.test(issuer);
  if (!local && !tunnel && !/^https:\/\/[a-z0-9.-]+$/.test(issuer)) deny(503,"temporarily_unavailable");
  const hasFixed = /^[\w.-]{3,100}$/.test(client) && secret.length >= 32 &&
    (local || /^https:\/\/chatgpt\.com\/(connector_platform_oauth_redirect|connector\/oauth\/[\w-]+)$/.test(redirect));
  const cimd = tunnel || (!local && process.env.NODE_ENV === "production");
  if (!hasFixed && !cimd) deny(503,"temporarily_unavailable");
  return {issuer, client: hasFixed ? client : "", secret: hasFixed ? secret : "", redirect: hasFixed ? redirect : "", resource:issuer+"/mcp", hasFixed, cimd};
}

function resolveClient(clientId: string, redirectUri: string, c: ReturnType<typeof config>) {
  if (c.hasFixed && clientId === c.client) {
    if (redirectUri !== c.redirect) deny(400,"invalid_request","redirect_mismatch");
    return "fixed";
  }
  if (c.cimd && isCimd(clientId)) {
    if (redirectUri !== cimdRedirect(clientId)) deny(400,"invalid_request","redirect_mismatch");
    return "cimd";
  }
  return deny(400,"invalid_request","client_id");
}

export function metadata(resource:boolean) {
  try {
    const {issuer,resource:aud,cimd,hasFixed} = config();
    if (resource) return reply({resource:aud,authorization_servers:[issuer],scopes_supported:scopes,bearer_methods_supported:["header"]});
    const authMethods = [...(hasFixed ? ["client_secret_basic","client_secret_post"] : []),...(cimd ? ["none"] : [])];
    return reply({issuer,authorization_endpoint:issuer+"/oauth/authorize",token_endpoint:issuer+"/oauth/token",
      revocation_endpoint:issuer+"/oauth/revoke",response_types_supported:["code"],grant_types_supported:["authorization_code","refresh_token"],
      token_endpoint_auth_methods_supported:authMethods,
      revocation_endpoint_auth_methods_supported:authMethods,
      ...(cimd ? {client_id_metadata_document_supported:true} : {}),
      authorization_response_iss_parameter_supported:true,code_challenge_methods_supported:["S256"],scopes_supported:scopes});
  } catch { return reply({error:"temporarily_unavailable"},503); }
}
function parameters(raw:string) {
  const p = new URLSearchParams(raw);
  if (new Set(p.keys()).size !== p.size) deny(400,"invalid_request","duplicate_parameter");
  return Object.fromEntries(p);
}
function authorizeParams(raw:string) {
  const c = config(), p = parameters(raw);
  const clientType = resolveClient(p.client_id, p.redirect_uri, c);
  if (p.resource !== c.resource) deny(400,"invalid_request","resource_mismatch");
  if (p.response_type !== "code") deny(400,"unsupported_response_type");
  if (p.code_challenge_method !== "S256" || !/^[\w-]{43}$/.test(p.code_challenge ?? ""))
    deny(400,"invalid_request","pkce_challenge");
  if (!p.state || p.state.length > 2048) deny(400,"invalid_request","state");
  const requested = [...new Set((p.scope ?? "studio:read").split(" "))];
  if (!requested.every(s=>scopes.includes(s)) || requested.every(s=>s==="offline_access")) deny(400,"invalid_scope");
  return {p,requested,clientType,clientId:p.client_id,redirectUri:p.redirect_uri};
}
const actor = (uid:string,clientId:string) => "oauth_"+hash(JSON.stringify([config().issuer,clientId,uid]));
function errorResponse(e:unknown, endpoint:"consent"|"token"|"revoke") {
  const known = e instanceof OAuthError;
  const error = known ? e.message : "temporarily_unavailable";
  const status = known ? e.status : 503;
  // Only server-defined constants. Never log the exception or anything from the request.
  console.warn("[studio-oauth]",{endpoint,status,error,check:known ? e.check : "server_failure"});
  return reply({error},status);
}

export async function consent(req:Request) {
  try {
    const c = config();
    if (req.headers.get("origin") !== c.issuer || !req.headers.get("content-type")?.startsWith("application/json"))
      deny(403,"invalid_request","consent_origin_or_content_type");
    const data = await readBody(req,12000).catch(e=>{
      if (e instanceof ApiError) return deny(e.status,"invalid_request","consent_body");
      throw e;
    }) as {action:string;query:string};
    if (typeof data?.query !== "string") deny(400,"invalid_request","consent_query");
    if (data.action === "inspect") return reply({scopes:authorizeParams(data.query).requested});
    const {auth,db} = serverServices();
    const bearer = req.headers.get("authorization");
    if (!bearer?.startsWith("Bearer ")) return deny(401,"invalid_request","firebase_bearer");
    const user = await auth.verifyIdToken(bearer.slice(7),true).catch(()=>deny(401,"invalid_token"));
    if (user.firebase.sign_in_provider === "anonymous" || user.auth_time < Date.now()/1000-600 ||
        (await db.collection("importAgentGrants").doc(user.uid).get()).exists) deny(403,"recent_login_required");
    if (data.action === "disconnect") {
      const grants = db.collection("importAgentGrants").where("ownerId","==",user.uid);
      await db.runTransaction(async tx=>{
        for (const grant of (await tx.get(grants)).docs) {
          const row = grant.data();
          if (row.oauth === true && row.resource === c.resource && typeof row.client === "string" &&
              grant.id === actor(user.uid,row.client)) tx.update(grant.ref,{enabled:false,epoch:random()});
        }
      });
      return reply({disconnected:true});
    }
    const {p,requested,clientId,redirectUri} = authorizeParams(data.query);
    const agentId = actor(user.uid,clientId);
    const grant = db.collection("importAgentGrants").doc(agentId);
    const target = new URL(redirectUri);
    target.searchParams.set("iss",c.issuer);
    target.searchParams.set("state",p.state);
    if (data.action === "approve") {
      const code = random();
      const epoch = (await grant.get()).get("epoch") ?? "";
      await db.collection("mcpCodes").doc(hash(code)).create({
        epoch,agentId,ownerId:user.uid,authTime:user.auth_time,challenge:p.code_challenge,scopes:requested,
        client:clientId,resource:c.resource,redirect:redirectUri,expiresAt:Timestamp.fromMillis(Date.now()+90000),
      });
      target.searchParams.set("code",code);
    } else if (data.action === "reject") target.searchParams.set("error","access_denied");
    else deny(400,"invalid_request","consent_action");
    return reply({redirect:target.href});
  } catch(e) { return errorResponse(e,"consent"); }
}

async function clientForm(req:Request, c:ReturnType<typeof config>) {
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/x-www-form-urlencoded")
    deny(400,"invalid_request","form_content_type");
  const reader = req.body?.getReader();
  if (!reader) return deny(400,"invalid_request","form_missing");
  const chunks:Uint8Array[] = [];
  let size = 0;
  for (let item = await reader.read(); !item.done; item = await reader.read()) {
    if ((size+=item.value.length)>16384) { await reader.cancel(); return deny(400,"invalid_request","form_size"); }
    chunks.push(item.value);
  }
  const p = parameters(Buffer.concat(chunks).toString());
  if (p.client_assertion !== undefined || p.client_assertion_type !== undefined)
    deny(401,"invalid_client","client_assertion_unsupported");
  const header=req.headers.get("authorization");
  let secret = p.client_secret;
  if (header !== null) {
    const basic = /^Basic +([A-Za-z0-9+/]+={0,2})$/i.exec(header);
    if (!basic || secret !== undefined) return deny(401,"invalid_client","client_auth_method");
    const raw=Buffer.from(basic[1],"base64").toString(), split=raw.indexOf(":");
    if (split<0) deny(401,"invalid_client","client_basic_format");
    let id:string;
    try {
      id=decodeURIComponent(raw.slice(0,split).replace(/\+/g," "));
      secret=decodeURIComponent(raw.slice(split+1).replace(/\+/g," "));
    } catch { return deny(401,"invalid_client","client_basic_format"); }
    if (p.client_id && p.client_id!==id) deny(401,"invalid_client","client_id_mismatch");
    p.client_id=id;
  }
  if (c.hasFixed && p.client_id===c.client) {
    if (!secret || !timingSafeEqual(sha(secret).digest(),sha(c.secret).digest())) {
      deny(401,"invalid_client","client_secret");
    }
    return {p,redirect:c.redirect};
  }
  if (c.cimd && isCimd(p.client_id)) {
    if (header !== null || secret) deny(401,"invalid_client","public_client_auth");
    return {p,redirect:cimdRedirect(p.client_id)};
  }
  return deny(401,"invalid_client","client_id");
}

async function ownerFailure(ownerId:string,authTime:number) {
  const account=await serverServices().auth.getUser(ownerId).catch((e:unknown)=>{
    if (typeof e === "object" && e !== null && "code" in e && e.code === "auth/user-not-found") return null;
    return deny(503,"temporarily_unavailable","firebase_owner_lookup");
  });
  if (!account) return "owner_missing";
  if (account.disabled) return "owner_disabled";
  if (!Number.isSafeInteger(authTime) || authTime <= 0) return "owner_auth_time";
  const validAfter = account.tokensValidAfterTime;
  // Auth Emulator omits this field on new federated accounts until revocation.
  if (validAfter === undefined && process.env.NODE_ENV !== "production" &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === "demo-noshe-generador" &&
      process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9198") return null;
  const cutoff = Date.parse(validAfter ?? "");
  if (!Number.isFinite(cutoff)) return "owner_valid_after_missing";
  return authTime*1000 < cutoff ? "owner_session_revoked" : null;
}

export async function exchange(req:Request,revoke=false) {
  const endpoint = revoke ? "revoke" : "token";
  try {
    const c=config(), {p,redirect}=await clientForm(req,c);
    const clientId=p.client_id;
    const code=p.grant_type==="authorization_code";
    if (!revoke && !code && p.grant_type!=="refresh_token") deny(400,"unsupported_grant_type");
    if (!revoke && ((code || p.resource!==undefined) && p.resource!==c.resource))
      deny(400,"invalid_target",p.resource === undefined ? "resource_missing" : "resource_mismatch");
    if (!revoke && code && p.redirect_uri!==redirect)
      deny(400,"invalid_grant",p.redirect_uri === undefined ? "redirect_missing" : "redirect_mismatch");
    if (!revoke && code && !/^[A-Za-z0-9._~-]{43,128}$/.test(p.code_verifier??""))
      deny(400,"invalid_grant","pkce_verifier_format");
    const value=revoke?p.token:code?p.code:p.refresh_token;
    if (!value) deny(400,"invalid_request","grant_value_missing");
    const {db}=serverServices();
    const ref=db.collection(!revoke && code?"mcpCodes":"mcpTokens").doc(hash(value));
    const result=await db.runTransaction(async tx=>{
      const row=(await tx.get(ref)).data();
      const failure = !row ? (code ? "code_missing_or_consumed" : "token_unknown") :
        row.resource!==c.resource ? "grant_resource_mismatch" :
        row.client!==clientId ? "grant_client_mismatch" :
        row.expiresAt.toMillis()<=Date.now() ? (code ? "code_expired" : "token_expired") : null;
      if (failure || !row) {
        if (revoke) return null;
        return deny(400,"invalid_grant",failure ?? "grant_missing");
      }
      const grant=db.collection("importAgentGrants").doc(row.agentId);
      const current=(await tx.get(grant)).data();
      if (revoke) {
        if (current?.family===row.family) tx.update(grant,{enabled:false,epoch:random()});
        return null;
      }
      if (code) {
        if (row.redirect!==p.redirect_uri) deny(400,"invalid_grant","grant_redirect_mismatch");
        if (sha(p.code_verifier).digest("base64url")!==row.challenge) deny(400,"invalid_grant","pkce_verifier_mismatch");
        if ((current?.epoch??"")!==row.epoch) deny(400,"invalid_grant","grant_epoch_mismatch");
      } else {
        if (row.kind!=="refresh") deny(400,"invalid_grant","token_kind");
        if (!current?.enabled || current.family!==row.family) return deny(400,"invalid_grant","refresh_inactive");
        if (current.refreshHash!==ref.id) {
          tx.update(grant,{enabled:false,epoch:random()});
          return {replayed:true} as const;
        }
        if (p.scope) {
          const requested = new Set(p.scope.split(" "));
          const granted = new Set<string>(row.scopes);
          if (requested.size!==granted.size || [...requested].some(s=>!granted.has(s)))
            deny(400,"invalid_scope","refresh_scope_mismatch");
        }
      }
      const ownerCheck = await ownerFailure(row.ownerId,row.authTime);
      if (ownerCheck) deny(400,"invalid_grant",ownerCheck);
      if (code) tx.delete(ref);
      const access=random(), refresh=random(), now=Date.now();
      const until=code ? now+lifetime : row.expiresAt.toMillis();
      const accessUntil=Math.min(until,now+ttl*1000);
      const offline=row.scopes.includes("offline_access");
      const base={authTime:row.authTime,resource:c.resource,client:clientId,ownerId:row.ownerId,agentId:row.agentId,
        scopes:row.scopes,family:code?random():row.family};
      const expiresAt=Timestamp.fromMillis(until);
      tx.set(grant,{...base,oauth:true,enabled:true,expiresAt,epoch:code?random():current?.epoch,
        accessUntil,accessHash:hash(access),refreshHash:offline?hash(refresh):null});
      tx.create(db.collection("mcpTokens").doc(hash(access)),{...base,kind:"access",expiresAt:Timestamp.fromMillis(accessUntil)});
      if (offline) tx.create(db.collection("mcpTokens").doc(hash(refresh)),{...base,kind:"refresh",expiresAt});
      return {access_token:access,token_type:"Bearer",scope:row.scopes.join(" "),expires_in:Math.floor((accessUntil-now)/1000),
        ...(offline?{refresh_token:refresh}:{})};
    });
    if (revoke) return new Response(null,{status:200,headers:{"Cache-Control":"no-store"}});
    if (!result || "replayed" in result) return deny(400,"invalid_grant","refresh_replay");
    return reply(result);
  } catch(e) {
    const response = errorResponse(e,endpoint);
    if (response.status === 401 && /^Basic(?: |$)/i.test(req.headers.get("authorization") ?? ""))
      response.headers.set("WWW-Authenticate",'Basic realm="Studio OAuth"');
    return response;
  }
}

export async function authenticate(req:Request, scope:string):Promise<ImportAccess> {
  const c=config();
  const token=/^Bearer ([\w-]{43})$/i.exec(req.headers.get("authorization")??"")?.[1];
  if (!token) return deny(401);
  const services=serverServices();
  const oauthHash=hash(token);
  const row=(await services.db.collection("mcpTokens").doc(oauthHash).get()).data();
  if (!row || row.kind!=="access" || row.resource!==c.resource ||
      row.expiresAt.toMillis()<=Date.now() || row.agentId!==actor(row.ownerId,row.client) || await ownerFailure(row.ownerId,row.authTime)) return deny(401);
  const clientId = row.client;
  if (c.hasFixed && clientId===c.client) { /* pre-configured client */ }
  else if (c.cimd && isCimd(clientId)) { /* CIMD client */ }
  else return deny(401);
  const access={...services,ownerId:row.ownerId,uid:row.agentId,actorId:row.agentId,anonymous:false,delegated:true,oauthHash};
  await assertCurrentGrant(access).catch(()=>deny(401));
  if (!row.scopes.includes(scope)) deny(403,"insufficient_scope");
  return access;
}
