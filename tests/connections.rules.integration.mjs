import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test, after } from "node:test";
import { initializeApp as initializeAdmin, deleteApp as deleteAdminApp } from "firebase-admin/app";
import { getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import { connectFirestoreEmulator, doc, getFirestore, serverTimestamp, setDoc, terminate } from "firebase/firestore";

if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8188" || process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9198") {
  throw new Error("Estas pruebas solo se ejecutan contra los emuladores aislados de demo-noshe-generador.");
}
const projectId = "demo-noshe-generador";
const adminApp = initializeAdmin({ projectId });
const admin = getAdminFirestore(adminApp);
const app = initializeApp({ projectId, apiKey: "fake-key" });
const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9198", { disableWarnings: true });
const db = getFirestore(app);
connectFirestoreEmulator(db, "127.0.0.1", 8188);
after(async () => { await terminate(db); await deleteApp(app); await admin.terminate(); await deleteAdminApp(adminApp); });

test("las reglas aceptan tres y cuatro grupos, y rechazan un formato inválido", async () => {
  const { user } = await signInAnonymously(auth);
  const sessionId = randomUUID();
  const session = admin.collection("sessions").doc(sessionId);
  await session.set({ hostId: "host-qa", status: "live", activePhase: "test", activeTestId: "ronda", activeTestData: { mechanicId: "connections", participationMode: "team" } });
  await session.collection("participants").doc(user.uid).set({ authUid: user.uid, teamId: "equipo" });
  await session.collection("teams").doc("equipo").set({ captainUid: user.uid });
  const makeAnswer = (value) => ({ testId: "ronda", teamId: "equipo", authUid: user.uid, participantName: "Prueba", roundKind: "connections", value, submittedAt: serverTimestamp(), reviewed: false });
  const answer = doc(db, "sessions", sessionId, "answers", "ronda_equipo");
  await setDoc(answer, makeAnswer("0123-4567-89ab"));
  await session.collection("answers").doc("ronda_equipo").delete();
  await setDoc(answer, makeAnswer("0123-4567-89ab-cdef"));
  await session.collection("answers").doc("ronda_equipo").delete();
  await assert.rejects(setDoc(answer, makeAnswer("0123-4567-89ac")), /permission-denied/i);
});
