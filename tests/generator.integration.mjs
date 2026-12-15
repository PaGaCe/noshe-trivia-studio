import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { after, test } from "node:test";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const qa = process.env.NEXT_PUBLIC_CONTEST_IMPORT_QA === "true";
const authEmulator = qa ? "127.0.0.1:9198" : "127.0.0.1:9099";
if (projectId !== "demo-noshe-generador"
  || process.env.FIRESTORE_EMULATOR_HOST !== (qa ? "127.0.0.1:8188" : "127.0.0.1:8080")
  || process.env.FIREBASE_AUTH_EMULATOR_HOST !== authEmulator) {
  throw new Error("Estas pruebas requieren el proyecto demo-noshe-generador y los emuladores locales.");
}
const firestore = getFirestore(initializeApp({ projectId }));
after(() => firestore.terminate());

async function login() {
  const response = await fetch("http://"+authEmulator+"/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: randomUUID() + "@example.test", password: randomUUID(), returnSecureToken: true }),
  });
  assert.equal(response.status, 200);
  return response.json();
}

async function request(path, token, body) {
  return fetch((qa ? "http://127.0.0.1:3188" : "http://127.0.0.1:3013") + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

test("las rutas antiguas rechazan generación nueva y reanudaciones", async () => {
  const { idToken } = await login();
  for (const action of ["create", "resume", "generate-studio"]) {
    const response = await request("/api/generador", idToken, { id: randomUUID(), action, settings: {} });
    assert.equal(response.status, 410);
  }
  const response = await request("/api/generador/plantilla", idToken, { libraryId: 19 });
  assert.equal(response.status, 410);
});

test("el propietario conserva acceso a concursos autónomos guardados", async () => {
  const owner = await login();
  const other = await login();
  const id = randomUUID();
  await firestore.collection("generatedContests").doc(id).set({
    ownerId: owner.localId,
    settings: { name: "Concurso de prueba", minutes: 1, formats: { text: 1, image: 0, audio: 0, video: 0 },
      voice: false, personality: "Formal", rate: 1, volume: 1, voiceName: "", subtitles: true, breaks: 0 },
    status: "completed", generated: 1, resources: 0, leaseUntil: 0, createdAt: Date.now(),
    rounds: [{ mechanic: "number", public: { question: "Pregunta de prueba" }, solution: "2", duration: 30, participation: "team", points: 1 }],
  });
  await firestore.collection("generatorOwners").doc(owner.localId).set({ jobs: [id] });
  const result = await request("/api/generador", owner.idToken);
  assert.equal(result.status, 200);
  assert.equal((await result.json()).jobs[0].id, id);
  const strangers = await request("/api/generador", other.idToken);
  assert.deepEqual((await strangers.json()).jobs, []);
  const forbidden = await request("/api/generador", other.idToken, { id, action: "play" });
  assert.equal(forbidden.status, 404);
  const opened = await request("/api/generador", owner.idToken, { id, action: "play" });
  assert.equal(opened.status, 200);
  const { gameId } = await opened.json();
  assert.equal((await firestore.collection("autonomousDisplays").doc(gameId).get()).get("phase"), "waiting");
});
