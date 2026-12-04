import type { CSSProperties } from "react";
import { Circle, Ruler, Triangle, UserRound } from "lucide-react";
import type { PresentationScene } from "@/lib/presentation-scenes";

const dossierShapes = [Circle, Triangle, Circle, Circle];
const portraitStages = ["shadow", "blur", "focus"] as const;
const columns = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function RoundPresentationSet({ scene }: { scene: PresentationScene }) {
  switch (scene) {
    case "news":
      return (
        <div className="noshe-round-set noshe-round-set--press">
          <div className="noshe-press-sheet"><i /></div>
          <div className="noshe-press-sheet"><i /></div>
          <div className="noshe-press-sheet"><i /></div>
        </div>
      );
    case "intruder":
      return (
        <div className="noshe-round-set noshe-round-set--dossiers">
          <div className="noshe-dossier-row">
            {dossierShapes.map((Shape, index) => (
              <span key={index} className={Shape === Triangle ? "noshe-dossier noshe-dossier--odd" : "noshe-dossier"}>
                <Shape strokeWidth={2.2} />
              </span>
            ))}
            <i className="noshe-dossier-scan" />
          </div>
        </div>
      );
    case "riddle":
      return (
        <div className="noshe-round-set noshe-round-set--envelope">
          <span className="noshe-envelope-mark">?</span>
          <span className="noshe-envelope-mark">?</span>
          <div className="noshe-envelope">
            <i className="noshe-envelope__flap" />
          </div>
        </div>
      );
    case "school":
      return (
        <div className="noshe-round-set noshe-round-set--chalkboard">
          <span className="noshe-chalkboard__marks">x² + y²</span>
          <Ruler className="noshe-chalkboard__ruler" strokeWidth={1.2} />
        </div>
      );
    case "drawing":
      return (
        <div className="noshe-round-set noshe-round-set--canvas">
          <svg className="noshe-canvas-paint" viewBox="0 0 640 360" preserveAspectRatio="none" fill="none">
            <path pathLength="1" d="M -20 134 C 43 124 113 53 239 70 C 310 78 342 37 426 35" />
            <path pathLength="1" d="M 637 196 C 570 172 549 267 461 268 S 336 332 218 309" />
            <path pathLength="1" d="M 563 56 C 600 42 652 52 668 81" />
          </svg>
        </div>
      );
    case "mime":
      return (
        <div className="noshe-round-set noshe-round-set--silent-film">
          <i className="noshe-film-perforations" />
          <i className="noshe-film-perforations" />
          <i className="noshe-film-projection" />
        </div>
      );
    case "silhouette":
      return (
        <div className="noshe-round-set noshe-round-set--portraits">
          {portraitStages.map((stage) => (
            <span key={stage} className={`noshe-portrait noshe-portrait--${stage}`}>
              <UserRound strokeWidth={1.6} />
            </span>
          ))}
        </div>
      );
    case "top-ten":
      return (
        <div className="noshe-round-set noshe-round-set--ranking">
          {columns.map((column) => <i key={column} style={{ "--rank-column": column } as CSSProperties} />)}
        </div>
      );
    default:
      return null;
  }
}
