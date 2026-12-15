"use client";

import { useImportMedia } from "@/lib/use-import-media";

export function OwnerImage({src,alt,className}:{src:string;alt:string;className:string}) {
  const {data:url,failed} = useImportMedia(src,null,"owner");
  if (failed) return <p role="alert">No se pudo cargar la imagen privada.</p>;
  if (!url) return <p>Cargando imagen…</p>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={className} />;
}
