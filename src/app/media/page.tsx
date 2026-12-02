"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, User } from "firebase/auth";
import {
  deleteObject,
  getDownloadURL,
  getMetadata,
  listAll,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { auth, storage } from "@/lib/firebase";

type MediaAsset = { name: string; url: string; contentType: string };

export default function MediaPage() {
  const [user, setUser] = useState<User | null>(null);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  useEffect(() => {
    if (!user) return;

    const userId = user.uid;
    let active = true;
    async function loadAssets() {
      try {
        const directory = ref(storage, `users/${userId}/media`);
        const entries = await listAll(directory);
        const loadedAssets = await Promise.all(
          entries.items.map(async (entry) => {
            const [url, metadata] = await Promise.all([
              getDownloadURL(entry),
              getMetadata(entry),
            ]);
            return {
              name: entry.name,
              url,
              contentType: metadata.contentType || "application/octet-stream",
            };
          }),
        );
        if (active) setAssets(loadedAssets);
      } catch (loadError) {
        console.error(loadError);
        setError("No se pudieron cargar tus recursos multimedia.");
      }
    }

    loadAssets();
    return () => {
      active = false;
    };
  }, [user]);

  async function signIn() {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (signInError) {
      console.error(signInError);
      setError("No se pudo iniciar sesión con Google.");
    }
  }

  async function uploadMedia(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setMessage("");
    setError("");
    if (file.size > 50 * 1024 * 1024) {
      setError("El archivo supera el límite de 50 MB.");
      event.target.value = "";
      return;
    }

    setBusy(true);
    setUploadProgress(0);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const storageReference = ref(storage, `users/${user.uid}/media/${Date.now()}-${safeName}`);
      await new Promise<void>((resolve, reject) => {
        const uploadTask = uploadBytesResumable(storageReference, file, {
          contentType: file.type,
        });

        uploadTask.on(
          "state_changed",
          (snapshot) => {
            setUploadProgress(
              Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
            );
          },
          reject,
          resolve,
        );
      });
      const [url, metadata] = await Promise.all([
        getDownloadURL(storageReference),
        getMetadata(storageReference),
      ]);
      setAssets((previous) => [
        ...previous,
        { name: storageReference.name, url, contentType: metadata.contentType || file.type },
      ]);
      setMessage("Recurso subido correctamente.");
    } catch (uploadError) {
      console.error(uploadError);
      setError("No se pudo subir el recurso. Comprueba las reglas de Storage.");
    } finally {
      setBusy(false);
      setUploadProgress(0);
      event.target.value = "";
    }
  }

  async function removeMedia(asset: MediaAsset) {
    if (!user || !window.confirm(`¿Eliminar «${asset.name}»?`)) return;

    setMessage("");
    setError("");
    try {
      await deleteObject(ref(storage, `users/${user.uid}/media/${asset.name}`));
      setAssets((previous) => previous.filter((item) => item.name !== asset.name));
    } catch (deleteError) {
      console.error(deleteError);
      setError("No se pudo eliminar el recurso.");
    }
  }

  return (
    <main className="min-h-screen bg-[#F6EEDC] px-5 py-8 text-[#173F32] md:px-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-bold text-[#829487] hover:text-[#173F32]">← Volver al Studio</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#829487]">Biblioteca</p>
            <h1 className="mt-2 text-3xl font-black md:text-4xl">Recursos multimedia</h1>
            <p className="mt-2 text-sm text-[#718176]">Guarda imágenes, audios y vídeos propios o con licencia.</p>
          </div>
          {user ? (
            <label className="cursor-pointer rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32]">
              {busy ? "Subiendo..." : "Subir recurso"}
              <input type="file" accept="image/*,audio/*,video/*" onChange={uploadMedia} disabled={busy} className="sr-only" />
            </label>
          ) : (
            <button onClick={signIn} className="rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32]">Entrar con Google</button>
          )}
        </div>

        {(message || error) && <p role={error ? "alert" : "status"} className={`mt-5 rounded-xl p-3 text-xs font-bold ${error ? "bg-[#FBE5DF] text-[#9B4E3D]" : "bg-[#DCE9DF] text-[#37664B]"}`}>{error || message}</p>}
        {busy && (
          <div className="mt-5" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}>
            <div className="mb-1 flex justify-between text-xs font-bold text-[#718176]">
              <span>Subiendo recurso...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#DCE9DF]">
              <div className="h-full rounded-full bg-[#173F32] transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {!user ? (
          <div className="mt-10 rounded-3xl bg-white/70 p-10 text-center">
            <span className="text-5xl">🖼️</span>
            <h2 className="mt-4 text-2xl font-black">Inicia sesión para ver tus recursos</h2>
          </div>
        ) : assets.length === 0 ? (
          <div className="mt-10 rounded-3xl border-2 border-dashed border-[#A9B8AA] bg-white/40 p-12 text-center">
            <span className="text-5xl">🎞️</span>
            <h2 className="mt-4 text-xl font-black">Todavía no tienes recursos</h2>
            <p className="mt-2 text-sm text-[#829487]">Sube el primero para usarlo en tus concursos.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <article key={asset.name} className="overflow-hidden rounded-2xl bg-white/80 shadow-sm">
                {asset.contentType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={asset.url} alt={asset.name} className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-[#DCE9DF] text-5xl">{asset.contentType.startsWith("audio/") ? "🎵" : "🎬"}</div>
                )}
                <div className="p-4">
                  <p className="truncate text-sm font-bold" title={asset.name}>{asset.name}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <a href={asset.url} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#557665] hover:text-[#173F32]">Abrir recurso</a>
                    <button onClick={() => removeMedia(asset)} className="text-xs font-bold text-[#9B4E3D]">Eliminar</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
