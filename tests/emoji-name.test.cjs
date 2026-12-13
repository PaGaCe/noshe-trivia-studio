/* eslint-disable @typescript-eslint/no-require-imports -- El cargador de pruebas transforma TypeScript en CommonJS. */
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
const { isMovieEmojiTest } = require("../src/lib/domain.ts");
const { getPresentationScene } = require("../src/lib/presentation-scenes.ts");
const { initialTests, readMechanicTitle, readTestName } = require("../src/components/studio/data.ts");

test("el nombre nuevo y los concursos antiguos conservan la mecánica y presentación", () => {
  assert.equal(initialTests.find(test => test.id === 3).name, "Emojio engañao");
  assert.equal(readTestName("Adivina la película"), "Emojio engañao");
  assert.equal(readTestName("Mi prueba personalizada"), "Mi prueba personalizada");
  for (const name of ["Adivina la película", "Emojio engañao"]) {
    assert.equal(isMovieEmojiTest(name), true);
    assert.equal(getPresentationScene(name), "curtain");
    assert.equal(readMechanicTitle(name, name), "Emojio engañao");
  }
});
