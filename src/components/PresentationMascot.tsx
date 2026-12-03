import Image from "next/image";
import type { PresentationScene } from "@/lib/presentation-scenes";

type MascotMotion = "arrive" | "beat" | "bow" | "land" | "lift" | "peek" | "pull" | "search" | "signal" | "study" | "twirl";

type Mascot = { src: string; motion?: MascotMotion };

const mascots: Partial<Record<PresentationScene, Mascot>> = {
  pencil: { src: "/images/presentaciones/mascota-escribiendo.webp" },
  book: { src: "/images/bienvenida-tv/mascota-azul.png" },
  film: { src: "/images/presentaciones/mascota-cine.webp" },
  steps: { src: "/images/presentaciones/mascota-bajando.webp" },
  logo: { src: "/images/presentaciones/personajes/busqueda/exploradora-lupa.png", motion: "search" },
  curtain: { src: "/images/presentaciones/personajes/escena/acrobata-coral.png", motion: "bow" },
  chain: { src: "/images/presentaciones/personajes/movimiento/saludo-dos-dedos.png", motion: "signal" },
  ordering: { src: "/images/presentaciones/personajes/movimiento/lapiz-gigante.png", motion: "signal" },
  audio: { src: "/images/presentaciones/personajes/escena/oyente-azul.png", motion: "beat" },
  suspense: { src: "/images/presentaciones/personajes/ideas/interrogante.png", motion: "peek" },
  anagram: { src: "/images/presentaciones/personajes/ideas/pulgar-arriba.png", motion: "signal" },
  dictionary: { src: "/images/presentaciones/personajes/ideas/lector-libro-amarillo.png", motion: "study" },
  puzzle: { src: "/images/presentaciones/personajes/ideas/pensador-hoja.png", motion: "study" },
  translation: { src: "/images/presentaciones/personajes/busqueda/explorador-sombrero.png", motion: "search" },
  spotlight: { src: "/images/presentaciones/personajes/busqueda/detective-gafas.png", motion: "search" },
  list: { src: "/images/presentaciones/personajes/ideas/pila-de-libros.png", motion: "arrive" },
  remix: { src: "/images/presentaciones/personajes/movimiento/corredor.png", motion: "twirl" },
  karaoke: { src: "/images/presentaciones/personajes/escena/megafono.png", motion: "beat" },
  map: { src: "/images/presentaciones/personajes/busqueda/estrella-lupa.png", motion: "land" },
  updown: { src: "/images/presentaciones/personajes/movimiento/carteles.png", motion: "lift" },
  price: { src: "/images/presentaciones/personajes/escena/salto-monedero.png", motion: "land" },
  matching: { src: "/images/presentaciones/personajes/movimiento/acrobata-lazo.webp", motion: "pull" },
};

export function PresentationMascot({ scene }: { scene: PresentationScene }) {
  const mascot = mascots[scene];
  if (!mascot) return null;

  return (
    <div
      className={`noshe-intro-mascot${mascot.motion ? " noshe-intro-mascot--sticker" : ""}`}
      data-mascot-motion={mascot.motion}
    >
      <Image
        src={mascot.src}
        alt=""
        fill
        loading="eager"
        sizes="(max-width: 640px) 26vw, (max-width: 1200px) 24vw, 400px"
      />
    </div>
  );
}
