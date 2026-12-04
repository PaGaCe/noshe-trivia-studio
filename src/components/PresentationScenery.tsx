import type { CSSProperties } from "react";
import { getPresentationScene } from "@/lib/presentation-scenes";
import { TheatreCurtain } from "./TheatreCurtain";
import { PresentationElevator, PresentationSetPieces } from "./PresentationSetPieces";
import { AdvancedPresentationSet } from "./AdvancedPresentationSet";
import { PresentationMascot } from "./PresentationMascot";

type Props = {
  title: string;
  mechanicId?: string;
  animate: boolean;
  accentColor?: string;
  backgroundGradientColor?: string;
};

export function PresentationScenery({ title, mechanicId, animate, accentColor = "#E8BE50", backgroundGradientColor }: Props) {
  const scene = getPresentationScene(title, mechanicId);
  if (!scene && !backgroundGradientColor) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className={`noshe-intro-scenery${animate ? " noshe-intro-scenery--animate" : ""}`}
        data-scene={scene ?? undefined}
        style={{
          "--scenery-accent": accentColor,
          "--scenery-gradient-color": backgroundGradientColor || undefined,
        } as CSSProperties}
      >
        {scene && (
          <>
            <AdvancedPresentationSet scene={scene} />
            <PresentationSetPieces scene={scene} />
            <PresentationMascot scene={scene} />
          </>
        )}
      </div>
      {scene === "curtain" && <TheatreCurtain animate={animate} />}
      {scene === "updown" && <PresentationElevator animate={animate} />}
    </>
  );
}
