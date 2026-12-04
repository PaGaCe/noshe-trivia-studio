import type { CSSProperties } from "react";
import { Mic, Music2 } from "lucide-react";
import type { PresentationScene } from "@/lib/presentation-scenes";
import { RoundPresentationSet } from "./RoundPresentationSet";
import { CatalogPresentationSet } from "./CatalogPresentationSet";

const banknotes = [
  [-46, -23, -32, .03], [-36, 12, 22, .58], [-47, 22, -9, 1.1],
  [42, -21, 21, .16], [35, 18, -28, .74], [46, 8, 39, 1.25],
] as const;

export function PresentationSetPieces({ scene }: { scene: PresentationScene }) {
  switch (scene) {
    case "audio":
      return (
        <div className="noshe-set-robot">
          <div className="noshe-set-robot__head">
            <i /><i />
            <span className="noshe-set-robot__mouth"><b /><b /><b /><b /><b /></span>
          </div>
          <Mic className="noshe-set-robot__mic" />
          <Music2 className="noshe-set-robot__note noshe-set-robot__note--left" />
          <Music2 className="noshe-set-robot__note noshe-set-robot__note--right" />
        </div>
      );
    case "translation":
      return <span className="noshe-set-south-america" />;
    case "remix":
      return <div className="noshe-set-vortex"><i /><i /><i /><i /><i /></div>;
    case "book":
      return <div className="noshe-set-bookshelf"><i /><i /><i /></div>;
    case "map":
      return (
        <div className="noshe-set-globe">
          <div className="noshe-set-globe__sphere">
            <div className="noshe-set-globe__land">
              {[0, 1].map((repeat) => <span className="noshe-set-globe__map" key={repeat}><i /><i /><i /><i /></span>)}
            </div>
          </div>
        </div>
      );
    case "price":
      return (
        <div className="noshe-set-banknotes">
          {banknotes.map(([x, y, angle, delay], index) => (
            <i key={index} style={{ "--bill-x": `${x}cqw`, "--bill-y": `${y}cqh`, "--bill-angle": `${angle}deg`, "--bill-delay": `${delay}s` } as CSSProperties}>€</i>
          ))}
        </div>
      );
    default:
      return <><CatalogPresentationSet scene={scene} /><RoundPresentationSet scene={scene} /></>;
  }
}

export function PresentationElevator({ animate }: { animate: boolean }) {
  if (!animate) return null;
  return (
    <div className="noshe-set-elevator" aria-hidden="true">
      <i className="noshe-set-elevator__left" />
      <i className="noshe-set-elevator__right" />
      <span className="noshe-set-elevator__indicator">▲</span>
    </div>
  );
}
