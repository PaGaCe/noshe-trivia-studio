import Image from "next/image";
import { CircleSlash, ListOrdered, Smartphone, Trophy, Users } from "lucide-react";
import type { CSSProperties } from "react";
import { lookColors, motionTiming, readableAccent, type AmbienceSettings, type DesignSettings } from "@/lib/contest-look";
import type { OpeningScreen } from "@/lib/contest-opening";
import { readPresentationSettings } from "@/lib/domain";
import orangeMusician from "../../public/images/bienvenida-tv/banda-naranja.webp";
import greenMusician from "../../public/images/bienvenida-tv/banda-verde.webp";
import purpleMusician from "../../public/images/bienvenida-tv/banda-violeta.webp";
import { PresentationPlayback } from "./PresentationPlayback";

type Props = {
  screen: Exclude<OpeningScreen, "lobby">;
  title: string;
  subtitle: string;
  testCount: number;
  design: DesignSettings;
  ambience: AmbienceSettings;
  preview?: boolean;
};

const confetti = [
  [7, 18, 30], [16, 36, -22], [8, 63, 50], [23, 55, 53], [12, 88, -60],
  [31, 15, -36], [38, 48, 36], [70, 18, 38], [84, 36, -35], [91, 13, 55],
  [75, 52, -56], [94, 60, 42], [86, 78, -70], [70, 88, 55], [47, 91, -39],
] as const;
const openingBand = [orangeMusician, greenMusician, purpleMusician];

export function ContestOpening({ screen, title, subtitle, testCount, design, ambience, preview }: Props) {
  const Heading = preview ? "h3" : "h1";
  const name = title.trim() || "¡Noshe de Trivia!";
  const rules = [
    { Icon: Users, text: "Formad equipos" },
    { Icon: ListOrdered, text: testCount === 1 ? "1 prueba" : `${testCount} pruebas` },
    { Icon: CircleSlash, text: "Cero trampas" },
    { Icon: Trophy, text: "El presentador anota los puntos" },
    { Icon: Smartphone, text: "Piloto sin puntos · responde el anfitrión" },
  ];
  return (
    <section aria-label={screen === "welcome" ? "Bienvenida al concurso" : "Normas del concurso"}
      className="noshe-opening"
      data-opening={screen}
      data-contest-motion={ambience.animations ? "on" : "off"}
      style={{ ...lookColors(design), ...motionTiming(ambience),
        "--opening-ink": readableAccent(design.backgroundColor, design.primaryColor),
        "--opening-subtitle": design.subtitleColor,
        "--opening-title-size": name.length > 72 ? "8cqw" : name.length > 38 ? "10cqw" : "13cqw",
        "--opening-title": readableAccent(design.accentColor, design.primaryColor),
      } as CSSProperties}>
      <div className="noshe-opening__confetti" aria-hidden="true">
        {confetti.map(([x, y, angle], index) => <i key={x + "/" + y}
          style={{ "--x": x + "%", "--y": y + "%", "--angle": angle + "deg", "--delay": index * 36 + "ms" } as CSSProperties} />)}
      </div>
      {screen === "welcome" ? (
        <div className="noshe-opening__welcome">
          <div className="noshe-opening__heading">
            <Heading>{name}</Heading>
            {subtitle.trim() && <p>{subtitle}</p>}
          </div>
          <div className="noshe-opening__band">
            {openingBand.map((musician) => (
              <div key={musician.src} className="noshe-opening__musician">
                <Image src={musician} alt="" fill loading="eager" sizes={preview ? "340px" : "34vw"} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="noshe-opening__rules">
          <div className="noshe-opening__instructions">
            <Heading>Cómo se juega</Heading>
            <ul>
              {rules.map(({ Icon, text }, index) => (
                <li key={text} style={{ "--delay": index * 100 + "ms" } as CSSProperties}>
                  <span><Icon aria-hidden="true" /></span>{text}
                </li>
              ))}
            </ul>
          </div>
          <div className="noshe-opening__host">
            <Image src="/images/bienvenida-tv/normas.webp" alt="" fill loading="eager" sizes={preview ? "340px" : "(min-aspect-ratio: 1/1) 38vw, 48vw"} />
          </div>
        </div>
      )}
    </section>
  );
}

const welcomeSound = readPresentationSettings({ soundUrl: "/audio/presentaciones/bienvenida.mp3" });
const silent = readPresentationSettings({ soundMode: "silent" });

export function ContestWelcomePlayback({ ambience, autoPlay = false, onReplay }: {
  ambience: AmbienceSettings;
  autoPlay?: boolean;
  onReplay: () => void;
}) {
  const enabled = ambience.soundEffects && !ambience.muted && ambience.volume > 0;
  if (autoPlay && !enabled) return null;
  return <PresentationPlayback title="" settings={enabled ? welcomeSound : silent} animate={ambience.animations}
    volume={ambience.volume / 100} autoPlay={autoPlay} onReplay={onReplay} />;
}
