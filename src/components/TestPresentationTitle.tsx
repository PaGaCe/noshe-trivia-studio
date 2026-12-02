type TestPresentationTitleProps = {
  title: string;
  type: string;
  level: "h1" | "h2";
  animate: boolean;
  className: string;
};

function getTheme(title: string, type: string) {
  const normalized = `${title} ${type}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (/logo|marca/.test(normalized)) {
    return { name: "logo", first: "🏷️", second: "✦" };
  }
  if (/ojo|madre|fotograf|retrato|imagen|foto/.test(normalized)) {
    return { name: "portrait", first: "👁️", second: "📸" };
  }
  if (/cine|pelicula|emoji|serie/.test(normalized)) {
    return { name: "cinema", first: "🎬", second: "🍿" };
  }
  if (/cadena|palabra|anagrama|letra/.test(normalized)) {
    return { name: "words", first: "🔗", second: "A·Z" };
  }
  if (/orden|fecha|cronolog|tiempo|secuencia/.test(normalized)) {
    return { name: "timeline", first: "⏳", second: "↗" };
  }

  return { name: "mystery", first: "✦", second: "🎯" };
}

export function TestPresentationTitle({
  title,
  type,
  level,
  animate,
  className,
}: TestPresentationTitleProps) {
  const Heading = level;
  const theme = getTheme(title, type);

  return (
    <div
      className={`noshe-test-title${animate ? " noshe-test-title--animate" : ""}`}
      data-theme={theme.name}
    >
      <span className="noshe-test-title__motif noshe-test-title__motif--first" aria-hidden="true">
        {theme.first}
      </span>
      <Heading className={`relative z-10 m-0 font-black leading-tight ${className}`}>
        {title}
      </Heading>
      <span className="noshe-test-title__motif noshe-test-title__motif--second" aria-hidden="true">
        {theme.second}
      </span>
    </div>
  );
}
