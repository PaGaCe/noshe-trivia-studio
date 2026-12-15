import Image from "next/image";
import { Sparkle, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { CSSProperties } from "react";
import orangeMusician from "../../public/images/bienvenida-tv/banda-naranja.webp";
import purpleMusician from "../../public/images/bienvenida-tv/banda-violeta.webp";
import { lookColors, motionTiming, openingTitleColor, readableAccent, type AmbienceSettings, type DesignSettings } from "@/lib/contest-look";
import { OpeningArc } from "./OpeningArc";

type Props = {
  title: string;
  subtitle: string;
  design: DesignSettings;
  ambience: AmbienceSettings;
  access?: { code: string; url: string };
  teams?: ReadonlyArray<{ id: string; name: string }>;
  preview?: boolean;
};

const previewAccess = { code: "123456", url: "https://trivia.example/join?session=123456" };
const maxTeamNames = 3;

export function ContestLobby({ title, subtitle, design, ambience, access, teams, preview }: Props) {
  const Heading = preview ? "h3" : "h1";
  const JoinHeading = preview ? "h4" : "h2";
  const entry = preview ? previewAccess : access;
  const joinAddress = entry && new URL("/join", entry.url);
  const teamCount = teams?.length ?? 0;
  const hiddenTeams = teamCount - maxTeamNames;
  const displayName = title.trim() || "¡Noshe de Trivia!";

  return (
    <section aria-label="Sala de espera del concurso" className="noshe-lobby"
      data-contest-motion={ambience.animations ? "on" : "off"}
      style={{ ...lookColors(design), ...motionTiming(ambience),
        color: readableAccent(design.backgroundColor, design.primaryColor),
        "--lobby-title": openingTitleColor(design),
        "--lobby-subtitle": design.subtitleColor,
      } as CSSProperties}>
      <div className="noshe-lobby__layout" data-access={entry ? "visible" : "hidden"}>
        <div className="noshe-lobby__stage">
          <div className="noshe-lobby__heading">
            <p className="noshe-lobby__label"><span aria-hidden="true" />Sala de espera</p>
            <Heading><OpeningArc text={displayName} /></Heading>
            {subtitle.trim() && <p className="noshe-lobby__subtitle"><OpeningArc text={subtitle} subtitle /></p>}
          </div>
          <div className="noshe-lobby__art" aria-hidden="true">
            <Sparkle className="noshe-lobby__spark noshe-lobby__spark--left" />
            <Sparkle className="noshe-lobby__spark noshe-lobby__spark--right" />
            <div className="noshe-lobby__mascot">
              <Image src={orangeMusician} alt="" fill sizes={preview ? "280px" : "32vw"} loading="eager" />
            </div>
            <div className="noshe-lobby__mascot">
              <Image src={purpleMusician} alt="" fill sizes={preview ? "280px" : "32vw"} loading="eager" />
            </div>
          </div>
        </div>

        {entry && joinAddress && (
          <section aria-label="Acceso al concurso" className="noshe-lobby__ticket">
            <JoinHeading>¡Únete al concurso!</JoinHeading>
            <p>Escanea el QR con tu móvil</p>
            {preview ? (
              <QRCodeSVG className="noshe-lobby__qr" value={entry.url} size={384} marginSize={4}
                level="M" title="Ejemplo de código QR" />
            ) : (
              <a href={entry.url} aria-label="Abrir el acceso del código QR">
                <QRCodeSVG className="noshe-lobby__qr" value={entry.url} size={384} marginSize={4}
                  level="M" title="Código QR para unirse al concurso" />
              </a>
            )}
            <div className="noshe-lobby__manual">
              {preview
                ? <p>Código de ejemplo</p>
                : <p>O entra en <a href={joinAddress.href}>{joinAddress.host}/join</a> con el código</p>}
              <p className="noshe-lobby__code">{entry.code}</p>
            </div>
          </section>
        )}

        <footer className="noshe-lobby__footer">
          <p>Empezamos en breve</p>
          {teams && (
            <div className="noshe-lobby__teams">
              <p role="status" aria-atomic="true"><Users aria-hidden="true" />{teamCount} {teamCount === 1 ? "equipo inscrito" : "equipos inscritos"}</p>
              {teamCount > 0 && (
                <ul aria-label="Equipos inscritos">
                  {teams.slice(0, maxTeamNames).map(({ id, name }) => <li key={id}>{name}</li>)}
                  {hiddenTeams > 0 && <li>+{hiddenTeams} más</li>}
                </ul>
              )}
            </div>
          )}
        </footer>
      </div>
    </section>
  );
}
