import { useState } from "react";
import { auth } from "@/lib/firebase";

export function PerformanceMove({ sessionId, turnId, action }: { sessionId: string; turnId: string; action: "correct" | "skip" | "invalid" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error("Vuelve a entrar en la sesión.");
      const response = await fetch("/api/performance", {
        method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, turnId, action }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "No se pudo actualizar la tarjeta.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo actualizar la tarjeta.");
    } finally { setBusy(false); }
  }
  return <div><button type="button" disabled={busy} onClick={() => void submit()}
    className="rounded-lg bg-[#E8BE50] px-4 py-2 font-black text-[#173F32] disabled:opacity-50">
    {action === "correct" ? "Validar acierto" : action === "skip" ? "Pasar tarjeta" : "Marcar como errónea"}
  </button>{error && <p role="alert">{error}</p>}</div>;
}
