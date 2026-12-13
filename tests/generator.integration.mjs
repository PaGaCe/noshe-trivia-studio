import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { after, test } from "node:test";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
if (projectId !== "demo-noshe-generador"
  || process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080"
  || process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099") {
  throw new Error("Estas pruebas requieren el proyecto demo-noshe-generador y los emuladores locales.");
}
const origin = "http://127.0.0.1:3013";
const firestore = getFirestore(initializeApp({ projectId }));
after(() => firestore.terminate());

async function login(email) {
  const response = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ returnSecureToken: true, ...(email ? { email, password: randomUUID() } : {}) }),
  });
  assert.equal(response.status, 200);
  return (await response.json()).idToken;
}

async function request(path, token, body, expected = 200) {
  const response = await fetch(origin + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  assert.equal(response.status, expected, result.error);
  assert.match(response.headers.get("cache-control"), /no-store/);
  return result;
}

const generator = "/api/generador";
const settings = {
  name: "Prueba ficticia de integración", minutes: 90, theme: "Variada", audience: "Pruebas",
  difficulties: { easy: 9, medium: 15, hard: 6 }, formats: { text: 12, image: 10, audio: 4, video: 4 },
  required: ["secret_code", "number", "matching", "ordering", "multiple_choice"], excluded: [], breaks: 1, points: 2, participation: "alternating",
  provider: "local", requestLimit: 2, voice: false, personality: "Gamberra", rate: 1, volume: 0.85, voiceName: "", subtitles: true,
};

test("La unión y La vuelta al cole rellenan sus campos originales desde Studio", async () => {
  const [owner, anonymous] = await Promise.all([login(randomUUID() + "@example.test"), login()]);
  const path = "/api/generador/plantilla";
  const body = { libraryId: 19, difficulty: "medium", seed: randomUUID() };
  await request(path, anonymous, body, 403);
  await request(path, owner, { ...body, libraryId: 999 }, 400);
  const generated = await request(path, owner, body);
  assert.deepEqual(Object.keys(generated).sort(), ["content", "solution"]);
  const labels = JSON.parse(generated.content);
  const pairs = JSON.parse(generated.solution);
  assert.deepEqual(Object.keys(labels.letters), ["A", "B", "C", "D", "E"]);
  assert.deepEqual(Object.keys(labels.numbers), ["1", "2", "3", "4", "5"]);
  assert.equal(new Set(Object.values(pairs)).size, 5);
  const math = await request(path, owner, { ...body, libraryId: 27 });
  assert.deepEqual(Object.keys(math).sort(), ["content", "solution"]);
  assert.ok(math.content);
  assert.ok(Number.isInteger(Number(math.solution)));
});

test("el modo autónomo rechaza mecánicas fuera de su catálogo", async () => {
  const owner = await login(randomUUID() + "@example.test");
  for (const mechanic of ["mecanica_inexistente", "toString"]) {
    await request(generator, owner, {
      action: "create", id: randomUUID(), settings: { ...settings, required: [mechanic] },
    }, 400);
  }
  assert.deepEqual((await request(generator, owner)).jobs, []);
});

async function direct(path, token, body) {
  return fetch("http://127.0.0.1:8080/v1/projects/" + projectId + "/databases/(default)/documents/" + path, {
    method: body ? "PATCH" : "GET", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

test("Studio guarda concursos completos y cuenta los borradores multimedia optativos", async () => {
  const [owner, anonymous, other] = await Promise.all([login(randomUUID() + "@example.test"), login(), login(randomUUID() + "@example.test")]);
  const action = "generate-studio";
  const name = "Concurso ficticio de catálogo";
  const send = (options, expected, token = owner) => request(generator, token, {
    action, id: randomUUID(), settings: { name, ...options },
  }, expected);

  await send({ count: 25 }, 403, anonymous);
  await send({ count: 1.5 }, 400);
  await send({ count: 2, easyRatio: 0.8 }, 400);
  for (const includeDrafts of [false, true]) {
    const count = includeDrafts ? 36 : 26;
    const result = await send({ name: " " + name + " ", count, includeDrafts }, 201);
    assert.deepEqual(result, { contestId: result.contestId, name, testCount: count, pendingTestCount: includeDrafts ? 10 : 0 });
    const path = "contests/" + result.contestId;
    const contest = firestore.doc(path);
    assert.equal((await direct(path, owner)).status, 200);
    assert.equal((await direct(path, anonymous)).status, 403);
    assert.equal((await direct(path, other)).status, 403);
    assert.equal((await contest.get()).data().name, name);

    const rounds = await contest.collection("tests").orderBy("order").get();
    assert.equal(rounds.size, count);
    assert.equal(new Set(rounds.docs.map(doc => doc.data().libraryId)).size, count);
    assert.deepEqual(rounds.docs.map(doc => doc.data().order), Array.from({ length: count }, (_, index) => index));
    const logo = rounds.docs.find(doc => doc.data().libraryId === 1);
    const { logoMysteryImageUrl, logoSolutionImageUrl, solution } = logo.data();
    assert.ok(solution);
    assert.notEqual(logoMysteryImageUrl, logoSolutionImageUrl);
    for (const url of [logoMysteryImageUrl, logoSolutionImageUrl]) {
      assert.match(url, /^\/banco-logos\/[a-f0-9]{12}\.webp$/);
      const image = await fetch(origin + url);
      assert.equal(image.status, 200);
      assert.equal(image.headers.get("content-type"), "image/webp");
    }
    const person = rounds.docs.find(doc => doc.data().libraryId === 2);
    assert.ok(person);
    const youngImage = person.data().logoMysteryImageUrl;
    const laterImage = person.data().logoSolutionImageUrl;
    assert.notEqual(youngImage, laterImage);
    for (const url of [youngImage, laterImage]) {
      assert.match(url, /^\/banco-personas\/[a-f0-9]{12}\.webp$/);
      assert.equal((await fetch(origin + url)).status, 200);
    }
    const ordering = rounds.docs.find(doc => doc.data().libraryId === 5);
    assert.equal(ordering?.data().orderingItems.length, includeDrafts ? 5 : undefined);
    if (ordering) {
      assert.equal((await direct(path + "/tests/" + ordering.id, other)).status, 403);
    }
  }
});

test("el editor pide la pareja de logos con la solución en una sola respuesta autenticada", async () => {
  const [owner, anonymous] = await Promise.all([login(randomUUID() + "@example.test"), login()]);
  const path = "/api/generador/plantilla";
  const body = { libraryId: 1, difficulty: "medium", seed: randomUUID() };
  await request(path, anonymous, body, 403);
  const { content, solution, logoImages } = await request(path, owner, body);
  assert.ok(content && solution);
  assert.notEqual(logoImages.mystery.url, logoImages.solution.url);
  assert.equal(logoImages.mystery.name, "Logo sin texto");
  assert.equal(logoImages.solution.name, `Logo de ${solution}`);
});

test("el Laboratorio rechaza participantes anónimos y datos incorrectos antes de llamar al proveedor", async () => {
  const [owner, participant] = await Promise.all([login(randomUUID() + "@example.test"), login()]);
  const api = "/api/ai/generate";
  await request(api, participant, { mode: "generate", topic: "Prueba ficticia" }, 403);
  await request(api, owner, { mode: "review", content: 42 }, 400);
  await request(api, owner, { mode: ["generate"] }, 400);
});

test("generación persistente, reglas de sorpresa y partida autónoma con puntuación idempotente", { timeout: 100_000 }, async () => {
  const [owner, participant, other] = await Promise.all([login(randomUUID() + "@example.test"), login(), login()]);
  const id = randomUUID();
  await request(generator, participant, { action: "create", id, settings }, 403);
  const created = await request(generator, owner, { action: "create", id, settings }, 202);
  assert.equal(created.job.status, "pending");
  await request(generator, owner, { action: "create", id, settings }, 202);
  const jobRef = firestore.collection("generatedContests").doc(id);
  let ready;
  for (let poll = 0; poll < 70; poll++) {
    const { jobs } = await request(generator, owner);
    assert.equal(jobs.filter(job => job.id === id).length, 1);
    const job = jobs.find(job => job.id === id);
    assert.ok(!("rounds" in job) && !("settings" in job));
    assert.notEqual(job.status, "retry", job.issue);
    if (job.status === "completed") { ready = job; break; }
    await wait(300);
  }
  assert.equal(ready?.generated, 30);
  assert.equal(ready?.resources, 18);
  assert.equal(ready?.estimatedSeconds, 5400);

  const rounds = (await jobRef.get()).get("rounds");
  assert.equal(rounds.length, 30);
  assert.equal(rounds.reduce((seconds, round) => seconds + round.duration + 16 + 18, 20 + 120), 5400);
  for (const [kind, expected] of [["image", 10], ["audio", 4], ["video", 4]])
    assert.equal(rounds.filter(round => round.public.resource?.kind === kind).length, expected);
  for (const token of [owner, participant])
    assert.equal((await direct("generatedContests/" + id, token)).status, 403);

  const { gameId } = await request(generator, owner, { action: "play", id });
  assert.equal((await request(generator, owner, { action: "play", id })).gameId, gameId);
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  const state = async () => (await display.get()).data();
  assert.equal((await direct("autonomousGames/" + gameId, owner)).status, 403);
  assert.equal((await direct("autonomousDisplays/" + gameId, participant)).status, 200);
  assert.equal((await direct("autonomousDisplays/" + gameId, owner, { fields: { phase: { stringValue: "finished" } } })).status, 403);
  await request(api, participant, { action: "join", name: "Persona ficticia", teamName: "Equipo ficticio" });
  assert.equal((await request(api, participant)).captain, true);
  await request(api, other, { action: "start", revision: 0 }, 403);
  await request(api, owner, { action: "start", revision: 0 });

  const expire = () => display.update({ deadline: Date.now() - 1500 });
  for (const phase of ["intro", "play"]) {
    const { revision } = await state();
    await request(api, owner, { action: "tick", revision });
    assert.notEqual((await state()).phase, phase);
    await expire();
    await Promise.all([request(api, owner, { action: "tick", revision }), request(api, participant, { action: "tick", revision })]);
    const current = await state();
    assert.equal(current.phase, phase);
    assert.equal("solution" in current, false);
    assert.equal("round" in current, phase === "play");
    assert.equal("rounds" in current, false);
  }
  const play = await state();
  const answer = { action: "answer", revision: play.revision, attempt: "0", value: rounds[0].solution };
  await request(api, other, answer, 403);
  await request(api, participant, answer);
  assert.deepEqual((await request(api, participant)).sent, ["0"]);
  await request(api, participant, answer);
  await request(api, owner, { action: "pause", revision: play.revision });
  const pause = await state();
  assert.ok(pause.pausedMs > 0);
  await request(api, participant, { ...answer, revision: pause.revision }, 409);
  await request(api, owner, { action: "continue", revision: pause.revision });
  const active = await state();
  assert.equal(active.pausedMs, null);
  await expire();
  await request(api, participant, { ...answer, revision: active.revision }, 409);
  const tick = { action: "tick", revision: active.revision };
  await Promise.all([request(api, owner, tick), request(api, participant, tick)]);
  const reveal = await state();
  assert.equal(reveal.phase, "solution");
  assert.ok(reveal.solution && reveal.explanation);
  assert.deepEqual(reveal.standings.map(({ points }) => points), [2]);
  await request(api, owner, tick);
  assert.equal((await state()).standings[0].points, 2);
  await request(api, owner, { action: "finish", revision: reveal.revision });
  assert.equal((await state()).phase, "finished");
});

test("cancelación de un trabajo recuperable y rechazo de reanudaciones ajenas", async () => {
  const [owner, stranger] = await Promise.all([login(randomUUID() + "@example.test"), login(randomUUID() + "@example.test")]);
  const id = randomUUID();
  const { sub: ownerId } = JSON.parse(Buffer.from(owner.split(".")[1], "base64url").toString());
  await firestore.collection("generatedContests").doc(id).set({
    ownerId, settings, status: "retry", generated: 1, resources: 1, leaseUntil: 0, rounds: [{ fixture: true }],
  });
  await request(generator, stranger, { action: "resume", id }, 404);
  const { job } = await request(generator, owner, { action: "cancel", id });
  assert.equal(job.status, "cancelled");
  assert.equal(job.generated, 0);
  assert.equal((await firestore.collection("generatedContests").doc(id).get()).get("rounds"), undefined);
});



async function waitForDeletion(ref) {
  for (let poll = 0; poll < 80; poll++) {
    const snapshot = await ref.get();
    if (!snapshot.exists) return;
    assert.ok(!snapshot.get("issue"), snapshot.get("issue"));
    await wait(250);
  }
  assert.fail("El concurso sigue presente después del borrado.");
}

test("el propietario borra el concurso, sus partidas y las respuestas anidadas", { timeout: 45_000 }, async () => {
  const [owner, stranger, participant] = await Promise.all([
    login(randomUUID() + "@example.test"), login(randomUUID() + "@example.test"), login(),
  ]);
  const { sub: ownerId } = JSON.parse(Buffer.from(owner.split(".")[1], "base64url").toString());
  const id = randomUUID();
  const jobRef = firestore.collection("generatedContests").doc(id);
  const index = firestore.collection("generatorOwners").doc(ownerId);
  const unrelated = firestore.collection("generatedContests").doc(randomUUID());
  const entry = {
    ownerId, settings, status: "completed", generated: 1, resources: 0, leaseUntil: 0,
    rounds: [{ fixture: true }],
  };
  await Promise.all([
    jobRef.set(entry), unrelated.set(entry),
    index.set({ jobs: [id, unrelated.id], submitted: 2, fingerprints: ["huella-fixture"] }),
  ]);

  const { gameId: oldGameId } = await request(generator, owner, { action: "play", id });
  await firestore.collection("autonomousDisplays").doc(oldGameId).update({ phase: "finished" });
  const { gameId: activeGameId } = await request(generator, owner, { action: "play", id });
  const { gameId: unrelatedGameId } = await request(generator, owner, { action: "play", id: unrelated.id });
  assert.notEqual(activeGameId, oldGameId);
  const api = "/api/autonomo?id=" + activeGameId;
  await request(api, participant, { action: "join", name: "Persona ficticia", teamName: "Equipo ficticio" });
  const games = [oldGameId, activeGameId].map(gameId => firestore.collection("autonomousGames").doc(gameId));
  const descendants = games.map(game => game.collection("rounds").doc("0").collection("answers").doc("fixture"));
  await Promise.all(descendants.map(ref => ref.set({ value: "Respuesta ficticia" })));
  assert.equal((await descendants[0].parent.parent.get()).exists, false);

  const deletion = { action: "delete", id };
  await request(generator, stranger, deletion, 404);
  await request(generator, participant, deletion, 403);
  await request(api, participant);
  assert.equal((await request(generator, owner, deletion, 202)).job.status, "deleting");
  await request(api, participant, undefined, 404);
  assert.equal((await direct("autonomousDisplays/" + activeGameId, participant)).status, 404);

  await waitForDeletion(jobRef);
  for (const game of games) {
    await request("/api/autonomo?id=" + game.id, participant, undefined, 404);
    assert.equal((await direct("autonomousDisplays/" + game.id, participant)).status, 404);
    assert.equal((await game.get()).exists, false);
    assert.equal((await game.collection("members").get()).empty, true);
    assert.equal((await game.collection("teams").get()).empty, true);
  }
  for (const ref of descendants) assert.equal((await ref.get()).exists, false);
  assert.deepEqual((await request(generator, owner)).jobs.map(job => job.id), [unrelated.id]);
  assert.equal((await index.get()).get("submitted"), 2);
  assert.deepEqual((await index.get()).get("fingerprints"), ["huella-fixture"]);
  await request("/api/autonomo?id=" + unrelatedGameId, owner);
  assert.deepEqual(await request(generator, owner, deletion), { deleted: true });
  await request(generator, stranger, deletion, 404);
  await request(generator, owner, { action: "create", id, settings }, 409);
});

test("se puede reintentar un borrado con respuestas huérfanas aunque falte la partida raíz", { timeout: 35_000 }, async () => {
  const owner = await login(randomUUID() + "@example.test");
  const { sub: ownerId } = JSON.parse(Buffer.from(owner.split(".")[1], "base64url").toString());
  const id = randomUUID();
  const gameId = randomUUID();
  const job = firestore.collection("generatedContests").doc(id);
  const answer = firestore.collection("autonomousGames").doc(gameId).collection("rounds").doc("0").collection("answers").doc("fixture");
  await Promise.all([
    job.set({ ownerId, settings, status: "deleting", generated: 1, resources: 0, leaseUntil: 0, deletionGames: [gameId] }),
    answer.set({ value: "Respuesta ficticia" }),
  ]);
  await request(generator, owner, { action: "resume", id }, 409);
  await request(generator, owner, { action: "play", id }, 409);
  await request(generator, owner, { action: "cancel", id }, 409);
  await request(generator, owner, { action: "delete", id }, 202);
  await waitForDeletion(job);
  assert.equal((await answer.get()).exists, false);
});

test("reanuda un trabajo desde la última prueba validada", { timeout: 30_000 }, async () => {
  const owner = await login(randomUUID() + "@example.test");
  const { sub: ownerId } = JSON.parse(Buffer.from(owner.split(".")[1], "base64url").toString());
  const id = randomUUID();
  const jobRef = firestore.collection("generatedContests").doc(id);
  const completed = {
    mechanic: "number", participation: "team", difficulty: "easy", duration: 76, points: 2,
    public: { question: "Ejercicio ficticio ya validado." }, solution: "2", explanation: "Datos de prueba.",
  };
  await jobRef.set({
    ownerId,
    settings: { ...settings, minutes: 4, breaks: 0, required: ["number"], excluded: ["multiple_choice", "secret_code", "matching", "ordering"],
      difficulties: { easy: 2, medium: 0, hard: 0 }, formats: { text: 2, image: 0, audio: 0, video: 0 } },
    status: "running", generated: 1, resources: 0, leaseUntil: Date.now() - 1000, rounds: [completed], vocabulary: "general",
  });
  const result = await request(generator, owner, { action: "resume", id }, 202);
  assert.equal(result.job.canResume, true);
  let snapshot;
  for (let poll = 0; poll < 40; poll++) {
    await wait(250);
    snapshot = await jobRef.get();
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  assert.equal(snapshot.get("generated"), 2);
  assert.deepEqual(snapshot.get("rounds")[0], completed);
});
test("genera contenido documentado y puntúa listas sin dar pistas durante la prueba", { timeout: 100_000 }, async () => {
  const [owner, first, second] = await Promise.all([
    login(randomUUID() + "@example.test"), login(), login(),
  ]);
  const id = randomUUID();
  const configured = {
    ...settings, minutes: 6, breaks: 0, contentTopics: ["science"], theme: "Ciencia",
    difficulties: { easy: 3, medium: 0, hard: 0 }, formats: { text: 3, image: 0, audio: 0, video: 0 },
    required: ["short_answer", "riddle", "top_ten"], excluded: ["number", "multiple_choice", "matching", "ordering", "secret_code"],
  };
  await request(generator, owner, { action: "create", id, settings: { ...configured, contentTopics: ["astronomy"] } }, 400);
  await request(generator, owner, { action: "create", id, settings: { ...configured, minutes: 5 } }, 400);
  await request(generator, owner, { action: "create", id, settings: configured }, 202);
  const ref = firestore.collection("generatedContests").doc(id);
  let snapshot;
  for (let poll = 0; poll < 65; poll++) {
    await wait(250);
    snapshot = await ref.get();
    assert.notEqual(snapshot.get("status"), "retry", snapshot.get("issue"));
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  const rounds = snapshot.get("rounds");
  assert.deepEqual(rounds.map(round => round.mechanic), configured.required);
  assert.equal(rounds.reduce((sum, round) => sum + round.duration + 16 + 18, 20), 360);
  assert.ok(rounds[2].duration >= 120);
  assert.ok(rounds[0].aliases.length > 0);
  assert.ok(rounds[0].source.url.includes("nist.gov"));
  assert.equal(rounds[1].source, undefined);
  const { gameId } = await request(generator, owner, { action: "play", id });
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  await request(api, first, { action: "join", name: "Primera prueba", teamName: "Equipo A" });
  await request(api, second, { action: "join", name: "Segunda prueba", teamName: "Equipo B" });
  await request(api, owner, { action: "start", revision: 0 });
  const state = async () => (await display.get()).data();
  const advance = async phase => {
    await display.update({ deadline: Date.now() - 1500 });
    await request(api, owner, { action: "tick", revision: (await state()).revision });
    const result = await state();
    assert.equal(result.phase, phase);
    return result;
  };
  for (const [index, round] of rounds.entries()) {
    const intro = await advance("intro");
    assert.equal(intro.index, index);
    assert.ok(!("source" in intro) && !("solution" in intro) && !("round" in intro));
    const play = await advance("play");
    assert.ok(!("source" in play) && !("source" in play.round) && !("solution" in play));
    const submit = (token, value, status) => request(api, token, { action: "answer", revision: play.revision, attempt: "0", value }, status);
    if (round.mechanic === "top_ten") {
      const rows = round.solution.split("\n").map(row => row.split("|"));
      await submit(first, Array.from({ length: 11 }, (_, i) => String(i)).join("\n"), 400);
      await submit(first, [rows[0][0], rows[0][1]].join("\r\n"), 200);
      await submit(second, rows[1][0], 200);
      assert.ok(!("topTenResults" in await state()));
      const result = await advance("solution");
      assert.deepEqual(result.topTenResults.map(({ hits, points }) => [hits, points]), [[1, 1], [1, 1]]);
      assert.deepEqual(result.standings.map(({ points }) => points), [5, 1]);
      assert.equal(result.source.referenceDate, "2024-06");
    } else {
      await submit(first, round.aliases?.[0]?.toUpperCase() ?? round.solution, 200);
      const result = await advance("solution");
      assert.equal(result.source?.url, round.source?.url);
    }
  }
});

test("respeta el historial de clasificaciones y la opción de reutilizarlas", { timeout: 30_000 }, async () => {
  const owner = await login(randomUUID() + "@example.test");
  const { sub: ownerId } = JSON.parse(Buffer.from(owner.split(".")[1], "base64url").toString());
  await firestore.collection("generatorOwners").doc(ownerId).set({
    fingerprints: ["atomic-number-1-10", "atomic-number-11-20", "atomic-number-21-30"].map(id =>
      createHash("sha256").update("fact:" + id).digest("hex")),
  });
  const configured = {
    ...settings, minutes: 3, breaks: 0, contentTopics: ["science"],
    difficulties: { easy: 1, medium: 0, hard: 0 }, formats: { text: 1, image: 0, audio: 0, video: 0 },
    required: ["top_ten"], excluded: [],
  };
  async function generate(reuseQuestions, expected) {
    const id = randomUUID();
    await request(generator, owner, { action: "create", id, settings: { ...configured, reuseQuestions } }, 202);
    for (let poll = 0; poll < 48; poll++) {
      const result = await request(generator, owner);
      const job = result.jobs.find(item => item.id === id);
      if (job?.status === expected) return job;
      await wait(250);
    }
    assert.fail("El trabajo no llegó al estado previsto.");
  }
  const blocked = await generate(false, "retry");
  assert.equal(blocked.generated, 0);
  assert.match(blocked.issue, /reutilización/);
  assert.ok(!("rounds" in blocked));
  await request(generator, owner, { action: "cancel", id: blocked.id });
  const reused = await generate(true, "completed");
  assert.equal(reused.documented, 1);
});

test("genera La conexión oculta y revela los grupos después de cerrar las respuestas", { timeout: 100_000 }, async () => {
  const [owner, first, second, teammate, third] = await Promise.all([
    login(randomUUID() + "@example.test"), login(), login(), login(), login(),
  ]);
  const id = randomUUID();
  const configured = {
    ...settings, minutes: 3, breaks: 0, contentTopics: [], participation: "individual", points: 3,
    difficulties: { easy: 0, medium: 0, hard: 1 }, formats: { text: 1, image: 0, audio: 0, video: 0 },
    required: ["connections"], excluded: [],
  };
  await request(generator, owner, { action: "create", id, settings: { ...configured, minutes: 2 } }, 400);
  await request(generator, owner, { action: "create", id, settings: configured }, 202);
  const ref = firestore.collection("generatedContests").doc(id);
  let snapshot;
  for (let poll = 0; poll < 48; poll++) {
    await wait(250);
    snapshot = await ref.get();
    assert.notEqual(snapshot.get("status"), "retry", snapshot.get("issue"));
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  const [round] = snapshot.get("rounds");
  assert.equal(round.mechanic, "connections");
  assert.equal(round.participation, "team");
  assert.equal(round.duration, 126);
  assert.equal(new Set(round.public.connections).size, 16);
  const groups = round.solution.split("\n").map(row => row.split("|").slice(1)
    .map(word => round.public.connections.indexOf(word).toString(16)));
  assert.equal(groups.length, 4);
  const allCorrect = groups.map(group => group.join("")).join("-");
  const mixed = groups.map(group => [...group]);
  [mixed[0][0], mixed[1][0]] = [mixed[1][0], mixed[0][0]];
  const partial = mixed.map(group => group.join("")).join("-");

  const { gameId } = await request(generator, owner, { action: "play", id });
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  await request(api, first, { action: "join", name: "Primera prueba", teamName: "Equipo A" });
  await request(api, second, { action: "join", name: "Segunda prueba", teamName: "Equipo B" });
  await request(api, third, { action: "join", name: "Tercera prueba", teamName: "Equipo C" });
  const { teams } = await request(api, first);
  await request(api, teammate, { action: "join", name: "Integrante sin capitanía", teamId: teams.find(team => team.name === "Equipo A").id });
  await request(api, owner, { action: "start", revision: 0 });
  for (const phase of ["intro", "play"]) {
    await display.update({ deadline: Date.now() - 1500 });
    await request(api, owner, { action: "tick", revision: (await display.get()).get("revision") });
    const data = (await display.get()).data();
    assert.equal(data.phase, phase);
    assert.ok(!("connectionGroups" in data) && !("connectionResults" in data) && !("solution" in data));
    if (phase === "intro") assert.ok(!("round" in data));
    else assert.deepEqual(data.round.connections, round.public.connections);
  }
  const play = (await display.get()).data();
  const submit = (token, value, status) => request(api, token, { action: "answer", revision: play.revision, attempt: "0", value }, status);
  await submit(first, "0000-0000-0000-0000", 400);
  await submit(teammate, allCorrect, 403);
  await submit(first, partial, 200);
  await submit(second, allCorrect, 200);
  await submit(third, groups.slice().reverse().map(group => group.slice().reverse().join("")).join("-"), 200);
  assert.deepEqual((await request(api, second)).sent, ["0"]);
  await display.update({ deadline: Date.now() - 1500 });
  await Promise.all([request(api, owner, { action: "tick", revision: play.revision }),
    request(api, second, { action: "tick", revision: play.revision })]);
  const result = (await display.get()).data();
  assert.equal(result.phase, "solution");
  assert.equal(result.connectionGroups.length, 4);
  assert.deepEqual(result.connectionResults.sort((a, b) => a.name.localeCompare(b.name)), [
    { name: "Equipo A", detail: "2 de 4 grupos", points: 0 },
    { name: "Equipo B", detail: "4 de 4 grupos", points: 3 },
    { name: "Equipo C", detail: "4 de 4 grupos", points: 3 },
  ]);
  assert.deepEqual(result.standings.map(({ points }) => points), [3, 3, 0]);
});

test("publica una pista visual cada vez y aplica la mejor puntuación de cada equipo", { timeout: 100_000 }, async () => {
  const [owner, first, second] = await Promise.all([
    login(randomUUID() + "@example.test"), login(), login(),
  ]);
  const id = randomUUID();
  const configured = {
    ...settings, minutes: 2, breaks: 0, contentTopics: [], participation: "team", points: 6,
    difficulties: { easy: 1, medium: 0, hard: 0 }, formats: { text: 0, image: 1, audio: 0, video: 0 },
    required: ["silhouette"], excluded: ["multiple_choice"],
  };
  await request(generator, owner, { action: "create", id, settings: { ...configured, formats: { text: 1, image: 0, audio: 0, video: 0 } } }, 400);
  const created = await request(generator, owner, { action: "create", id, settings: configured }, 202);
  assert.ok(!("rounds" in created.job));
  const privateJob = firestore.collection("generatedContests").doc(id);
  let snapshot;
  for (let poll = 0; poll < 48; poll++) {
    await wait(250);
    snapshot = await privateJob.get();
    assert.notEqual(snapshot.get("status"), "retry", snapshot.get("issue"));
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  assert.equal(snapshot.get("resources"), 3);
  const [round] = snapshot.get("rounds");
  assert.equal(round.mechanic, "silhouette");
  assert.equal(round.duration, 66);
  assert.equal(new Set(Object.values(round.visual)).size, 3);
  for (const url of Object.values(round.visual)) {
    assert.match(url, /^data:image\/svg\+xml;base64,/);
    assert.ok(!Buffer.from(url.split(",")[1], "base64").toString().includes(round.solution));
  }
  assert.equal((await direct("generatedContests/" + id, owner)).status, 403);
  const { gameId } = await request(generator, owner, { action: "play", id });
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  await request(api, first, { action: "join", name: "Primera prueba", teamName: "Equipo A" });
  await request(api, second, { action: "join", name: "Segunda prueba", teamName: "Equipo B" });
  await request(api, owner, { action: "start", revision: 0 });
  const state = async () => (await display.get()).data();
  const expire = () => display.update({ deadline: Date.now() - 1500 });
  const advance = async () => {
    await expire();
    await request(api, owner, { action: "tick", revision: (await state()).revision });
    return state();
  };
  const intro = await advance();
  assert.equal(intro.phase, "intro");
  assert.ok(!("visual" in intro) && !("round" in intro));

  const firstClue = await advance();
  assert.equal(firstClue.phase, "play");
  assert.deepEqual(firstClue.visual, { url: round.visual.silhouetteUrl, clue: 0, points: 2 });
  assert.equal(firstClue.deadline - firstClue.startedAt, 33_000);
  assert.ok(!JSON.stringify(firstClue).includes(round.visual.blurredUrl));
  assert.ok(!JSON.stringify(firstClue).includes(round.visual.solutionUrl) && !("solution" in firstClue));

  const answer = (token, revision, clueIndex, value, status) =>
    request(api, token, { action: "answer", revision, clueIndex, value }, status);
  await answer(first, firstClue.revision, 1, round.solution, 409);
  await answer(first, firstClue.revision, 0, round.aliases[0], 200);
  await answer(second, firstClue.revision, 0, "Respuesta de prueba incorrecta", 200);
  assert.deepEqual((await request(api, first)).sent, ["0"]);
  await request(api, owner, { action: "pause", revision: firstClue.revision });
  await request(api, owner, { action: "tick", revision: (await state()).revision });
  assert.equal((await state()).visual.clue, 0);
  await request(api, owner, { action: "continue", revision: (await state()).revision });

  const secondClue = await advance();
  assert.equal(secondClue.phase, "play");
  assert.deepEqual(secondClue.visual, { url: round.visual.blurredUrl, clue: 1, points: 1 });
  assert.equal(secondClue.deadline - secondClue.startedAt, 33_000);
  assert.ok(!JSON.stringify(secondClue).includes(round.visual.solutionUrl) && !("solution" in secondClue));
  const recovered = await request(api, first);
  assert.equal(recovered.clueIndex, 1);
  assert.deepEqual(recovered.sent, []);
  await answer(first, secondClue.revision, 0, round.solution, 409);
  await answer(first, secondClue.revision, 1, round.solution, 200);
  await answer(second, secondClue.revision, 1, round.solution, 200);
  assert.deepEqual((await request(api, first)).sent, ["0"]);

  await expire();
  await Promise.all([
    request(api, owner, { action: "tick", revision: secondClue.revision }),
    request(api, second, { action: "tick", revision: secondClue.revision }),
  ]);
  const result = await state();
  assert.equal(result.phase, "solution");
  assert.equal(result.visual.url, round.visual.solutionUrl);
  assert.equal(result.solution, round.solution);
  assert.deepEqual(result.standings.map(({ points }) => points), [2, 1]);
});

test("muestra la fotografía de licencia abierta en juego y los créditos en la solución", { timeout: 100_000 }, async () => {
  const [owner, participant] = await Promise.all([login(randomUUID() + "@example.test"), login()]);
  const id = randomUUID();
  const configured = {
    ...settings, minutes: 2, breaks: 0, contentTopics: [], participation: "individual", points: 3,
    difficulties: { easy: 1, medium: 0, hard: 0 }, formats: { text: 0, image: 1, audio: 0, video: 0 },
    required: ["image_guess"], excluded: ["multiple_choice"],
  };
  await request(generator, owner, { action: "create", id, settings: { ...configured, required: ["silhouette", "image_guess"] } }, 400);
  const created = await request(generator, owner, { action: "create", id, settings: configured }, 202);
  assert.ok(!("rounds" in created.job));
  const privateJob = firestore.collection("generatedContests").doc(id);
  let snapshot;
  for (let poll = 0; poll < 48; poll++) {
    await wait(250);
    snapshot = await privateJob.get();
    assert.notEqual(snapshot.get("status"), "retry", snapshot.get("issue"));
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  assert.equal(snapshot.get("resources"), 1);
  const [round] = snapshot.get("rounds");
  assert.equal(round.mechanic, "image_guess");
  assert.equal(round.participation, "individual");
  assert.match(round.photo.url, /^data:image\/jpeg;base64,/);
  const jpeg = Buffer.from(round.photo.url.split(",")[1], "base64");
  assert.equal(jpeg.readUInt16BE(0), 0xffd8);
  assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9);
  assert.ok(jpeg.length < 95_000 && !jpeg.includes("Exif\0\0"));
  assert.match(round.source.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  assert.equal(round.source.license.name, "CC0 1.0");
  assert.ok(round.source.author);
  assert.equal((await direct("generatedContests/" + id, owner)).status, 403);

  const { gameId } = await request(generator, owner, { action: "play", id });
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  await request(api, participant, { action: "join", name: "Prueba ficticia", teamName: "Equipo de prueba" });
  await request(api, owner, { action: "start", revision: 0 });
  const state = async () => (await display.get()).data();
  const advance = async () => {
    await display.update({ deadline: Date.now() - 1500 });
    await request(api, owner, { action: "tick", revision: (await state()).revision });
    return state();
  };
  const intro = await advance();
  assert.equal(intro.phase, "intro");
  assert.ok(!("photo" in intro) && !("source" in intro));
  const play = await advance();
  assert.equal(play.phase, "play");
  assert.deepEqual(play.photo, round.photo);
  assert.ok(!("source" in play) && !("source" in play.round) && !("solution" in play));
  assert.ok(!JSON.stringify(play).includes("wikimedia.org"));
  await request(api, participant, { action: "answer", revision: play.revision, value: round.aliases[0].toUpperCase() });
  assert.deepEqual((await request(api, participant)).sent, ["0"]);
  const result = await advance();
  assert.equal(result.phase, "solution");
  assert.deepEqual(result.photo, round.photo);
  assert.deepEqual(result.source, round.source);
  assert.equal(result.solution, round.solution);
  assert.deepEqual(result.standings.map(({ points }) => points), [3]);
});

test("sirve solo el audio de la prueba activa y revela los créditos al cerrar", { timeout: 100_000 }, async () => {
  const [owner, participant] = await Promise.all([login(randomUUID() + "@example.test"), login()]);
  const id = randomUUID();
  const configured = {
    ...settings, minutes: 2, breaks: 0, contentTopics: [], participation: "individual", points: 3,
    difficulties: { easy: 1, medium: 0, hard: 0 }, formats: { text: 0, image: 0, audio: 1, video: 0 },
    required: ["audio_guess"], excluded: ["multiple_choice"],
  };
  await request(generator, owner, { action: "create", id, settings: { ...configured, formats: { text: 1, image: 0, audio: 0, video: 0 } } }, 400);
  const created = await request(generator, owner, { action: "create", id, settings: configured }, 202);
  assert.ok(!("rounds" in created.job));
  const privateJob = firestore.collection("generatedContests").doc(id);
  let snapshot;
  for (let poll = 0; poll < 48; poll++) {
    await wait(250);
    snapshot = await privateJob.get();
    assert.notEqual(snapshot.get("status"), "retry", snapshot.get("issue"));
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  assert.equal(snapshot.get("resources"), 1);
  const [round] = snapshot.get("rounds");
  assert.equal(round.mechanic, "audio_guess");
  assert.equal(round.participation, "individual");
  assert.ok(round.audio.durationMs > 3000 && round.audio.durationMs < 6200);
  assert.equal(round.source.license.name, "CC0 1.0");
  assert.equal((await direct("generatedContests/" + id, owner)).status, 403);

  const { gameId } = await request(generator, owner, { action: "play", id });
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  const media = clip => api + "&clip=" + clip;
  await request(api, participant, { action: "join", name: "Persona ficticia", teamName: "Equipo de prueba" });
  await request(media(0), participant, undefined, 404);
  await request(api, owner, { action: "start", revision: 0 });

  const state = async () => (await display.get()).data();
  const advance = async () => {
    await display.update({ deadline: Date.now() - 1500 });
    await request(api, owner, { action: "tick", revision: (await state()).revision });
    return state();
  };
  const intro = await advance();
  assert.equal(intro.phase, "intro");
  assert.ok(!("recording" in intro) && !("source" in intro));
  await request(media(0), participant, undefined, 404);
  const play = await advance();
  assert.equal(play.phase, "play");
  assert.deepEqual(play.recording, { durationMs: round.audio.durationMs });
  assert.ok(!JSON.stringify(play).includes(round.audio.mp3));
  assert.ok(!("source" in play) && !("solution" in play));
  assert.equal((await fetch(origin + media(0))).status, 401);
  await request(media(1), participant, undefined, 404);
  const response = await fetch(origin + media(0), { headers: { Authorization: "Bearer " + participant } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert.match(response.headers.get("cache-control"), /no-store/);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.deepEqual(bytes, Buffer.from(round.audio.mp3, "base64"));
  assert.equal(bytes[0], 0xff);
  assert.ok(bytes.length < 56_000 && !bytes.includes(round.solution));
  await request(api, participant, { action: "answer", revision: play.revision, value: round.aliases[0].toUpperCase() });
  assert.deepEqual((await request(api, participant)).sent, ["0"]);
  await display.update({ deadline: Date.now() - 1500 });
  await request(media(0), participant, undefined, 404);
  await request(api, owner, { action: "tick", revision: play.revision });
  const result = await state();
  assert.equal(result.phase, "solution");
  assert.equal(result.solution, round.solution);
  assert.deepEqual(result.source, round.source);
  assert.deepEqual(result.standings.map(({ points }) => points), [3]);
  await request(media(0), participant, undefined, 404);
});

test("separa el fragmento, las respuestas y el desenlace de ¿Qué pasará?", { timeout: 100_000 }, async () => {
  const [owner, participant] = await Promise.all([login(randomUUID() + "@example.test"), login()]);
  const id = randomUUID();
  const configured = {
    ...settings, minutes: 2, breaks: 0, contentTopics: [], participation: "team", points: 3,
    difficulties: { easy: 1, medium: 0, hard: 0 }, formats: { text: 0, image: 0, audio: 0, video: 1 },
    required: ["what_next"], excluded: ["multiple_choice"],
  };
  await request(generator, owner, { action: "create", id, settings: { ...configured, formats: { text: 1, image: 0, audio: 0, video: 0 } } }, 400);
  const created = await request(generator, owner, { action: "create", id, settings: configured }, 202);
  assert.ok(!("rounds" in created.job));
  const privateJob = firestore.collection("generatedContests").doc(id);
  let snapshot;
  for (let poll = 0; poll < 48; poll++) {
    await wait(250);
    snapshot = await privateJob.get();
    assert.notEqual(snapshot.get("status"), "retry", snapshot.get("issue"));
    if (snapshot.get("status") === "completed") break;
  }
  assert.equal(snapshot.get("status"), "completed");
  assert.equal(snapshot.get("resources"), 2);
  const [round] = snapshot.get("rounds");
  assert.equal(round.mechanic, "what_next");
  assert.equal(round.source.license.name, "CC0 1.0");
  assert.deepEqual(Object.keys(round.public.options).sort(), ["A", "B", "C", "D"]);
  assert.equal(new Set(Object.values(round.public.options)).size, 4);
  assert.notEqual(round.video.preview.mp4, round.video.reveal.mp4);

  const { gameId } = await request(generator, owner, { action: "play", id });
  const api = "/api/autonomo?id=" + gameId;
  const display = firestore.collection("autonomousDisplays").doc(gameId);
  const media = (segment, index = 0) => api + "&video=" + segment + "&round=" + index;
  const verifyClip = async segment => {
    const response = await fetch(origin + media(segment), { headers: { Authorization: "Bearer " + participant } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "video/mp4");
    assert.match(response.headers.get("cache-control"), /no-store/);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.deepEqual(bytes, Buffer.from(round.video[segment].mp4, "base64"));
    assert.equal(bytes.toString("ascii", 4, 8), "ftyp");
    assert.ok(bytes.length < 220_000);
  };
  await request(api, participant, { action: "join", name: "Prueba ficticia", teamName: "Equipo de prueba" });
  await request(api, owner, { action: "start", revision: 0 });
  const state = async () => (await display.get()).data();
  const advance = async () => {
    await display.update({ deadline: Date.now() - 1500 });
    await request(api, owner, { action: "tick", revision: (await state()).revision });
    return state();
  };
  assert.equal((await advance()).phase, "intro");
  await request(media("preview"), participant, undefined, 404);
  const preview = await advance();
  assert.equal(preview.phase, "preview");
  assert.equal(preview.video.segment, "preview");
  assert.ok(!("round" in preview) && !("solution" in preview) && !("source" in preview));
  assert.equal((await fetch(origin + media("preview"))).status, 401);
  await request(media("preview", 1), participant, undefined, 404);
  await verifyClip("preview");
  await request(media("reveal"), owner, undefined, 404);
  await request(api, participant, { action: "answer", revision: preview.revision, value: round.solution }, 409);

  const play = await advance();
  assert.equal(play.phase, "play");
  assert.equal((play.deadline - play.startedAt) + (preview.deadline - preview.startedAt), round.duration * 1000);
  assert.ok(!JSON.stringify(play).includes(round.video.reveal.mp4) && !("solution" in play) && !("source" in play));
  await request(media("reveal"), participant, undefined, 404);
  await verifyClip("preview");
  await request(api, participant, { action: "answer", revision: play.revision, value: round.solution });
  await display.update({ deadline: Date.now() - 1500 });
  await request(media("preview"), participant, undefined, 404);
  await request(api, owner, { action: "tick", revision: play.revision });
  const solution = await state();
  assert.equal(solution.phase, "solution");
  assert.equal(solution.video.segment, "reveal");
  assert.equal(solution.solution, round.public.options[round.solution]);
  assert.deepEqual(solution.source, round.source);
  assert.deepEqual(solution.standings.map(({ points }) => points), [3]);
  await request(media("preview"), participant, undefined, 404);
  await verifyClip("reveal");
  await request(api, owner, { action: "finish", revision: solution.revision });
  await request(media("reveal"), participant, undefined, 404);
});
