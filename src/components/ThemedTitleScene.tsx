import type { CSSProperties } from "react";
import { Pencil } from "lucide-react";
import { OrbitingTitleWords } from "./OrbitingTitleWords";
import type { PresentationScene } from "@/lib/presentation-scenes";

type Props = { title: string; scene: PresentationScene; animate: boolean; accentColor: string };

export function ThemedTitleScene({ title, scene, animate, accentColor }: Props) {
  const words = title.trim().split(/\s+/);
  const style = { "--scene-accent": accentColor } as CSSProperties;
  const word = (text: string, index: number) => (
    <span key={index} className="noshe-scene__word" style={{ "--word-index": index } as CSSProperties}>{text}</span>
  );

  let content;
  switch (scene) {
    case "ordering":
      content = animate ? <OrbitingTitleWords title={title} cueOnSwap /> : title;
      break;
    case "audio":
      content = <><span className="noshe-scene__words">{words.map(word)}</span><span className="noshe-scene__equalizer">{[1, 3, 5, 2, 4, 6, 3, 5, 2].map((height, index) => <i key={index} style={{ height: `${height * 0.045}em`, animationDelay: `${index * -0.17}s` }} />)}</span></>;
      break;
    case "remix":
      content = <span className="noshe-scene__whirl">{words.map(word)}</span>;
      break;
    case "school":
    case "pencil": {
      const count = Array.from(words.join("")).length;
      content = (
        <span className="noshe-scene__writing" style={{ "--writing-letters": count } as CSSProperties}>
          <span className="noshe-scene__words">
            {words.map((text, index) => {
              const characters = Array.from(text);
              const start = Array.from(words.slice(0, index).join("")).length;
              return (
                <span className="noshe-scene__ink-word" key={index} style={{ "--ink-start": start, "--ink-length": characters.length } as CSSProperties}>
                  {characters.map((letter, letterIndex) => (
                    <span key={letterIndex} style={{ "--ink-index": start + letterIndex } as CSSProperties}>{letter}</span>
                  ))}
                  {animate && <Pencil className="noshe-scene__pencil" />}
                </span>
              );
            })}
          </span>
        </span>
      );
      break;
    }
    case "anagram":
      content = <span className="noshe-scene__words">{words.map((text, index) => <span className="noshe-scene__letters" key={index}>{Array.from(text).map((letter, letterIndex) => <span key={letterIndex} style={{ "--letter-index": letterIndex } as CSSProperties}>{letter}</span>)}</span>)}</span>;
      break;
    case "list":
      content = <span className="noshe-scene__checklist">{words.map((text, index) => <span key={index} className="noshe-scene__word" style={{ "--word-index": index } as CSSProperties}><span className="noshe-scene__check">✓</span>{text}</span>)}</span>;
      break;
    case "matching":
      content = (
        <span className="noshe-scene__lasso">
          {word(words.slice(0, Math.ceil(words.length / 2)).join(" "), 0)}
          <i className="noshe-scene__rope" />
          {words.length > 1 && word(words.slice(Math.ceil(words.length / 2)).join(" "), 1)}
        </span>
      );
      break;
    case "steps":
      content = <span className="noshe-scene__stairs">{words.map(word)}</span>;
      break;
    case "updown":
      content = <span className="noshe-scene__words">{words.map((text, index) => <span key={index} className={`noshe-scene__word${text.toLowerCase() === "arriba" ? " noshe-scene__up" : text.toLowerCase() === "abajo" ? " noshe-scene__down" : ""}`} style={{ "--word-index": index } as CSSProperties}>{text}</span>)}</span>;
      break;
    case "dictionary": {
      const start = title.search(/rae/i);
      content = <span className="noshe-scene__definition">{start >= 0 ? <>{title.slice(0, start)}<span className="noshe-scene__highlight">{title.slice(start, start + 3)}</span>{title.slice(start + 3)}</> : title}</span>;
      break;
    }
    case "karaoke":
      content = <span className="noshe-scene__words">{words.map(word)}</span>;
      break;
    case "book":
      content = <span className="noshe-scene__book-cover">{title}</span>;
      break;
    case "spotlight":
      content = <span className="noshe-scene__search">{title}<span className="noshe-scene__search-light">{title}</span></span>;
      break;
    case "map":
      content = <span className="noshe-scene__globe-title">{title}</span>;
      break;
    case "price":
      content = <span className="noshe-scene__tag"><span className="noshe-scene__currency">€</span>{title}</span>;
      break;
    default:
      content = <span className="noshe-scene__words">{words.map(word)}</span>;
  }

  return <span className={`noshe-scene noshe-scene--${scene}${animate ? " noshe-scene--animate" : ""}`} style={style} aria-label={title}><span aria-hidden="true">{content}</span></span>;
}
