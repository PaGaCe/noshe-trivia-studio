import type { CSSProperties } from "react";
import { Aperture, Brain, Clapperboard, Frame, Image as Photo, Pause, Pencil, Play, Puzzle, Scan, Shapes, Sparkles } from "lucide-react";
import type { PresentationScene } from "@/lib/presentation-scenes";

const timeline = [0, 1, 2, 3, 4];
const checklist = [0, 1, 2, 3];
const meters = [28, 52, 33, 75, 96, 59, 81, 43, 62, 34, 49, 25];

export function CatalogPresentationSet({ scene }: { scene: PresentationScene }) {
  switch (scene) {
    case "logo":
      return (
        <div className="noshe-logo-set">
          <div className="noshe-logo-set__sticker"><Shapes /></div>
          <div className="noshe-logo-set__sticker"><Sparkles /></div>
          <Scan className="noshe-logo-set__scan" />
        </div>
      );
    case "eyes":
      return (
        <div className="noshe-album-set">
          <div className="noshe-album-set__photo"><Photo /></div>
          <div className="noshe-album-set__photo"><Aperture /></div>
        </div>
      );
    case "ordering":
      return (
        <div className="noshe-timeline-set">
          {timeline.map((index) => <span key={index} style={{ "--set-index": index } as CSSProperties}><Play /></span>)}
        </div>
      );
    case "pencil":
      return (
        <div className="noshe-pencil-set">
          <div className="noshe-pencil-set__page" />
          <Pencil className="noshe-pencil-set__mark" strokeWidth={1.35} />
        </div>
      );
    case "suspense":
      return (
        <div className="noshe-paused-set">
          <Pause className="noshe-paused-set__icon" />
          <div className="noshe-paused-set__progress"><i /></div>
        </div>
      );
    case "anagram":
      return (
        <div className="noshe-tiles-set">
          <div className="noshe-tiles-set__board" />
          {["L", "A", "P", "R"].map((letter, index) => <i key={letter} style={{ "--set-index": index } as CSSProperties}>{letter}</i>)}
        </div>
      );
    case "film":
      return (
        <div className="noshe-cinema-set">
          <i className="noshe-cinema-set__light" />
          <i className="noshe-cinema-set__light" />
          <div className="noshe-cinema-set__marquee"><Clapperboard strokeWidth={1.55} /></div>
        </div>
      );
    case "dictionary":
      return (
        <div className="noshe-dictionary-set">
          <div className="noshe-dictionary-set__page"><i /><i /><i /></div>
          <div className="noshe-dictionary-set__page"><i /><i /><i /></div>
          <div className="noshe-dictionary-set__ribbon" />
        </div>
      );
    case "puzzle":
      return (
        <>
          <div className="noshe-puzzle-set">
            <Puzzle strokeWidth={1.1} />
            <Puzzle strokeWidth={1.1} />
            <Puzzle strokeWidth={1.1} />
          </div>
          <Brain className="noshe-set-brain" strokeWidth={1.2} />
        </>
      );
    case "spotlight":
      return (
        <div className="noshe-viewfinder-set">
          <Scan strokeWidth={.85} />
          <Frame strokeWidth={1.2} />
        </div>
      );
    case "list":
      return (
        <div className="noshe-clipboard-set">
          {checklist.map((index) => <i key={index} style={{ "--set-index": index } as CSSProperties} />)}
        </div>
      );
    case "karaoke":
      return (
        <div className="noshe-karaoke-set">
          <i className="noshe-karaoke-set__light" />
          <i className="noshe-karaoke-set__light" />
          <div className="noshe-karaoke-set__meters">
            {meters.map((height, index) => <i key={index} style={{ "--meter-height": `${height}%`, "--set-index": index } as CSSProperties} />)}
          </div>
        </div>
      );
    case "matching":
      return (
        <div className="noshe-cord-set">
          <div><i /><i /><i /></div>
          <div><i /><i /><i /></div>
        </div>
      );
    case "steps":
      return (
        <div className="noshe-stair-set">
          {checklist.map((index) => <i key={index} style={{ "--set-index": index } as CSSProperties} />)}
        </div>
      );
    default:
      return null;
  }
}
