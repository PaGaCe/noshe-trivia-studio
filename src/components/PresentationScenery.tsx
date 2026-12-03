import type { CSSProperties } from "react";
import { getPresentationScene } from "@/lib/presentation-scenes";
import { TheatreCurtain } from "./TheatreCurtain";
import { PresentationElevator, PresentationSetPieces } from "./PresentationSetPieces";
import { PresentationMascot } from "./PresentationMascot";

type Props = {
  title: string;
  animate: boolean;
  accentColor?: string;
};

export function PresentationScenery({ title, animate, accentColor = "#E8BE50" }: Props) {
  const scene = getPresentationScene(title);
  if (!scene || scene === "eyes") return null;

  return (
    <>
      <div
        aria-hidden="true"
        className={`noshe-intro-scenery${animate ? " noshe-intro-scenery--animate" : ""}`}
        data-scene={scene}
        style={{ "--scenery-accent": accentColor } as CSSProperties}
      >
        <PresentationSetPieces scene={scene} />
        <PresentationMascot scene={scene} />
      </div>
      {scene === "curtain" && <TheatreCurtain animate={animate} />}
      {scene === "updown" && <PresentationElevator animate={animate} />}
    </>
  );
}
