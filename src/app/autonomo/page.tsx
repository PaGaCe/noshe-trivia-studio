import { Suspense } from "react";
import { AutonomousGame } from "@/components/AutonomousGame";

export default function Page() {
  return <Suspense fallback={<p>Cargando partida…</p>}><AutonomousGame /></Suspense>;
}
