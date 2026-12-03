import Image from "next/image";
import type { PresentationScene } from "@/lib/presentation-scenes";

const mascots: Partial<Record<PresentationScene, string>> = {
  pencil: "/images/presentaciones/mascota-escribiendo.webp",
  book: "/images/bienvenida-tv/mascota-azul.png",
  film: "/images/presentaciones/mascota-cine.webp",
  steps: "/images/presentaciones/mascota-bajando.webp",
};

export function PresentationMascot({ scene }: { scene: PresentationScene }) {
  const src = mascots[scene];
  if (!src) return null;

  return (
    <div className="noshe-intro-mascot">
      <Image
        src={src}
        alt=""
        fill
        loading="eager"
        sizes="(max-width: 640px) 26vw, (max-width: 1200px) 24vw, 400px"
      />
    </div>
  );
}
