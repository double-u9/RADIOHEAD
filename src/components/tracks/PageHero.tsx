import type { ReactNode } from "react";
import TunedText from "@/components/text/TunedText";

interface PageHeroProps {
  title: string;
  intro?: ReactNode;
  /** Buttons under the text */
  children?: ReactNode;
  /** Above the title: a way back, or a cover */
  above?: ReactNode;
  /** What the page is about is playing, so the title moves with it */
  isPlaying?: boolean;
}

/** The top of a page: the world has the screen to itself, with the title at its foot. */
export default function PageHero({ title, intro, children, above, isPlaying = false }: PageHeroProps) {
  return (
    <header className="relative flex [&>:not([aria-hidden])]:relative min-h-[86svh] flex-col justify-end px-6 pt-28 pb-12 md:px-12 short:min-h-svh short:pt-14 short:pb-20">
      <div aria-hidden className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/80 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 to-transparent" />
      {above}
      {/* The letters are the negative of the world that moves behind them */}
      <h1
        className="mix-blend-difference max-w-[12ch] leading-[0.88] font-black tracking-[-0.045em] text-balance text-white"
        style={{ fontSize: `clamp(3rem, min(${title.length > 14 ? "11.5vw, 20svh" : "15vw, 26svh"}), 11rem)` }}
      >
        <TunedText text={title} isOn dances={isPlaying} />
      </h1>
      <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
        {intro && <div className="max-w-[56ch] text-base leading-relaxed text-white/85 short:text-sm">{intro}</div>}
        {children && <div className="flex flex-wrap items-center gap-x-5 gap-y-2 short:shrink-0 short:flex-nowrap">{children}</div>}
      </div>
    </header>
  );
}
