"use client";

import { useEffect, useId, useRef } from "react";

const TITLE = { fontSize: 112, pathY: 142, peak: 58, height: 165, lineGap: 126, wrapAt: 35 };
const SUBTITLE = { fontSize: 64, pathY: 88, peak: 43, height: 105, lineGap: 74, wrapAt: 43 };
const PATH_WIDTH = 930;

function balanceLines(text: string, wrapAt: number) {
  const line = text.trim().replace(/\s+/g, " ");
  const spaces = [...line.matchAll(/ /g)];
  if (line.length <= wrapAt || spaces.length === 0) return [line];

  const center = line.length / 2;
  const split = spaces.reduce((best, space) =>
    Math.abs(space.index - center) < Math.abs(best - center) ? space.index : best, spaces[0].index);
  return [line.slice(0, split), line.slice(split + 1)];
}

export function OpeningArc({ text, subtitle = false }: { text: string; subtitle?: boolean }) {
  const id = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const { fontSize, pathY, peak, height, lineGap, wrapAt } = subtitle ? SUBTITLE : TITLE;
  const lines = balanceLines(text, wrapAt);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const labels = svg.querySelectorAll("text");
    const fit = () => {
      for (const label of labels) label.style.removeProperty("font-size");
      const longest = Math.max(0, ...Array.from(labels, (label) => label.getComputedTextLength()));
      if (longest <= PATH_WIDTH) return;
      const size = fontSize * PATH_WIDTH / longest;
      for (const label of labels) label.style.fontSize = size + "px";
    };

    fit();
    let active = true;
    void document.fonts.ready.then(() => { if (active) fit(); });
    return () => { active = false; };
  }, [text, fontSize]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <svg ref={svgRef} aria-hidden="true" focusable="false" className="noshe-opening__arc"
        viewBox={`0 0 1000 ${height + (lines.length - 1) * lineGap}`}>
        <defs>
          {lines.map((_, index) => {
            const offset = index * lineGap;
            return <path key={index} id={`${id}-${index}`} d={`M 28 ${pathY + offset} Q 500 ${peak + offset} 972 ${pathY + offset}`} />;
          })}
        </defs>
        {lines.map((line, index) => (
          <text key={index} fontSize={fontSize} textAnchor="middle">
            <textPath href={`#${id}-${index}`} startOffset="50%">{line}</textPath>
          </text>
        ))}
      </svg>
    </>
  );
}
