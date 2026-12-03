export function TheatreCurtain({ animate = true }: { animate?: boolean }) {
  return (
    <div className={`noshe-curtain${animate ? " noshe-curtain--opening" : ""}`} aria-hidden="true">
      <div className="noshe-curtain__panel noshe-curtain__panel--left" />
      <div className="noshe-curtain__panel noshe-curtain__panel--right" />
      <div className="noshe-curtain__valance" />
    </div>
  );
}
