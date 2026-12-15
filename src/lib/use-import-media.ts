"use client";

import { useEffect, useMemo, useState } from "react";
import { auth } from "./firebase";

const pattern = /\/api\/import\/media\?ref=[a-f0-9]{64}/g;
type Downloads = { key:string; urls:Map<string,string>; failed:boolean };

// Keep the Firestore model immutable. Blob URLs are for rendering only and expire
// with this projection, including refs inside serialized question content.
export function useImportMedia<T>(model:T, session:string | null, phase:string | null, identity=auth) {
  const keys = useMemo(() => [...new Set(JSON.stringify(model ?? null).match(pattern) ?? [])].join(","),[model]);
  const [attempt,setAttempt] = useState(0);
  const key = JSON.stringify([identity.app.name,session,phase,keys,attempt]);
  const [downloads,setDownloads] = useState<Downloads>();
  useEffect(() => {
    if (!keys || !phase) return;
    const controller = new AbortController();
    const urls = new Map<string,string>();
    async function download() {
      const token = await identity.currentUser?.getIdToken();
      if (!token) throw new Error();
      await Promise.all(keys.split(",").map(async path => {
        const response = await fetch(path + (session ? "&session=" + encodeURIComponent(session) : ""), {
          headers:{Authorization:"Bearer " + token},cache:"no-store",signal:controller.signal,redirect:"error",
        });
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (!controller.signal.aborted) urls.set(path,URL.createObjectURL(blob));
      }));
      if (!controller.signal.aborted) setDownloads({key,urls,failed:false});
    }
    download().catch(() => {
      if (controller.signal.aborted) return;
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
      setDownloads({key,urls:new Map(),failed:true});
    });
    return () => {
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  },[key,keys,phase,session,identity]);
  const data = useMemo(() => {
    if (!keys) return model;
    const urls = downloads?.key === key ? downloads.urls : undefined;
    function replace(value:unknown): unknown {
      if (typeof value === "string") return value.replace(pattern, path => urls?.get(path) ?? "");
      if (Array.isArray(value)) return value.map(replace);
      if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype)
        return Object.fromEntries(Object.entries(value).map(([field,item]) => [field,replace(item)]));
      return value;
    }
    return replace(model) as T;
  },[model,keys,downloads,key]);
  return {
    data,
    loading: Boolean(keys && phase && downloads?.key !== key),
    failed: downloads?.key === key && downloads.failed,
    retry: () => setAttempt(value => value + 1),
  };
}
