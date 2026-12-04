import { Coffee } from "lucide-react";

export function IntermissionPresentation({ animate }: { animate: boolean }) {
  return (
    <section
      aria-labelledby="intermission-title"
      className={`noshe-intermission absolute inset-0 grid place-items-center overflow-hidden px-6 text-[#F6EEDC]${animate ? " noshe-intermission--animate" : ""}`}
    >
      <div className="noshe-intermission__content relative flex flex-col items-center">
        <div aria-hidden="true" className="noshe-intermission__coffee grid place-items-center rounded-full bg-[#E8BE50] text-[#173F32]">
          <Coffee size="56%" strokeWidth={2.25} />
        </div>
        <h1 id="intermission-title" className="noshe-intermission__title font-black">
          Descansito
        </h1>
      </div>
    </section>
  );
}
