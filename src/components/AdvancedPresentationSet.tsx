import { Timer, Images } from "lucide-react";
import type { CSSProperties } from "react";
import type { PresentationScene } from "@/lib/presentation-scenes";

export function AdvancedPresentationSet({ scene }: { scene: PresentationScene }) {
  switch (scene) {
    case "last-standing":
      return <div className="standing-set" aria-hidden="true">
        <span className="standing-set__dial"><Timer /></span>
        <span className="standing-set__dial"><Images /></span>
      </div>;
    case "telephone":
      return (
        <div className="telephone-set" aria-hidden="true">
          <div className="telephone-set__card">☎</div>
          <div className="telephone-set__card">✎</div>
          <div className="telephone-set__card">?</div>
        </div>
      );
    case "taboo":
      return (
        <div className="advanced-set" data-set={scene}>
          <div className="taboo-voices">
            <i /><i /><i />
          </div>
          <div className="taboo-cards">
            <i />
            <i><span /></i>
          </div>
        </div>
      );
    case "auction":
      return (
        <div className="advanced-set" data-set={scene}>
          <div className="auction-lights"><i /><i /></div>
          <div className="auction-stand" />
          <div className="auction-paddles">
            {[3, 5, 8].map((bid, index) => <i key={bid} style={{ "--order": index } as CSSProperties}><span>{bid}</span></i>)}
          </div>
          <div className="auction-impact"><i /><i /></div>
        </div>
      );
    case "potato":
      return (
        <div className="advanced-set" data-set={scene}>
          <div className="potato-speed" />
          <div className="potato-track" />
          <div className="potato-sparks">
            {["✦", "✧", "✷", "✦", "✧", "✦"].map((symbol, index) => <i key={index} style={{ "--order": index } as CSSProperties}>{symbol}</i>)}
          </div>
        </div>
      );
    case "connections":
      return (
        <div className="advanced-set" data-set={scene}>
          <div className="connections-board">
            {Array.from({ length: 4 }, (_, group) =>
              <div key={group} style={{ "--order": group } as CSSProperties}><i /><i /><i /><i /></div>
            )}
          </div>
          <div className="connections-trails"><i /><i /><i /><i /></div>
        </div>
      );
    case "safe":
      return (
        <div className="advanced-set" data-set={scene}>
          <div className="safe-door"><i /><i /></div>
          <div className="safe-dial"><i /><b /></div>
          <div className="safe-locks">
            {[0, 1, 2, 3].map((index) => <i key={index} style={{ "--order": index } as CSSProperties} />)}
          </div>
        </div>
      );
    case "advert":
      return (
        <div className="advanced-set" data-set={scene}>
          <div className="advert-display">
            <div className="advert-bars"><i /><i /><i /><i /><i /><i /></div>
            <div className="advert-tube" />
          </div>
          <div className="advert-channel"><i /><i /></div>
        </div>
      );
    default:
      return null;
  }
}
