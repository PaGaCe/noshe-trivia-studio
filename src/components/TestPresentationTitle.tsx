import {
  ArrowUpDown,
  BookOpenText,
  Brain,
  CalendarDays,
  Clapperboard,
  Eye,
  Film,
  Footprints,
  Globe2,
  LibraryBig,
  Lightbulb,
  Link2,
  ListChecks,
  MapPinned,
  MicVocal,
  Music2,
  Pencil,
  ScanEye,
  ShoppingBag,
  Shuffle,
  Tag,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { PresentationSettings } from "@/lib/domain";

type TestPresentationTitleProps = {
  title: string;
  type: string;
  level: "h1" | "h2";
  animate: boolean;
  className: string;
  hero?: boolean;
  accentColor?: string;
  animation?: "tematica" | "rebote" | "intercambio" | "ninguna";
  font?: PresentationSettings["font"];
  fontSize?: number;
};

type TestTheme = {
  name: string;
  icon: LucideIcon;
  first: string;
  second: string;
};

function getTheme(title: string, type: string): TestTheme {
  const normalized = `${title} ${type}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (/tu logo|logo|marca/.test(normalized)) {
    return { name: "logo", icon: Tag, first: "✦", second: "◉" };
  }
  if (/tiene los ojos|retrato|fotograf|imagen|foto/.test(normalized)) {
    return { name: "portrait", icon: ScanEye, first: "👁️", second: "📸" };
  }
  if (/adivina la pelicula|emoji|serie/.test(normalized)) {
    return { name: "cinema", icon: Clapperboard, first: "🎞️", second: "🍿" };
  }
  if (/reaccion en cadena/.test(normalized)) {
    return { name: "chain", icon: Link2, first: "A", second: "B" };
  }
  if (/orden de los factores|ordenar|cronolog|secuencia/.test(normalized)) {
    return { name: "timeline", icon: CalendarDays, first: "⏪", second: "⏩" };
  }
  if (/como decia|adivina.*cancion/.test(normalized)) {
    return { name: "music-guess", icon: Music2, first: "♫", second: "♪" };
  }
  if (/alto el lapiz/.test(normalized)) {
    return { name: "alto", icon: Pencil, first: "A", second: "Z" };
  }
  if (/que pasara|video/.test(normalized)) {
    return { name: "video", icon: Video, first: "▶", second: "?" };
  }
  if (/palabreja|anagrama/.test(normalized)) {
    return { name: "anagram", icon: Shuffle, first: "Z", second: "A" };
  }
  if (/cinefilos|cine|pelicula/.test(normalized)) {
    return { name: "cinema-reel", icon: Film, first: "🎟️", second: "✦" };
  }
  if (/esta se las trae|definicion|palabra extrana/.test(normalized)) {
    return { name: "definition", icon: BookOpenText, first: "¿?", second: "Aa" };
  }
  if (/sentido comun|logica/.test(normalized)) {
    return { name: "logic", icon: Brain, first: "∴", second: "?" };
  }
  if (/peruanada|localizacion/.test(normalized)) {
    return { name: "localization", icon: Globe2, first: "PE", second: "ES" };
  }
  if (/mil ojos|atencion/.test(normalized)) {
    return { name: "mil-ojos", icon: Eye, first: "👀", second: "!" };
  }
  if (/la lista|categoria/.test(normalized)) {
    return { name: "list", icon: ListChecks, first: "1:00", second: "+" };
  }
  if (/batidora musical|mezcla/.test(normalized)) {
    return { name: "musical-mix", icon: Music2, first: "♫", second: "✦" };
  }
  if (/culturetas|cultura/.test(normalized)) {
    return { name: "culture", icon: LibraryBig, first: "A", second: "?" };
  }
  if (/al pie de la letra|karaoke/.test(normalized)) {
    return { name: "karaoke", icon: MicVocal, first: "♪", second: "♫" };
  }
  if (/la union|relacionar/.test(normalized)) {
    return { name: "matching", icon: Link2, first: "A", second: "1" };
  }
  if (/pasito a pasito|pistas/.test(normalized)) {
    return { name: "clues", icon: Footprints, first: "…", second: "✦" };
  }
  if (/geoguessr|geografia/.test(normalized)) {
    return { name: "geoguessr", icon: MapPinned, first: "N", second: "S" };
  }
  if (/uno arriba uno abajo|calculo/.test(normalized)) {
    return { name: "number", icon: ArrowUpDown, first: "−1", second: "+1" };
  }
  if (/precio justo|estimacion/.test(normalized)) {
    return { name: "price", icon: ShoppingBag, first: "€", second: "✓" };
  }
  if (/letra|palabra/.test(normalized)) {
    return { name: "words", icon: Pencil, first: "A", second: "Z" };
  }
  if (/musica/.test(normalized)) {
    return { name: "music-guess", icon: Music2, first: "♫", second: "♪" };
  }
  if (/video/.test(normalized)) {
    return { name: "video", icon: Video, first: "▶", second: "?" };
  }
  if (/calculo|numero/.test(normalized)) {
    return { name: "number", icon: ArrowUpDown, first: "−1", second: "+1" };
  }

  return {
    name: "mystery",
    icon: Lightbulb,
    first: "✦",
    second: "🎯",
  };
}

export function TestPresentationTitle({
  title,
  type,
  level,
  animate,
  className,
  hero = false,
  accentColor = "#E8BE50",
  animation = "tematica",
  font = "sistema",
  fontSize = 100,
}: TestPresentationTitleProps) {
  const Heading = level;
  const theme = getTheme(title, type);
  const ThemeIcon = theme.icon;

  return (
    <div
      className={`noshe-test-title${hero ? " noshe-test-title--hero" : ""}${animate ? " noshe-test-title--animate" : ""}`}
      data-theme={theme.name}
    >
      {hero && (
        <div className="noshe-test-title__art" aria-hidden="true">
          <span className="noshe-test-title__motif noshe-test-title__motif--first">
            {theme.first}
          </span>
          <span
            className="noshe-test-title__icon-shell"
            style={{ backgroundColor: accentColor }}
          >
            <ThemeIcon className="noshe-test-title__icon" strokeWidth={1.8} />
          </span>
          <span className="noshe-test-title__motif noshe-test-title__motif--second">
            {theme.second}
          </span>
        </div>
      )}
      {!hero && (
        <span className="noshe-test-title__motif noshe-test-title__motif--first" aria-hidden="true">
          {theme.first}
        </span>
      )}
      <Heading style={{ fontFamily: { sistema: "inherit", serif: "Georgia, serif", redondeada: "'Trebuchet MS', sans-serif", monoespacio: "monospace" }[font], ...(fontSize !== 100 ? { fontSize: `clamp(${fontSize * 0.03}rem, ${fontSize * 0.08}vw, ${fontSize * 0.06}rem)` } : {}) }} className={`relative z-10 m-0 font-black leading-tight ${animation === "rebote" && animate ? "noshe-title-bounce" : ""} ${className}`}>
        {animation === "intercambio" && animate ? <span className="noshe-title-words" aria-label={title}>{title.trim().split(/\s+/).map((word, index, words) => <span aria-hidden="true" key={index} className="noshe-title-word" style={{ "--word-start": index, "--word-end": words.length - index - 1 } as CSSProperties}>{word}</span>)}</span> : title}
      </Heading>
      {!hero && (
        <span className="noshe-test-title__motif noshe-test-title__motif--second" aria-hidden="true">
          {theme.second}
        </span>
      )}
    </div>
  );
}
