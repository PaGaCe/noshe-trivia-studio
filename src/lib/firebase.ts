import { getAnalytics, isSupported } from "firebase/analytics";
import { getApp, getApps, initializeApp } from "firebase/app";
import { browserSessionPersistence, connectAuthEmulator, getAuth, initializeAuth, signInAnonymously, type User } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const requiredConfig = {
  NEXT_PUBLIC_FIREBASE_API_KEY: firebaseConfig.apiKey,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: firebaseConfig.storageBucket,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: firebaseConfig.messagingSenderId,
  NEXT_PUBLIC_FIREBASE_APP_ID: firebaseConfig.appId,
};

const missingConfig = Object.entries(requiredConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingConfig.length > 0) {
  throw new Error(
    `Faltan variables de Firebase: ${missingConfig.join(", ")}. Revisa .env.local.`,
  );
}

const existingApp = getApps().some(app => app.name === "[DEFAULT]");
const useEmulators = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_CONTEST_USE_EMULATORS === "true";

export const firebaseApp = existingApp ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
const importQa = process.env.NEXT_PUBLIC_CONTEST_IMPORT_QA === "true";

if (useEmulators && !existingApp) {
  if (importQa && (firebaseConfig.projectId !== "demo-noshe-generador" ||
      firebaseConfig.storageBucket !== "demo-noshe-generador.appspot.com")) {
    throw new Error("La prueba de importación requiere el proyecto ficticio.");
  }
  connectAuthEmulator(auth, `http://127.0.0.1:${importQa ? 9198 : 9099}`, { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", importQa ? 8188 : 8080);
  connectStorageEmulator(storage, "127.0.0.1", importQa ? 9298 : 9199);
}

// Protected projection has its own Firebase credentials and Firestore connection.
// Session persistence recovers the paired UID on reload in this tab.
export function getTvFirebase() {
  if (!useEmulators || !importQa) throw new Error("La TV protegida requiere el entorno local de QA.");
  const existing = getApps().find(app => app.name === "noshe-tv");
  if (existing) return {auth:getAuth(existing),db:getFirestore(existing)};
  const app = initializeApp(firebaseConfig,"noshe-tv");
  const tvAuth = initializeAuth(app,{persistence:browserSessionPersistence});
  const tvDb = getFirestore(app);
  connectAuthEmulator(tvAuth,"http://127.0.0.1:9198",{disableWarnings:true});
  connectFirestoreEmulator(tvDb,"127.0.0.1",8188);
  return {auth:tvAuth,db:tvDb};
}

let sessionUserRequest: Promise<User> | undefined;

export async function getSessionUser() {
  await auth.authStateReady();
  // Anonymous sign-in replaces an existing Google session in all tabs.
  if (auth.currentUser) return auth.currentUser;

  sessionUserRequest ??= signInAnonymously(auth)
    .then(({ user }) => user)
    .finally(() => { sessionUserRequest = undefined; });
  return sessionUserRequest;
}

export const analyticsPromise =
  typeof window === "undefined" || useEmulators || !firebaseConfig.measurementId
    ? Promise.resolve(null)
    : isSupported().then((supported) => (supported ? getAnalytics(firebaseApp) : null));
