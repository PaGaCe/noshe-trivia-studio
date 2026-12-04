import type { CSSProperties } from "react";
import { AudioLines, CircleOff, Flame, Gavel, LockKeyhole, Puzzle, Radio, Tv } from "lucide-react";
import type { PresentationScene } from "@/lib/presentation-scenes";

export const advancedSets = {
  taboo: { icon: CircleOff, prop: AudioLines, color: "#E7938C", light: "#A66D88", texture: ["×", "…", "×", "!", "…", "×"] },
  auction: { icon: Gavel, prop: Gavel, color: "#ECC47C", light: "#AC7649", texture: ["1", "3", "7", "4", "8", "6"] },
  potato: { icon: Flame, prop: Flame, color: "#ED9A57", light: "#BA5947", texture: ["✦", "∙", "✧", "✦", "∙", "✷"] },
  connections: { icon: Puzzle, prop: Puzzle, color: "#A6CF9F", light: "#4A968D", texture: ["◆", "■", "●", "▲", "◆", "●"] },
  safe: { icon: LockKeyhole, prop: LockKeyhole, color: "#B7C7E4", light: "#486CAB", texture: ["0", "7", "2", "6", "5", "9"] },
  advert: { icon: Tv, prop: Radio, color: "#F2AE83", light: "#A94D76", texture: ["▥", "▤", "▥", "▣", "▤", "▥"] },
};

export function AdvancedPresentationSet({ scene }: { scene: PresentationScene }) {
  if (!(scene in advancedSets)) return null;
  const design = advancedSets[scene as keyof typeof advancedSets];
  const Prop = design.prop;
  const Icon = design.icon;
  return <div className="advanced-set" data-set={scene} style={{ "--set-color": design.color, "--set-light": design.light } as CSSProperties}>
    <div className="advanced-set__floor" />
    <div className="advanced-set__wall">
      {design.texture.map((symbol, index) => <span key={index} style={{ "--tile": index, "--lane": index % 3 } as CSSProperties}>{symbol}</span>)}
    </div>
    <div className="advanced-set__prop"><Prop /><i /><i /></div>
    <div className="advanced-set__character">
      <div className="advanced-set__antenna" /><div className="advanced-set__face"><i /><i /><b /></div>
      <span className="advanced-set__badge"><Icon /></span>
    </div>
  </div>;
}
