"use client";

import { useEffect, useRef } from "react";
import { PRESENTATION_WORD_SWAP } from "@/lib/presentation-scenes";

/** Swap measured word positions without hiding the text, including wrapped lines. */
export function OrbitingTitleWords({ title, cueOnSwap = false }: { title: string; cueOnSwap?: boolean }) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const words = Array.from(container.children) as HTMLElement[];
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let order = words.map((_, index) => index);
    let pair = 0;
    let animations: Animation[] = [];

    function cancelAnimations() {
      animations.forEach((animation) => animation.cancel());
      animations = [];
    }

    function swap() {
      if (motionPreference.matches || document.hidden || words.length < 2) return;
      cancelAnimations();
      const before = words.map((word) => word.getBoundingClientRect());
      const left = pair % (words.length - 1);
      const first = order[left];
      const second = order[left + 1];
      [order[left], order[left + 1]] = [second, first];
      order.forEach((wordIndex, position) => { words[wordIndex].style.order = String(position); });
      const after = words.map((word) => word.getBoundingClientRect());

      animations = words.map((word, index) => {
        const dx = before[index].left - after[index].left;
        const dy = before[index].top - after[index].top;
        const distance = Math.hypot(dx, dy);
        const direction = index === first ? 1 : index === second ? -1 : 0;
        const arc = Math.min(before[index].height * 0.8, distance * 0.45);
        // Both words travel around the shared midpoint on opposite sides.
        const normalX = distance ? -Math.abs(dy) / distance : 0;
        const normalY = distance ? Math.abs(dx) / distance : 1;
        const frames = Array.from({ length: 25 }, (_, step) => {
          const progress = step / 24;
          const lift = Math.sin(progress * Math.PI) * arc * direction;
          return { transform: `translate(${dx * (1 - progress) + normalX * lift}px, ${dy * (1 - progress) + normalY * lift}px)` };
        });
        return word.animate(frames, { duration: 1500, easing: "cubic-bezier(.45,0,.2,1)" });
      });
      if (cueOnSwap) container?.dispatchEvent(new Event(PRESENTATION_WORD_SWAP, { bubbles: true }));
      pair += 1;
    }

    const timer = window.setInterval(swap, 3000);
    let width = container.getBoundingClientRect().width;
    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = container.getBoundingClientRect().width;
      if (Math.abs(nextWidth - width) > 1) cancelAnimations();
      width = nextWidth;
    });
    resizeObserver.observe(container);
    motionPreference.addEventListener("change", cancelAnimations);
    return () => {
      window.clearInterval(timer);
      resizeObserver.disconnect();
      motionPreference.removeEventListener("change", cancelAnimations);
      cancelAnimations();
      words.forEach((word) => { word.style.order = ""; });
      order = [];
    };
  }, [title, cueOnSwap]);

  return (
    <span ref={containerRef} className="noshe-title-words" aria-label={title}>
      {title.trim().split(/\s+/).map((word, index) => (
        <span key={index} aria-hidden="true" className="noshe-title-word">{word}</span>
      ))}
    </span>
  );
}
