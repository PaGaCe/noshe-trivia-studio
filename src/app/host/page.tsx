"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type HostTest = {
  id: string;
  name: string;
  type: string;
  order: number;
  mediaUrl: string;
  mediaName: string;
  mediaType: string;
  participationMode: string;
};

function participationModeLabel(mode: string) {
  if (mode === "team") return "Por equipos";
  if (mode === "individual") return "Individual";
  if (mode === "oral") return "Oral / manual";
  return "";
}

type SessionState = "waiting" | "live" | "finished";
type Phase = "introduction" | "test" | "solution";

type HostTeam = { id: string; name: string; score: number };
type HostParticipant = { id: string; displayName: string; teamId: string | null; connected: boolean };
type HostAnswer = { id: string; value: string; authUid: string; teamId: string | null; reviewed: boolean };

export default function HostPage() {
  const [userId, setUserId] = useState("");
  const [sessionCode, setSessionCode] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionStatus, setSessionStatus] = useState<SessionState>("waiting");
  const [activeTestId, setActiveTestId] = useState("");
  const [activePhase, setActivePhase] = useState<Phase | null>(null);
const isSolutionPhase = activePhase === "solution";
  const [tests, setTests] = useState<HostTest[]>([]);
  const [teams, setTeams] = useState<HostTeam[]>([]);
  const [participants, setParticipants] = useState<HostParticipant[]>([]);
  const [answers, setAnswers] = useState<HostAnswer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
const [showAnswers, setShowAnswers] = useState(false);
  const [message, setMessage] = useState("");
const [solutionIndex, setSolutionIndex] = useState(0);
const [fadeOpacity, setFadeOpacity] = useState(1);
const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => onAuthStateChanged(auth, (user) => setUserId(user?.uid || "")), []);

  useEffect(() => {
    if (!sessionId) return;

    const unsubscribeTeams = onSnapshot(
      collection(db, "sessions", sessionId, "teams"),
      (snapshot) =>
        setTeams(
          snapshot.docs.map((team) => ({
            id: team.id,
            name: team.data().name || "Equipo",
            score: team.data().score || 0,
          })),
        ),
      () => setError("No se pudieron cargar los equipos."),
    );
    const unsubscribeParticipants = onSnapshot(
      collection(db, "sessions", sessionId, "participants"),
      (snapshot) =>
        setParticipants(
          snapshot.docs.map((participant) => ({
            id: participant.id,
            displayName: participant.data().displayName || "Participante",
            teamId: participant.data().teamId || null,
            connected: participant.data().connected !== false,
          })),
        ),
      () => setError("No se pudieron cargar los participantes."),
    );
    const unsubscribeAnswers = onSnapshot(
      collection(db, "sessions", sessionId, "answers"),
      (snapshot) =>
        setAnswers(
          snapshot.docs.map((answer) => ({
            id: answer.id,
            value: answer.data().value || "",
            authUid: answer.data().authUid || "",
            teamId: answer.data().teamId || null,
            reviewed: answer.data().reviewed === true,
          })),
        ),
      () => setError("No se pudieron cargar las respuestas."),
    );

    return () => {
      unsubscribeTeams();
      unsubscribeParticipants();
      unsubscribeAnswers();
    };
  }, [sessionId]);

  async function loadSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || sessionCode.length !== 6) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const sessionSnapshot = await getDocs(
        query(collection(db, "sessions"), where("hostId", "==", userId)),
      );
      const sessionDocument = sessionSnapshot.docs.find(
        (candidate) => candidate.data().accessCode === sessionCode,
      );

      if (!sessionDocument) {
        setError("No encontramos una sesión con ese código.");
        return;
      }

      // Si el usuario actual no es el creador de la sesión, indicarle que use /join /tv
      if (sessionDocument.data().hostId !== userId) {
        setError(
          "Solo el creador de la sesión puede acceder al modo presentador. " +
            "Únete desde /join o /tv como participante."
        );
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
            mediaUrl: testDocument.data().mediaUrl || "",
            mediaName: testDocument.data().mediaName || "",
            mediaType: testDocument.data().mediaType || "",
            participationMode: testDocument.data().participationMode || "",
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

  async function assignPoints(teamId: string, points: number) {
    if (!sessionId || !userId) return;

    setBusy(true);
    setError("");
    try {
      await addDoc(collection(db, "sessions", sessionId, "scores"), {
        sessionId,
        teamId,
        testId: activeTestId || null,
        points,
        note: "Asignación manual del presentador",
        assignedBy: userId,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "sessions", sessionId, "teams", teamId), {
        score: increment(points),
      });
    } catch (scoreError) {
      console.error(scoreError);
      setError("No se pudieron asignar los puntos.");
    } finally {
      setBusy(false);
    }
  }

  async function reviewAnswer(answer: HostAnswer, points: number) {
    if (!sessionId) return;
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await updateDoc(doc(db, "sessions", sessionId, "answers", answer.id), {
        reviewed: true,
        awardedPoints: points,
      });
      if (answer.teamId && points !== 0) {
        await assignPoints(answer.teamId, points);
      }
    } catch (reviewError) {
      console.error(reviewError);
      setError("No se pudo revisar la respuesta.");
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
                <Link href="/" className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10">
                  Volver al Studio
                </Link>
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
                        <p className="mt-1 text-xs text-[#829487]">
                          {test.type}
                          {test.participationMode
                            ? ` · ${participationModeLabel(test.participationMode)}`
                            : ""}
                        </p>
                        {test.mediaUrl && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#DCE9DF] px-2 py-1 text-[10px] font-black text-[#37664B]">
                            {test.mediaType.startsWith("image/") ? "🖼️ Imagen" : test.mediaType.startsWith("audio/") ? "🎵 Audio" : "🎬 Vídeo"}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => updateSession({ status: "live", activeTestId: test.id, activePhase: "introduction" })}
                        disabled={busy}
                        className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white disabled:opacity-40"
                      >
                        Activar
                      </button>
                    </div>
                    {test.mediaUrl && (
                      <div className="mt-4 overflow-hidden rounded-xl bg-[#F1EBDD] p-2">
                        {test.mediaType.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={test.mediaUrl} alt={test.mediaName || "Recurso de la prueba"} className="max-h-40 w-full rounded-lg object-contain" />
                        ) : test.mediaType.startsWith("audio/") ? (
                          <audio controls className="w-full" src={test.mediaUrl} />
                        ) : (
                          <video controls className="max-h-40 w-full rounded-lg" src={test.mediaUrl} />
                        )}
                        {test.mediaName && <p className="mt-2 truncate px-1 text-xs text-[#829487]">{test.mediaName}</p>}
                      </div>
                    )}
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
            <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-3xl bg-white/80 p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black">Marcador</h2>
                    <p className="mt-1 text-xs text-[#829487]">Asigna puntos manualmente al equipo seleccionado.</p>
                  </div>
                  <span className="rounded-full bg-[#DCE9DF] px-3 py-1 text-xs font-black text-[#37664B]">{teams.length} equipos</span>
                </div>
                <div className="mt-4 space-y-3">
                  {teams.map((team) => (
                    <div key={team.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#173F32]/10 p-4">
                      <div>
                        <h3 className="font-black">{team.name}</h3>
                        <p className="mt-1 text-2xl font-black text-[#E77D62]">{team.score} <span className="text-xs text-[#829487]">puntos</span></p>
                      </div>
                      <div className="flex gap-2">
                        {[1, 2, 5, 10].map((points) => (
                          <button key={points} onClick={() => assignPoints(team.id, points)} disabled={busy} className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                            +{points}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {teams.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#829487]">Todavía no hay equipos conectados.</p>}
                </div>
              </section>

              <section className="rounded-3xl bg-white/80 p-6">
                <h2 className="text-xl font-black">Participantes</h2>
                <p className="mt-1 text-xs text-[#829487]">{participants.length} personas en la sesión.</p>
                <div className="mt-4 space-y-2">
                  {participants.map((participant) => (
                    <div key={participant.id} className="flex items-center justify-between rounded-xl bg-[#F6EEDC] px-3 py-3 text-sm">
                      <span className="font-bold">{participant.displayName}</span>
                      <span className={`text-[10px] font-black uppercase ${participant.connected ? "text-[#37664B]" : "text-[#9B4E3D]"}`}>
                        {participant.connected ? "Conectado" : "Desconectado"}
                      </span>
                    </div>
                  ))}
                  {participants.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#829487]">Todavía no hay participantes.</p>}
                </div>
              </section>
            </div>
            <section className="mt-5 rounded-3xl bg-white/80 p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">Respuestas recibidas</h2>
                  <p className="mt-1 text-xs text-[#829487]">Revisa las respuestas y asigna puntos al equipo.</p>
                </div>
                <span className="rounded-full bg-[#F7EBCB] px-3 py-1 text-xs font-black text-[#96732D]">{answers.length} respuestas</span>
              </div>
              <div className="mt-4 space-y-3">
                {answers.map((answer) => (
                  <div key={answer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#173F32]/10 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{answer.value}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-[#829487]">
                        {answer.teamId ? teams.find((team) => team.id === answer.teamId)?.name || "Equipo" : "Individual"}
                        {answer.reviewed ? " · Revisada" : " · Pendiente"}
                      </p>
                    </div>
                    {!answer.reviewed && (
                      <div className="flex gap-2">
                        {[0, 1, 2, 5].map((points) => (
                          <button key={points} onClick={() => reviewAnswer(answer, points)} disabled={busy} className="rounded-lg bg-[#E8BE50] px-3 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">
                            {points === 0 ? "No" : `+${points}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {answers.length === 0 && <p className="rounded-xl bg-[#F6EEDC] p-4 text-sm text-[#829487]">Todavía no hay respuestas.</p>}
              </div>
            </section>
          </div>
        )}

        {(message || error) && (
          <p role={error ? "alert" : "status"} className={`mt-5 max-w-xl rounded-xl p-3 text-xs font-bold ${message ? "bg-[#DCE9DF] text-[#37664B]" : "bg-[#FBE5DF] text-[#9B4E3D]"}`}>
            {message || error}
          </p>
        )}
      </div>
    </main>
  );
}
