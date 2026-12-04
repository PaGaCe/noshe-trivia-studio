import type { CSSProperties } from "react";

export function ChainReactionTitle({ title, animate, accentColor }: { title: string; animate: boolean; accentColor: string }) {
  const words = title.trim().split(/\s+/);
  const singleWord = words.length === 1;
  return (
    <span className={`noshe-chain-title${animate ? " noshe-chain-title--animate" : ""}`} style={{ "--chain-accent": accentColor } as CSSProperties} aria-label={title}>
      {!singleWord && <span className="noshe-chain-title__word noshe-chain-title__word--first" aria-hidden="true">{words[0]}</span>}
      <span className="noshe-chain-title__connection" aria-hidden="true">
        <span className="noshe-chain-title__wire" />
        <span className="noshe-chain-title__spark" />
        <span className="noshe-chain-title__middle">{singleWord ? words[0] : words[1]}</span>
      </span>
      {words.length > 2 && <span className="noshe-chain-title__word noshe-chain-title__word--last" aria-hidden="true">{words.slice(2).join(" ")}</span>}
    </span>
  );
}
