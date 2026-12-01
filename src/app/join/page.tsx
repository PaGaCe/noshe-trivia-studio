"use client";

import { useState } from "react";
import { signInAnonymously } from "firebase/auth";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function JoinPage() {
  const [sessionCode, setSessionCode] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("session") || "",
  );
  const [displayName, setDisplayName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function joinSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sessionCode || !displayName.trim()) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const credential = await signInAnonymously(auth);
      const sessionQuery = query(
        collection(db, "sessions"),
        where("accessCode", "==", sessionCode),
        where("status", "==", "waiting"),
      );
      const sessionSnapshot = await getDocs(sessionQuery);
      const sessionDocument = sessionSnapshot.docs[0];

      if (!sessionDocument) {
        setError("No encontramos una sesión abierta con ese código.");
        return;
      }

      let teamId: string | null = null;
      if (teamName.trim()) {
        const team = await addDoc(
          collection(db, "sessions", sessionDocument.id, "teams"),
          {
            sessionId: sessionDocument.id,
            name: teamName.trim(),
            score: 0,
            createdBy: credential.user.uid,
            createdAt: serverTimestamp(),
          },
        );
        teamId = team.id;
      }

      await addDoc(
        collection(db, "sessions", sessionDocument.id, "participants"),
        {
          sessionId: sessionDocument.id,
          authUid: credential.user.uid,
          displayName: displayName.trim(),
          teamId,
          connected: true,
          joinedAt: serverTimestamp(),
        },
      );

      setMessage("Te has unido correctamente. Espera las instrucciones del presentador.");
    } catch (joinError) {
      console.error(joinError);
      setError("No se pudo entrar. Comprueba que Anonymous está habilitado en Firebase.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6EEDC] px-5 py-10 text-[#173F32]">
      <section className="w-full max-w-md rounded-3xl bg-white/80 p-7 text-center shadow-xl shadow-[#173F32]/10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8BE50] text-3xl">
          🎉
        </div>
        <p className="mt-6 text-xs font-black uppercase tracking-widest text-[#829487]">
          ¡Noshe de Trivia!
        </p>
        <h1 className="mt-2 text-3xl font-black">Únete a la sesión</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#718176]">
          Escanea el QR del presentador o introduce el código que aparece en pantalla.
        </p>

        <form onSubmit={joinSession}>
          <label className="mt-7 block text-left text-xs font-bold uppercase tracking-wider text-[#829487]">
            Código de sesión
            <input
              value={sessionCode}
              onChange={(event) => setSessionCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="000000"
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] px-4 py-4 text-center text-2xl font-black tracking-[0.3em] outline-none focus:border-[#173F32]"
            />
          </label>

          <label className="mt-4 block text-left text-xs font-bold uppercase tracking-wider text-[#829487]">
            Tu nombre
            <input
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Ej. Pablo"
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
            />
          </label>

          <label className="mt-4 block text-left text-xs font-bold uppercase tracking-wider text-[#829487]">
            Equipo (opcional)
            <input
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              placeholder="Ej. Los Trivialistas"
              className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
            />
          </label>

          <button
            type="submit"
            disabled={busy || sessionCode.length !== 6 || !displayName.trim()}
            className="mt-6 w-full rounded-xl bg-[#173F32] px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Entrando..." : "Unirme a la sesión"}
          </button>
        </form>

        {(message || error) && (
          <p className={`mt-4 rounded-xl p-3 text-xs font-bold ${message ? "bg-[#DCE9DF] text-[#37664B]" : "bg-[#FBE5DF] text-[#9B4E3D]"}`}>
            {message || error}
          </p>
        )}
      </section>
    </main>
  );
}
