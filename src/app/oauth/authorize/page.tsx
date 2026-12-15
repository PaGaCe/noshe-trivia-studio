"use client";

import { useEffect, useState } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";

const labels:Record<string,string> = {
  "studio:read":"Leer catálogo y guías de generación.",
  "studio:drafts":"Crear, guardar y validar borradores de esta conexión.",
  "studio:media":"Incorporar archivos privados al borrador.",
  "studio:history":"Comprobar repeticiones sin mostrar el historial.",
  "studio:confirm":"Guardar concursos en Mis concursos.",
  offline_access:"Renovar el acceso durante un máximo de 30 días.",
};
async function send(action:string,user?:User) {
  const response=await fetch("/oauth/consent",{method:"POST",headers:{"Content-Type":"application/json",
    ...(user?{Authorization:"Bearer "+await user.getIdToken()}: {})},
    body:JSON.stringify({action,query:location.search})});
  if (!response.ok) throw new Error();
  return response.json();
}

export default function Consent() {
  const [user,setUser]=useState<User|null>(null);
  const [permissions,setPermissions]=useState<string[]>([]);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    if (location.search) send("inspect").then(data=>setPermissions(data.scopes))
      .catch(()=>setMessage("Solicitud de conexión no válida."));
    return onAuthStateChanged(auth,u=>setUser(u?.isAnonymous?null:u));
  },[]);
  async function act(action:string) {
    setBusy(true);
    try {
      if (action==="login") {
        await signInWithPopup(auth,new GoogleAuthProvider());
        setMessage("");
      } else if (user) {
        const result=await send(action,user);
        if (result.redirect) location.replace(result.redirect);
        else { setMessage("Acceso revocado."); setPermissions([]); }
      }
    } catch { setMessage("No se pudo completar. Vuelve a identificarte y repite la operación."); }
    finally { setBusy(false); }
  }
  const button=(action:string,label:string)=><button disabled={busy} onClick={()=>act(action)}
    className="cursor-pointer rounded-full bg-yellow-300 px-5 py-3 font-bold text-emerald-950 disabled:opacity-50">{label}</button>;
  return <main className="min-h-screen bg-emerald-950 p-7 text-amber-50">
    <section className="mx-auto mt-12 max-w-xl space-y-5 rounded-3xl border border-emerald-700 p-7">
      <h1 className="text-3xl font-bold">¡Noshe de Trivia! · ChatGPT</h1>
      {user && <p>Cuenta de Studio · {user.email ?? user.displayName}</p>}
      {permissions.length>0 && <>
        <p>Esta conexión sustituirá a la anterior. ChatGPT podrá usar los siguientes permisos.</p>
        <ul className="list-disc space-y-2 pl-5">{permissions.map(p=><li key={p}>{labels[p]}</li>)}</ul>
        <p>ChatGPT puede mostrar argumentos de llamadas, incluidas preguntas y soluciones. Autoriza solo si has iniciado esta conexión.</p>
      </>}
      <div className="flex flex-wrap gap-3">
        {user && permissions.length>0 && <>{button("approve","Autorizar")}{button("reject","Denegar")}</>}
        {user && !permissions.length && button("disconnect","Revocar acceso de ChatGPT")}
        {button("login",user?"Volver a identificarme":"Entrar con Google")}
      </div>
      <p role="status">{message}</p>
    </section>
  </main>;
}
