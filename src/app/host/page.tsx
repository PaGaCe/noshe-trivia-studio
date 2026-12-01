"use client";

import { useEffect, useState } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type HostTest = {
  id: string;
  name: string;
  type: string;
  order: number;
};

type SessionState = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "solution";

export default function HostPage() {
  const [userId, setUserId] = useState("");
  const [sessionCode, setSessionCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionStatus, setSessionStatus] = useState<SessionState>("waiting");
  const [activeTestId, setActiveTestId] = useState("");
  const [activePhase, setActivePhase] = useState<Phase | null>(null);
  const [tests, setTests] = useState<HostTest[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => onAuthStateChanged(auth, (user) => setUserId(user?.uid || "")), []);

  async function loadSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || sessionCode.length !== 6) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const sessionSnapshot = await getDocs(
        query(collection(db, "sessions"), where("accessCode", "==", sessionCode)),
      );
      const sessionDocument = sessionSnapshot.docs.find(
        (candidate) => candidate.data().hostId === userId,
      );

      if (!sessionDocument) {
        setError("No encontramos una sesión tuya con ese código.");
        return;
      }

      const session = sessionDocument.data();
      const testSnapshot = await getDocs(
        collection(db, "contests", session.contestId, "tests"),
      );

      setSessionId(sessionDocument.id);
      setSessionStatus(session.status);
      setActiveTestId(session.activeTestId || "");
      setActivePhase(session.activePhase || null);
      setTests(
        testSnapshot.docs
          .map((testDocument) => ({
            id: testDocument.id,
            name: testDocument.data().name || "Prueba sin nombre",
            type: testDocument.data().type || "",
            order: testDocument.data().order ?? 0,
          }))
          .sort((first, second) => first.order - second.order),
      );
      setMessage("Sesión cargada. Ya puedes controlar el concurso.");
    } catch (loadError) {
      console.error(loadError);
      setError("No se pudo cargar la sesión. Comprueba las reglas de Firestore.");
    } finally {
      setBusy(false);
    }
  }

  async function updateSession(updates: {
    status?: SessionState;
    activeTestId?: string | null;
    activePhase?: Phase | null;
  }) {
    if (!sessionId) return;

    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(db, "sessions", sessionId), {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      if (updates.status) setSessionStatus(updates.status);
      if (updates.activeTestId !== undefined) setActiveTestId(updates.activeTestId || "");
      if (updates.activePhase !== undefined) setActivePhase(updates.activePhase);
    } catch (updateError) {
      console.error(updateError);
      setError("No se pudo actualizar la sesión.");
    } finally {
      setBusy(false);
    }
  }

  async function enterGoogle() {
    setError("");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (signInError) {
      console.error(signInError);
      setError("No se pudo iniciar sesión con Google.");
    }
  }

  return (
    <main className="min-h-screen bg-[#F6EEDC] px-5 py-8 text-[#173F32] md:px-10">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-black uppercase tracking-widest text-[#829487]">¡Noshe de Trivia! / Host</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black md:text-4xl">Control del presentador</h1>
            <p className="mt-2 text-sm text-[#718176]">Activa pruebas y avanza entre sus fases.</p>
          </div>
          {!userId && (
            <button onClick={enterGoogle} className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black">
              Entrar con Google
            </button>
          )}
        </div>

        {!sessionId ? (
          <form onSubmit={loadSession} className="mt-8 max-w-md rounded-3xl bg-white/80 p-6 shadow-lg">
            <label className="block text-xs font-black uppercase tracking-wider text-[#829487]">
              Código de sesión
              <input
                required
                value={sessionCode}
                onChange={(event) => setSessionCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                placeholder="000000"
                className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] px-4 py-4 text-center text-2xl font-black tracking-[0.3em] outline-none focus:border-[#173F32]"
              />
            </label>
            <button
              type="submit"
              disabled={!userId || busy || sessionCode.length !== 6}
              className="mt-5 w-full rounded-xl bg-[#173F32] px-5 py-3 text-sm font-black text-white disabled:opacity-40"
            >
              {busy ? "Cargando..." : "Abrir control"}
            </button>
          </form>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
            <section className="rounded-3xl bg-[#173F32] p-6 text-[#F6EEDC]">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">Sesión {sessionCode}</p>
              <h2 className="mt-2 text-3xl font-black">
                {sessionStatus === "waiting" ? "Esperando jugadores" : sessionStatus === "live" ? "En directo" : "Finalizada"}
              </h2>
              <p className="mt-2 text-sm text-[#D7E1D8]">{tests.length} pruebas disponibles.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  onClick={() => updateSession({ status: "finished", activeTestId: null, activePhase: null })}
                  disabled={busy}
                  className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10 disabled:opacity-40"
                >
                  Finalizar sesión
                </button>
                <a href="/studio" className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10">
                  Volver al Studio
                </a>
              </div>
            </section>

            <section className="rounded-3xl bg-white/80 p-6">
              <h2 className="text-xl font-black">Pruebas</h2>
              <div className="mt-4 space-y-3">
                {tests.map((test, index) => (
                  <div key={test.id} className={`rounded-2xl border p-4 ${activeTestId === test.id ? "border-[#E8BE50] bg-[#F7EBCB]" : "border-[#173F32]/10"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-wider text-[#829487]">Prueba {index + 1}</p>
                        <h3 className="mt-1 font-black">{test.name}</h3>
                        <p className="mt-1 text-xs text-[#829487]">{test.type}</p>
                      </div>
                      <button
                        onClick={() => updateSession({ status: "live", activeTestId: test.id, activePhase: "introduction" })}
                        disabled={busy}
                        className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white disabled:opacity-40"
                      >
                        Activar
                      </button>
                    </div>
                    {activeTestId === test.id && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#173F32]/10 pt-3">
                        {(["introduction", "test", "solution"] as Phase[]).map((phase) => (
                          <button
                            key={phase}
                            onClick={() => updateSession({ status: "live", activePhase: phase })}
                            className={`rounded-lg px-3 py-2 text-xs font-bold ${activePhase === phase ? "bg-[#E8BE50] text-[#173F32]" : "bg-white text-[#718176]"}`}
                          >
                            {phase === "introduction" ? "Introducción" : phase === "test" ? "Prueba" : "Solución"}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {(message || error) && (
          <p className={`mt-5 max-w-xl rounded-xl p-3 text-xs font-bold ${message ? "bg-[#DCE9DF] text-[#37664B]" : "bg-[#FBE5DF] text-[#9B4E3D]"}`}>
            {message || error}
          </p>
        )}
      </div>
    </main>
  );
}
