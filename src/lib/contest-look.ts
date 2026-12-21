import type { CSSProperties } from "react";
import type { LivePhase, PresentationSettings } from "./domain";
import { DEFAULT_OPENING_RULES } from "./contest-opening";

export const PHASE_LAYOUTS = ["Bienvenida", "Contenido destacado", "Revelación", "Minimalista"] as const;
export const CARD_STYLES = ["Redondeado", "Cápsula", "Cartel"] as const;
export const SCOREBOARDS = ["Marcador compacto", "Clasificación completa", "Oculto"] as const;
export const TRANSITIONS = ["Fundido suave", "Deslizamiento lateral", "Rebote divertido", "Sin transición"] as const;
export const MOTION_SPEEDS = ["Rápido", "Normal", "Pausado"] as const;
export const LOOK_PHASES = [["introduction", "Introducción"], ["test", "Prueba"], ["answers", "Respuestas"], ["solution", "Solución"]] as const;
type PhaseLayout = typeof PHASE_LAYOUTS[number];
export type LookPhase = Exclude<LivePhase, "answers">;
export type DesignSettings = {
  primaryColor: string;
  accentColor: string;
  openingTitleColor: string;
  openingRules: string;
  subtitleColor: string;
  backgroundColor: string;
  cardStyle: typeof CARD_STYLES[number];
  scoreboard: typeof SCOREBOARDS[number];
  phaseLayouts: Record<LookPhase, PhaseLayout>;
};
export type AmbienceSettings = {
  animations: boolean;
  transition: typeof TRANSITIONS[number];
  motionSpeed: typeof MOTION_SPEEDS[number];
  music: string;
  musicUrl: string;
  musicEnabled: boolean;
  defaultMelody: boolean;
  soundEffects: boolean;
  volume: number;
  muted: boolean;
};

export const DEFAULT_DESIGN: DesignSettings = {
  primaryColor: "#173F32",
  accentColor: "#E8BE50",
  openingTitleColor: "",
  openingRules: DEFAULT_OPENING_RULES,
  subtitleColor: "#FFAAC4",
  backgroundColor: "#F6EEDC",
  cardStyle: "Redondeado",
  scoreboard: "Marcador compacto",
  phaseLayouts: { introduction: "Bienvenida", test: "Contenido destacado", solution: "Revelación" },
};
export const DEFAULT_AMBIENCE: AmbienceSettings = {
  animations: true, transition: "Fundido suave", motionSpeed: "Normal",
  music: "Sin música seleccionada", musicUrl: "", musicEnabled: false, defaultMelody: true, soundEffects: true, volume: 70, muted: false,
};

const record = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const color = (value: unknown, fallback: string) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
function option<T extends string>(choices: readonly T[], value: unknown, fallback: T): T {
  return choices.find((choice) => choice === value) ?? fallback;
}

export function readDesignSettings(value: unknown): DesignSettings {
  const data = record(value);
  const phases = record(data.phaseLayouts);
  return {
    primaryColor: color(data.primaryColor, DEFAULT_DESIGN.primaryColor),
    accentColor: color(data.accentColor, DEFAULT_DESIGN.accentColor),
    openingTitleColor: color(data.openingTitleColor, DEFAULT_DESIGN.openingTitleColor),
    openingRules: typeof data.openingRules === "string" ? data.openingRules : DEFAULT_OPENING_RULES,
    subtitleColor: color(data.subtitleColor, DEFAULT_DESIGN.subtitleColor),
    backgroundColor: color(data.backgroundColor, DEFAULT_DESIGN.backgroundColor),
    cardStyle: option(CARD_STYLES, data.cardStyle, DEFAULT_DESIGN.cardStyle),
    scoreboard: option(SCOREBOARDS, data.scoreboard, DEFAULT_DESIGN.scoreboard),
    phaseLayouts: {
      introduction: option(PHASE_LAYOUTS, phases.introduction, DEFAULT_DESIGN.phaseLayouts.introduction),
      test: option(PHASE_LAYOUTS, phases.test, DEFAULT_DESIGN.phaseLayouts.test),
      solution: option(PHASE_LAYOUTS, phases.solution, DEFAULT_DESIGN.phaseLayouts.solution),
    },
  };
}

export function readAmbienceSettings(value: unknown): AmbienceSettings {
  const data = record(value);
  return {
    animations: data.animations !== false,
    transition: option(TRANSITIONS, data.transition, DEFAULT_AMBIENCE.transition),
    motionSpeed: option(MOTION_SPEEDS, data.motionSpeed, DEFAULT_AMBIENCE.motionSpeed),
    music: typeof data.music === "string" ? data.music : DEFAULT_AMBIENCE.music,
    musicUrl: typeof data.musicUrl === "string" ? data.musicUrl : "",
    defaultMelody: data.defaultMelody !== false,
    musicEnabled: data.musicEnabled === true,
    soundEffects: data.soundEffects !== false,
    volume: typeof data.volume === "number" && Number.isFinite(data.volume) ? Math.min(100, Math.max(0, data.volume)) : DEFAULT_AMBIENCE.volume,
    muted: data.muted === true,
  };
}

function luminance(hex: string) {
  const rgb = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
export function readableAccent(accent: string, background: string) {
  const tones = [luminance(accent), luminance(background)];
  return (Math.max(...tones) + .05) / (Math.min(...tones) + .05) >= 4.5 ? accent : contrastInk(background);
}
export function openingTitleColor(design: DesignSettings) {
  return design.openingTitleColor || readableAccent(design.accentColor, design.primaryColor);
}
export function contrastInk(background: string) {
  const light = luminance(background);
  const contrast = (foreground: string) => {
    const tone = luminance(foreground);
    return (Math.max(light, tone) + .05) / (Math.min(light, tone) + .05);
  };
  if (contrast("#173F32") >= 4.5) return "#173F32";
  if (contrast("#F6EEDC") >= 4.5) return "#F6EEDC";
  return contrast("#FFFFFF") >= contrast("#111111") ? "#FFFFFF" : "#111111";
}

export function lookColors(design: DesignSettings): CSSProperties {
  return {
    "--look-primary": design.primaryColor, "--look-on-primary": contrastInk(design.primaryColor),
    "--look-background": design.backgroundColor, "--look-on-background": contrastInk(design.backgroundColor),
    "--look-accent": design.accentColor, "--look-on-accent": contrastInk(design.accentColor),
    "--look-radius": design.cardStyle === "Cápsula" ? "clamp(24px, 5vw, 72px)" : design.cardStyle === "Cartel" ? "8px" : "24px",
  } as CSSProperties;
}

export const phaseLayout = (design: DesignSettings, phase: LivePhase) =>
  phase === "answers" ? design.phaseLayouts.solution : design.phaseLayouts[phase];

export function phasePanelStyle(design: DesignSettings, phase: LivePhase, backdrop = design.primaryColor): CSSProperties {
  const layout = phaseLayout(design, phase);
  const background = layout === "Contenido destacado" ? design.accentColor : design.backgroundColor;
  return {
    borderRadius: "var(--look-radius)",
    backgroundColor: layout === "Minimalista" ? "transparent" : background,
    color: contrastInk(layout === "Minimalista" ? backdrop : background),
    border: layout === "Minimalista" || design.cardStyle === "Cartel" ? "2px solid " + design.accentColor : "1px solid rgb(255 255 255 / .15)",
    boxShadow: layout === "Minimalista" ? "none" : layout === "Revelación" ? "inset 0 4px var(--look-accent), 0 18px 56px rgb(0 0 0 / .2)" : "0 18px 56px rgb(0 0 0 / .2)",
  };
}

export function mobilePanelStyle(design: DesignSettings, phase: LivePhase): CSSProperties {
  const layout = phaseLayout(design, phase);
  const tint = layout === "Contenido destacado" ? design.accentColor : design.backgroundColor;
  const strength = layout === "Minimalista" ? 9 : contrastInk(tint) === "#173F32" ? 55 : 32;
  return {
    borderRadius: "var(--look-radius)",
    backgroundColor: `color-mix(in srgb, ${tint} ${strength}%, #FFFFFF)`,
    borderColor: layout === "Minimalista" || design.cardStyle === "Cartel" ? design.accentColor : "rgb(23 63 50 / .12)",
    color: "#173F32",
  };
}

export function presentationBackdrop(primary: string, presentation?: PresentationSettings | null) {
  return presentation?.useContestBackground === false
    ? presentation.backgroundColor : primary;
}

export function presentationBackgroundImage(presentation?: PresentationSettings | null) {
  if (!presentation?.backgroundImageUrl) return undefined;
  return `linear-gradient(#0006,#0006), url(${JSON.stringify(presentation.backgroundImageUrl)})`;
}

export function transitionClass(ambience: Pick<AmbienceSettings, "animations" | "transition">) {
  if (!ambience.animations) return "";
  switch (ambience.transition) {
    case "Fundido suave": return "noshe-phase-transition";
    case "Deslizamiento lateral": return "noshe-phase-transition-slide";
    case "Rebote divertido": return "noshe-phase-transition-bounce";
    default: return "";
  }
}

export function motionTiming(ambience: Pick<AmbienceSettings, "motionSpeed">): CSSProperties {
  const factor = ambience.motionSpeed === "Rápido" ? .65 : ambience.motionSpeed === "Pausado" ? 1.6 : 1;
  return { "--noshe-transition-time": 420 * factor + "ms", "--noshe-bounce-time": 520 * factor + "ms" } as CSSProperties;
}
