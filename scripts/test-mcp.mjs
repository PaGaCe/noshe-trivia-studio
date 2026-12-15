// Launches only a disposable local Next server. Start the three Firebase emulators first.
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as pause } from "node:timers/promises";
import { readFile,writeFile } from "node:fs/promises";
import { createServer } from "node:net";

const port=Number(process.env.STUDIO_MCP_TEST_PORT ?? 3188);
if (!Number.isInteger(port) || port<1024 || port>65535) throw Error("Puerto MCP de QA no válido");
const origin="http://127.0.0.1:"+port;
for (const port of [8188,9198,9298]) await fetch("http://127.0.0.1:"+port+"/",{signal:AbortSignal.timeout(3000)});
const probe=createServer().listen(port,"127.0.0.1");
await once(probe,"listening");
await new Promise((resolve,reject)=>probe.close(error=>error?reject(error):resolve()));
const env={...process.env,NODE_ENV:"development",NEXT_TELEMETRY_DISABLED:"1",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID:"demo-noshe-generador",NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:"demo-noshe-generador.appspot.com",
  NEXT_PUBLIC_FIREBASE_API_KEY:"fake-key",NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:"demo-noshe-generador.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:"123456",NEXT_PUBLIC_FIREBASE_APP_ID:"1:123456:web:demo-noshe",
  NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID:"",CONTEST_FIREBASE_CLIENT_EMAIL:"",CONTEST_FIREBASE_PRIVATE_KEY:"",
  FIRESTORE_EMULATOR_HOST:"127.0.0.1:8188",FIREBASE_AUTH_EMULATOR_HOST:"127.0.0.1:9198",FIREBASE_STORAGE_EMULATOR_HOST:"127.0.0.1:9298",
  NEXT_PUBLIC_CONTEST_USE_EMULATORS:"true",NEXT_PUBLIC_CONTEST_IMPORT_QA:"true",CONTEST_SURPRISE_QA:"true",
  STUDIO_MCP_ISSUER:origin,STUDIO_MCP_TUNNEL:"true",STUDIO_MCP_CLIENT_ID:"studio-qa",STUDIO_MCP_REDIRECT_URI:"http://127.0.0.1:3190/callback",
  STUDIO_MCP_CLIENT_SECRET:randomBytes(32).toString("base64url"),STUDIO_MCP_FILE_HOSTS:""};
const original=await readFile("tsconfig.json","utf8");
const next=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","--hostname","127.0.0.1","--port",String(port)],
  {env,windowsHide:true,stdio:["ignore","ignore","pipe"]});
next.stderr.resume();
try {
  for (let i=0;i<80;i++) {
    if (next.exitCode!==null) throw Error("Next no arrancó");
    const r=await fetch(origin+"/.well-known/oauth-authorization-server").catch(()=>null);
    if (r?.ok) break;
    if (i===79) throw Error("Descubrimiento no disponible en QA");
    await pause(250);
  }
  const tests=spawn(process.execPath,["--test","tests/mcp.integration.mjs"],{env,stdio:"inherit",windowsHide:true});
  const [code]=await once(tests,"exit");
  process.exitCode=code??1;
} finally {
  next.kill();
  // Undo only the two include paths Next adds for our temporary distDir.
  const current=JSON.parse(await readFile("tsconfig.json","utf8"));
  const baseline=JSON.parse(original);
  if (!baseline.include.some(p=>p.startsWith(".next/import-qa/"))) {
    current.include=current.include.filter(p=>![".next/import-qa/types/**/*.ts",".next/import-qa/dev/types/**/*.ts"].includes(p));
    if (JSON.stringify(current)===JSON.stringify(baseline)) await writeFile("tsconfig.json",original);
  }
}
