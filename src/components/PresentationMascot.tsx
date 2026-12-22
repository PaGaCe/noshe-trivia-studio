import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";
import type { PresentationScene } from "@/lib/presentation-scenes";
import logo from "../../public/images/presentaciones/mascotas/tu-logo-me-suena.webp";
import eyes from "../../public/images/presentaciones/mascotas/tiene-los-ojos-de-la-madre.webp";
import curtain from "../../public/images/presentaciones/mascotas/adivina-la-pelicula.webp";
import chain from "../../public/images/presentaciones/mascotas/reaccion-en-cadena.webp";
import ordering from "../../public/images/presentaciones/mascotas/el-orden-de-los-factores.webp";
import audio from "../../public/images/presentaciones/mascotas/como-decia.webp";
import suspense from "../../public/images/presentaciones/mascotas/que-pasara.webp";
import anagram from "../../public/images/presentaciones/mascotas/la-palabreja.webp";
import dictionary from "../../public/images/presentaciones/mascotas/esta-se-las-trae.webp";
import puzzle from "../../public/images/presentaciones/mascotas/de-sentido-comun.webp";
import translation from "../../public/images/presentaciones/mascotas/la-peruanada.webp";
import spotlight from "../../public/images/presentaciones/mascotas/mil-ojos-quiero.webp";
import list from "../../public/images/presentaciones/mascotas/la-lista.webp";
import remix from "../../public/images/presentaciones/mascotas/batidora-musical.webp";
import karaoke from "../../public/images/presentaciones/mascotas/al-pie-de-la-letra.webp";
import map from "../../public/images/presentaciones/mascotas/geoguessr.webp";
import updown from "../../public/images/presentaciones/mascotas/uno-arriba-uno-abajo.webp";
import price from "../../public/images/presentaciones/mascotas/el-precio-justo.webp";
import matching from "../../public/images/presentaciones/mascotas/la-union.webp";
import pencil from "../../public/images/presentaciones/mascotas/alto-el-lapiz.webp";
import book from "../../public/images/presentaciones/mascotas/culturetas.webp";
import film from "../../public/images/presentaciones/mascotas/cinefilos.webp";
import steps from "../../public/images/presentaciones/mascotas/pasito-a-pasito.webp";
import news from "../../public/images/presentaciones/mascotas/fake-news.webp";
import intruder from "../../public/images/presentaciones/mascotas/among-us.webp";
import riddle from "../../public/images/presentaciones/mascotas/adivina-adivinanza.webp";
import school from "../../public/images/presentaciones/mascotas/la-vuelta-al-cole.webp";
import lastStanding from "../../public/images/presentaciones/mascotas/el-ultimo-en-pie.webp";
import telephone from "../../public/images/presentaciones/mascotas/telefono-roto-v2.webp";
import drawing from "../../public/images/presentaciones/mascotas/a-lo-picasso.webp";
import mime from "../../public/images/presentaciones/mascotas/cine-para-sordos.webp";
import silhouette from "../../public/images/presentaciones/mascotas/yo-a-ti-te-conozco.webp";
import topTen from "../../public/images/presentaciones/mascotas/top-10.webp";
import taboo from "../../public/images/presentaciones/mascotas/tabu.webp";
import auction from "../../public/images/presentaciones/mascotas/la-subasta.webp";
import potato from "../../public/images/presentaciones/mascotas/la-patata-caliente.webp";
import connections from "../../public/images/presentaciones/mascotas/la-conexion-oculta.webp";
import safe from "../../public/images/presentaciones/mascotas/el-codigo-secreto.webp";
import advert from "../../public/images/presentaciones/mascotas/publicidad-encubierta.webp";

type MascotMotion = "arrive" | "beat" | "bow" | "land" | "lift" | "peek" | "pull" | "search" | "signal" | "skid" | "steps" | "study" | "twirl";

type Mascot = { src: StaticImageData; motion: MascotMotion };

const mascots: Record<PresentationScene, Mascot> = {
  pencil: { src: pencil, motion: "skid" },
  book: { src: book, motion: "study" },
  film: { src: film, motion: "bow" },
  steps: { src: steps, motion: "steps" },
  logo: { src: logo, motion: "search" },
  eyes: { src: eyes, motion: "study" },
  curtain: { src: curtain, motion: "bow" },
  chain: { src: chain, motion: "signal" },
  ordering: { src: ordering, motion: "signal" },
  audio: { src: audio, motion: "beat" },
  suspense: { src: suspense, motion: "peek" },
  anagram: { src: anagram, motion: "signal" },
  dictionary: { src: dictionary, motion: "study" },
  puzzle: { src: puzzle, motion: "study" },
  translation: { src: translation, motion: "search" },
  spotlight: { src: spotlight, motion: "search" },
  list: { src: list, motion: "arrive" },
  remix: { src: remix, motion: "twirl" },
  karaoke: { src: karaoke, motion: "beat" },
  map: { src: map, motion: "land" },
  updown: { src: updown, motion: "lift" },
  price: { src: price, motion: "land" },
  matching: { src: matching, motion: "pull" },
  news: { src: news, motion: "study" },
  intruder: { src: intruder, motion: "search" },
  riddle: { src: riddle, motion: "peek" },
  school: { src: school, motion: "study" },
  drawing: { src: drawing, motion: "signal" },
  "last-standing": { src: lastStanding, motion: "signal" },
  telephone: { src: telephone, motion: "signal" },
  mime: { src: mime, motion: "pull" },
  silhouette: { src: silhouette, motion: "search" },
  "top-ten": { src: topTen, motion: "lift" },
  taboo: { src: taboo, motion: "peek" },
  auction: { src: auction, motion: "land" },
  potato: { src: potato, motion: "twirl" },
  connections: { src: connections, motion: "study" },
  safe: { src: safe, motion: "search" },
  advert: { src: advert, motion: "bow" },
};

export function PresentationMascot({ scene }: { scene: PresentationScene }) {
  const mascot = mascots[scene];
  const style = { "--mascot-ratio": mascot.src.width / mascot.src.height } as CSSProperties;

  return (
    <div
      className="noshe-intro-mascot noshe-intro-mascot--sticker"
      data-mascot-motion={mascot.motion}
      style={style}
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
