import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function serverServices() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.CONTEST_FIREBASE_CLIENT_EMAIL;
  const privateKey = (process.env.CONTEST_FIREBASE_PRIVATE_KEY ?? "")
    .replace(/\\n/g, "\n")
    .replace(/\\\\n/g, "\n")
    .replace(/"\s*$/g, "")
    .replace(/^\s*"/g, "");
  const emulator = process.env.NODE_ENV !== "production" && process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!projectId || (!emulator && (!clientEmail || !privateKey))) {
    throw new ApiError(503, "Falta configurar Firebase en el servidor del generador.");
  }
  if (process.env.NODE_ENV === "production" && (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST))
    throw new ApiError(503, "La configuración de Firebase del generador no es válida.");
  const app = getApps().find(item => item.name === "contest-generator")
    ?? initializeApp({ projectId, ...(emulator ? {} : { credential: cert({ projectId, clientEmail, privateKey }) }) }, "contest-generator");
  return { db: getFirestore(app), auth: getAuth(app), storage: getStorage(app) };
}

export async function identity(request: Request, registered = false) {
  const services = serverServices();
  const token = request.headers.get("authorization");
  if (!token?.startsWith("Bearer ") || token.length > 5000) throw new ApiError(401, "Inicia sesión para continuar.");
  const user = await services.auth.verifyIdToken(token.slice(7)).catch(() => {
    throw new ApiError(401, "La sesión ha caducado. Vuelve a entrar.");
  });
  if (registered && user.firebase.sign_in_provider === "anonymous")
    throw new ApiError(403, "Inicia sesión con una cuenta de Studio para continuar.");
  return { ...services, uid: user.uid, anonymous:user.firebase.sign_in_provider === "anonymous" };
}

export function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function failure(error: unknown) {
  if (error instanceof ApiError) return reply({ error: error.message }, error.status);
  const raw = error instanceof Error ? error.message : String(error);
  const redacted = raw.replace(/-----[^-]+-----[\s\S]*?-----[^-]+-----/g, "[REDACTED]")
    .replace(/\b[A-Za-z0-9+/=]{40,}\b/g, "[REDACTED]");
  const name = error instanceof Error ? error.constructor.name : "Error";
  return reply({ error: `${name}: ${redacted}`.slice(0, 300) }, 500);
}

export async function readBody(request: Request, maxBytes = 10_000) {
  if (!request.body) throw new ApiError(400, "Solicitud incompleta.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  try {
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, "Solicitud demasiado grande.");
      }
      chunks.push(part.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "Solicitud no válida.");
  } finally { reader.releaseLock(); }
}
