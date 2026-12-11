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

test("Fake news genera cuatro opciones con solución A–D", () => {
  const template = initialTests.find(test => test.id === 24);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(24, "fake-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "multiple_choice");
    assert.equal(roundContentError({
      mechanicId: "multiple_choice", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
    assert.ok(["A", "B", "C", "D"].includes(generated.solution));
    const projected = projectRound({ mechanicId: "multiple_choice", content: generated.content, solution: generated.solution, mediaUrl: "", mediaType: "" }, "test", 0);
    assert.ok(projected.content);
  }
});

test("Among us genera cuatro opciones con solución A–D", () => {
  const template = initialTests.find(test => test.id === 25);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(25, "among-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "multiple_choice");
    assert.equal(roundContentError({
      mechanicId: "multiple_choice", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
  }
});

test("Adivina adivinanza genera un acertijo con solución", () => {
  const template = initialTests.find(test => test.id === 26);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(26, "riddle-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "riddle");
    assert.equal(roundContentError({
      mechanicId: "riddle", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
    assert.ok(generated.content.trim());
    assert.ok(generated.solution.trim());
  }
});

test("El código secreto genera cuatro pistas y un código de cuatro dígitos", () => {
  const { readCodeClues } = require("../src/lib/advanced-rounds.ts");
  const template = initialTests.find(test => test.id === 36);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(36, "code-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "secret_code");
    assert.match(generated.solution, /^\d{4}$/);
    const clues = readCodeClues(generated.content);
    assert.equal(clues.length, 4);
    assert.ok(clues.every(clue => clue.text.trim()));
    assert.equal(roundContentError({
      mechanicId: "secret_code", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
  }
});

test("Top 10 genera una lista de diez respuestas", () => {
  const { readTopTen } = require("../src/lib/rounds.ts");
  const template = initialTests.find(test => test.id === 31);
  const generated = generateCatalogTest(31, "top10-medio", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.equal(generated.mechanicId, "top_ten");
  const list = readTopTen(generated.solution);
  assert.equal(list.length, 10);
  assert.ok(generated.content.trim());
  assert.equal(roundContentError({
    mechanicId: "top_ten", content: generated.content, solution: generated.solution,
    mediaUrl: "", mediaType: "",
  }), "");
});

test("La conexión oculta genera cuatro grupos de cuatro", () => {
  const { connectionGroups, connectionBoard } = require("../src/lib/advanced-rounds.ts");
  const template = initialTests.find(test => test.id === 35);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(35, "conn-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "connections");
    const groups = connectionGroups(generated.solution);
    assert.equal(groups.length, 4);
    assert.ok(groups.every(g => g.words.length === 4));
    const board = connectionBoard(generated.solution);
    assert.equal(board.length, 16);
    assert.equal(new Set(board.map(w => w.word.toLowerCase())).size, 16);
    assert.equal(roundContentError({
      mechanicId: "connections", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
  }
});

test("Yo a ti te conozco genera silueta, imagen borrosa y solución", () => {
  const { readSilhouette } = require("../src/lib/rounds.ts");
  const template = initialTests.find(test => test.id === 30);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(30, "silueta-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.equal(generated.mechanicId, "silhouette");
    assert.ok(generated.solution.trim());
    const images = readSilhouette(generated.content);
    assert.ok(images.silhouetteUrl, "Falta la silueta");
    assert.ok(images.blurredUrl, "Falta la imagen borrosa");
    assert.ok(images.solutionUrl, "Falta la imagen de solución");
    assert.equal(roundContentError({
      mechanicId: "silhouette", content: generated.content, solution: generated.solution,
      mediaUrl: "", mediaType: "",
    }), "");
    const projected = projectRound({ mechanicId: "silhouette", content: generated.content, solution: generated.solution, mediaUrl: "", mediaType: "" }, "test", 0);
    assert.equal(projected.mediaUrl, images.silhouetteUrl);
    const blurred = projectRound({ mechanicId: "silhouette", content: generated.content, solution: generated.solution, mediaUrl: "", mediaType: "" }, "test", 1);
    assert.equal(blurred.mediaUrl, images.blurredUrl);
    const reveal = projectRound({ mechanicId: "silhouette", content: generated.content, solution: generated.solution, mediaUrl: "", mediaType: "" }, "solution", 0);
    assert.equal(reveal.mediaUrl, images.solutionUrl);
  }
});

test("Culturetas genera una pregunta con respuesta", () => {
  const template = initialTests.find(test => test.id === 17);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(17, "cult-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim());
    assert.ok(generated.solution.trim());
  }
});

test("De sentido común genera una pregunta de lógica", () => {
  const template = initialTests.find(test => test.id === 12);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(12, "logica-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim());
    assert.ok(generated.solution.trim());
  }
});

test("Tabú genera tarjetas con palabra y prohibidas", () => {
  const { readTabooCard, readPrompts } = require("../src/lib/rounds.ts");
  const template = initialTests.find(test => test.id === 32);
  const generated = generateCatalogTest(32, "tabu-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.equal(generated.mechanicId, "taboo");
  const prompts = readPrompts(generated.content);
  assert.ok(prompts.length >= 6, "Debería generar al menos 6 tarjetas");
  for (const line of prompts) {
    const card = readTabooCard(line);
    assert.ok(card.word, "Falta la palabra en la tarjeta");
    assert.ok(card.forbidden.length >= 1, "Faltan palabras prohibidas");
  }
  assert.equal(roundContentError({
    mechanicId: "taboo", content: generated.content, solution: generated.solution,
    mediaUrl: "", mediaType: "",
  }), "");
});

test("La subasta genera una categoría", () => {
  const template = initialTests.find(test => test.id === 33);
  const generated = generateCatalogTest(33, "subasta-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.equal(generated.mechanicId, "auction");
  assert.ok(generated.content.trim());
  assert.equal(roundContentError({
    mechanicId: "auction", content: generated.content, solution: generated.solution,
    mediaUrl: "", mediaType: "",
  }), "");
});

test("La patata caliente genera una categoría", () => {
  const template = initialTests.find(test => test.id === 34);
  const generated = generateCatalogTest(34, "patata-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.equal(generated.mechanicId, "hot_potato");
  assert.ok(generated.content.trim());
  assert.equal(roundContentError({
    mechanicId: "hot_potato", content: generated.content, solution: generated.solution,
    mediaUrl: "", mediaType: "",
  }), "");
});

test("Uno arriba uno abajo genera una pregunta numérica", () => {
  const { readExactNumber } = require("../src/lib/rounds.ts");
  const template = initialTests.find(test => test.id === 22);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(22, "uno-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim());
    assert.ok(readExactNumber(generated.solution) !== null);
  }
});

test("Alto el lápiz genera letra y categoría", () => {
  const { readAltoElLapizPrompt, ALTO_EL_LAPIZ_LETTERS } = require("../src/lib/domain.ts");
  const template = initialTests.find(test => test.id === 7);
  const generated = generateCatalogTest(7, "alto-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  const prompt = readAltoElLapizPrompt(generated.content);
  assert.ok(ALTO_EL_LAPIZ_LETTERS.includes(prompt.letter));
  assert.ok(prompt.theme.trim());
});

test("La lista genera una categoría", () => {
  const template = initialTests.find(test => test.id === 15);
  const generated = generateCatalogTest(15, "lista-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.ok(generated.content.trim());
});

test("A lo Picasso genera consignas de dibujo", () => {
  const { readPrompts } = require("../src/lib/rounds.ts");
  const template = initialTests.find(test => test.id === 28);
  const generated = generateCatalogTest(28, "picasso-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.equal(generated.mechanicId, "drawing");
  const prompts = readPrompts(generated.content);
  assert.ok(prompts.length >= 6, "Debería generar al menos 6 consignas");
  assert.equal(roundContentError({
    mechanicId: "drawing", content: generated.content, solution: "",
    mediaUrl: "", mediaType: "",
  }), "");
});

test("Reacción en cadena genera dos palabras y una palabra enlace", () => {
  const { readWordChainWords } = require("../src/lib/domain.ts");
  const template = initialTests.find(test => test.id === 4);
  const generated = generateCatalogTest(4, "cadena-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  const words = readWordChainWords(generated.content);
  assert.ok(words.first.trim(), "Falta la primera palabra");
  assert.ok(words.last.trim(), "Falta la última palabra");
  assert.ok(generated.solution.trim(), "Falta la palabra enlace");
});

test("La palabreja genera letras desordenadas y la solución", () => {
  const template = initialTests.find(test => test.id === 9);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(9, "anagram-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim());
    assert.ok(generated.solution.trim());
    const sorted = (s) => [...s.toUpperCase()].sort().join("");
    assert.equal(sorted(generated.content), sorted(generated.solution), "Las letras no coinciden");
    assert.notEqual(generated.content.toUpperCase(), generated.solution.toUpperCase(), "El anagrama no está desordenado");
  }
});

test("Cine para sordos genera títulos de películas para mímica", () => {
  const { readPrompts } = require("../src/lib/rounds.ts");
  const template = initialTests.find(test => test.id === 29);
  const generated = generateCatalogTest(29, "mime-test", "medium");
  assert.equal(generated.name, template.name);
  assert.equal(generated.libraryId, template.id);
  assert.equal(generated.mechanicId, "mime");
  const prompts = readPrompts(generated.content);
  assert.ok(prompts.length >= 6, "Debería generar al menos 6 consignas");
  assert.equal(roundContentError({
    mechanicId: "mime", content: generated.content, solution: "",
    mediaUrl: "", mediaType: "",
  }), "");
});

test("Pasito a pasito genera pistas progresivas de texto", () => {
  const { readPasitoClues, PASITO_CLUE_LIMIT } = require("../src/lib/domain.ts");
  const template = initialTests.find(test => test.id === 20);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(20, "pasito-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    const clues = readPasitoClues(generated.content);
    assert.ok(clues.length >= 2 && clues.length <= PASITO_CLUE_LIMIT, "Debe tener entre 2 y 4 pistas");
    assert.ok(clues.every(c => c.kind === "text" && c.text.trim()), "Todas las pistas deben tener texto");
    assert.ok(generated.solution.trim(), "Falta la solución");
  }
});

test("Esta se las tRAE genera una palabra rara con definición", () => {
  const template = initialTests.find(test => test.id === 11);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(11, "rae-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim(), "Falta la palabra");
    assert.ok(generated.solution.trim(), "Falta la definición");
  }
});

test("Adivina la película genera emojis y título", () => {
  const template = initialTests.find(test => test.id === 3);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(3, "emoji-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim(), "Faltan los emojis");
    assert.ok(generated.solution.trim(), "Falta el título");
  }
});

test("La peruanada genera título latinoamericano y español", () => {
  const template = initialTests.find(test => test.id === 13);
  for (const difficulty of ["easy", "medium", "hard"]) {
    const generated = generateCatalogTest(13, "peru-" + difficulty, difficulty);
    assert.equal(generated.name, template.name);
    assert.equal(generated.libraryId, template.id);
    assert.ok(generated.content.trim(), "Falta el título latinoamericano");
    assert.ok(generated.solution.trim(), "Falta el título español");
  }
});

test("rechaza pruebas sin generador registrado", () => {
  assert.throws(() => generateCatalogTest(999, "ficticio", "easy"));
  assert.throws(() => generateCatalogTest(6, "ficticio", "easy"));
});
