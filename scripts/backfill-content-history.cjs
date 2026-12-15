/* eslint-disable @typescript-eslint/no-require-imports -- Carga herramientas de mantenimiento locales en TypeScript. */
const path = require("node:path");
const fs = require("node:fs");
const Module = require("node:module");
const ts = require("typescript");

async function main() {
  const {values,positionals} = require("node:util").parseArgs({
    options:{owner:{type:"string"},apply:{type:"boolean"},project:{type:"string"}},
    allowPositionals:true,
  });
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (projectId !== "demo-noshe-generador" || values.project !== projectId ||
      process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8188") {
    throw new Error("Este ejecutable solo opera en Firestore Emulator con el proyecto ficticio.");
  }
  const resolveFilename = Module._resolveFilename;
  Module._resolveFilename = function (request, parent, ...options) {
    return resolveFilename.call(this,request.startsWith("@/") ? path.resolve(__dirname,"../src",request.slice(2)) : request,parent,...options);
  };
  Module._extensions[".ts"] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},fileName:filename,
  }).outputText,filename);
  const {initializeApp} = require("firebase-admin/app");
  const {getFirestore} = require("firebase-admin/firestore");
  const {backfillConventionalHistory} = require("../src/lib/history-backfill.ts");
  const db = getFirestore(initializeApp({projectId}));
  try {
    const result = await backfillConventionalHistory(db,{
      ownerId:values.owner,contestIds:positionals,apply:values.apply===true,
    });
    process.stdout.write(JSON.stringify(result)+"\n");
  } finally { await db.terminate(); }
}

main().catch(() => {
  process.stderr.write("No se pudo completar la incorporación. Comprueba proyecto ficticio, emulador, propietario e identificadores.\n");
  process.exitCode = 1;
});
