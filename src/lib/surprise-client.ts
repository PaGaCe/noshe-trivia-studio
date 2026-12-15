"use client";

import { useEffect, useState } from "react";
import type { Auth } from "firebase/auth";
import { collection, doc, onSnapshot, query, setDoc, where, writeBatch, type DocumentData, type DocumentReference, type Firestore } from "firebase/firestore";
import { auth, db } from "./firebase";

export function liveDocument(id:string,surprise:boolean,firestore=db) {
  return surprise ? doc(firestore,"sessions",id,"stage","current") : doc(firestore,"sessions",id);
}

export async function surpriseCommand(body:Record<string,unknown>,identity:Auth=auth) {
  const token = await identity.currentUser?.getIdToken();
  if (!token) throw new Error("Vuelve a iniciar sesión.");
  const response = await fetch("/api/surprise",{
    method:"POST",cache:"no-store",redirect:"error",body:JSON.stringify(body),
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "No se pudo completar la acción.");
  return result as {id:string;accessCode:string;ticket?:string;status?:string;settings?:DocumentData};
}

// The conventional query cannot enumerate protected rooms. The server verifies
// the lobby code or the one-use display ticket before returning a room identifier.
export const surpriseQaClient = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_CONTEST_IMPORT_QA === "true";
export async function resolveSurpriseRoom(code:string,role:"player"|"tv",ticket?:string|null,client:{auth:Auth;db:Firestore}={auth,db}) {
  if (!surpriseQaClient) return;
  const {id,status,settings} = await surpriseCommand({action:"resolve",code,role,ticket},client.auth);
  return {id,ref:doc(client.db,"sessions",id),data:():DocumentData => ({status,settings,surprise:true})};
}

// The receipt is deliberately separate from the answer. Rules bind it to the
// same write, so progress can be observed without granting a read of the text.
export async function saveSingleAnswer(ref:DocumentReference,answer:DocumentData,surprise:boolean) {
  if (!surprise) return setDoc(ref,answer);
  const batch = writeBatch(db);
  batch.set(ref,answer);
  batch.set(doc(ref.parent.parent!, "receipts",ref.id),{
    testId:answer.testId,teamId:answer.teamId,clueId:answer.pasitoClueId ?? "",
  });
  await batch.commit();
}

export function useSurpriseProgress(sessionId:string,testId:string,clueId:string,enabled:boolean,firestore=db) {
  const scope = JSON.stringify([sessionId,testId,clueId]);
  const [progress,setProgress] = useState<{scope:string;teamIds:string[];count:number}>();
  useEffect(() => {
    if (!enabled || !sessionId || !testId) return;
    return onSnapshot(query(collection(firestore,"sessions",sessionId,"receipts"),where("testId","==",testId)), snapshot => {
      const current = snapshot.docs.filter(doc => doc.get("clueId") === clueId);
      setProgress({scope,teamIds:current.map(doc => doc.get("teamId")),count:current.length});
    },() => setProgress(undefined));
  },[enabled,scope,sessionId,testId,clueId,firestore]);
  return progress?.scope === scope ? progress : {teamIds:[],count:0};
}
