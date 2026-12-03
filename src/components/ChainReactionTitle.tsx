import type { CSSProperties } from "react";

export function ChainReactionTitle({ title, animate, accentColor }: { title: string; animate: boolean; accentColor: string }) {
  const words = title.trim().split(/\s+/);
  return (
    <span className={`noshe-chain-title${animate ? " noshe-chain-title--animate" : ""}`} style={{ "--chain-accent": accentColor } as CSSProperties} aria-label={title}>
      <span className="noshe-chain-title__word noshe-chain-title__word--first" aria-hidden="true">{words[0]}</span>
      <span className="noshe-chain-title__connection" aria-hidden="true">
        <span className="noshe-chain-title__wire" />
        <span className="noshe-chain-title__spark" />
        <span className="noshe-chain-title__middle">{words[1]}</span>
      </span>
      <span className="noshe-chain-title__word noshe-chain-title__word--last" aria-hidden="true">{words.slice(2).join(" ")}</span>
    </span>
  );
}
