/* eslint-disable @typescript-eslint/no-require-imports -- El cargador de TypeScript de Node necesita CommonJS. */
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...options) {
  const resolved = request.startsWith("@/") ? path.join(root, "src", request.slice(2)) : request;
  return resolveFilename.call(this, resolved, parent, ...options);
};
Module._extensions[".ts"] = (module, filename) => {
  const source = require("node:fs").readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};
Module._extensions[".tsx"] = (module, filename) => {
  const source = require("node:fs").readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const { generateCatalogTest } = require("../src/lib/contest-generator/catalog-generators.ts");
const { initialTests } = require("../src/components/studio/data.ts");
const { hasCompleteLaUnionPairs, readLaUnionLabels, readLaUnionPairs } = require("../src/lib/domain.ts");
const { projectRound, roundContentError, roundDuration } = require("../src/lib/rounds.ts");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { LaUnionBoard } = require("../src/components/LaUnionBoard.tsx");
const { LaUnionInput } = require("../src/components/LaUnionInput.tsx");

test("La unión generada conserva los datos de su plantilla de Studio", () => {
  const template = initialTests.find(test => test.id === 19);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(19, "prueba-ficticia-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "matching");
    assert.equal(generated.points, template.points);
    assert.equal(generated.participationMode, "team");
    assert.deepEqual(Object.keys(readLaUnionLabels(generated.content).letters), ["A", "B", "C", "D", "E"]);
    assert.equal(hasCompleteLaUnionPairs(readLaUnionPairs(generated.solution)), true);
    assert.equal(roundContentError({
      mechanicId: "matching", content: generated.content, solution: generated.solution,
      mediaUrl: generated.mediaUrl || "", mediaType: generated.mediaType || "",
    }), "");
  }
});

test("La unión generada se presenta en TV y admite la entrada móvil original", () => {
  const generated = generateCatalogTest(19, "proyeccion-ficticia", "medium");
  const labels = readLaUnionLabels(generated.content);
  const pairs = readLaUnionPairs(generated.solution);
  const tv = renderToStaticMarkup(React.createElement(LaUnionBoard, { labels, panelStyle: {} }));
  const reveal = renderToStaticMarkup(React.createElement(LaUnionBoard, { labels, solution: pairs, panelStyle: {} }));
  const mobile = renderToStaticMarkup(React.createElement(LaUnionInput, { value: generated.solution, onChange() {} }));
  assert.match(tv, /Opciones para unir/);
  assert.doesNotMatch(tv, /Uniones correctas/);
  assert.match(reveal, /Uniones correctas/);
  assert.match(mobile, /Relaciona cada letra con un número/);
  for (const letter of ["A", "B", "C", "D", "E"]) {
    assert.ok(tv.includes(labels.letters[letter]));
    assert.ok(mobile.includes("Número para la letra " + letter));
  }
});

test("La vuelta al cole genera un problema de respuesta exacta", () => {
  const template = initialTests.find(test => test.id === 27);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(27, "prueba-ficticia-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "number");
    assert.equal(generated.duration, "2.5");
    assert.equal(generated.points, 1);
    assert.equal(roundContentError({
      mechanicId: "number", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
    assert.ok(Number.isInteger(Number(generated.solution)));
    assert.equal(roundDuration("number", generated.duration), 150_000);
    const round = { mechanicId: "number", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "" };
    assert.deepEqual(projectRound(round, "test", 0), { content: generated.content });
    assert.deepEqual(projectRound(round, "solution", 0), {
      content: generated.content, solution: generated.solution,
    });
  }
});

test("rechaza pruebas sin generador registrado", () => {
  assert.throws(() => generateCatalogTest(999, "ficticio", "easy"));
  assert.throws(() => generateCatalogTest(6, "ficticio", "easy"));
});
