"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import StopRail from "@/components/layout/StopRail";
import TunedText from "@/components/text/TunedText";
import { useHold } from "@/hooks/useHold";
import { useLight } from "@/hooks/useLight";
import { useStops } from "@/hooks/useStops";
import { addFigure, readText } from "@/lib/world/figure";
import type { WorldId } from "@/lib/world/formations";
import { useWorldStore } from "@/store/world-store";

interface Beat {
  /** The words the light writes, in lines */
  word: string[];
  /** Width of the longest line, in ems, so it fills the screen */
  ems: number;
  before?: string;
  after?: string;
  world: WorldId;
  /** Brightness of the world behind the words */
  light?: number;
  /** These stay light. The others become type, and the light becomes their world. */
  stays?: boolean;
}

const STORY: Beat[] = [
  {
    word: ["1985"],
    ems: 2.55,
    after: "Five teenagers at Abingdon School, Oxfordshire, form a band called On a Friday.",
    world: "static",
    stays: true,
  },
  { word: ["1991"], ems: 2.35, after: "They sign to EMI and change their name.", world: "static", stays: true },
  { word: ["RADIO", "HEAD"], ems: 3.1, world: "signal", stays: true },
  { word: ["Creep"], ems: 2.95, before: "From the explosive angst of", world: "pablo-honey" },
  { word: ["OK", "Computer"], ems: 4.75, before: "to the dystopian dread of", world: "ok-computer" },
  { word: ["Kid A"], ems: 2.6, before: "and the electronic reinvention of", world: "kid-a" },
  { word: ["avant-", "garde"], ems: 3, before: "A relentless pursuit of the", world: "moon-shaped-pool", light: 0.38 },
];

const idOf = (beat: Beat) => (beat.world === "signal" ? "signal" : `word ${beat.word.join(" ")}`);
const nameOf = ({ word }: Beat) => word.join(word[0] === "OK" ? " " : "");

/** The band's story, one swipe for each part of it, written by the particles behind the page. */
export default function BandHistory() {
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { index, isHere, goTo } = useStops(ref, STORY.length);
  const hasNoScene = useWorldStore((s) => s.unavailable);
  const reducedMotion = useReducedMotion();
  const isLit = !hasNoScene && !reducedMotion;
  const isHeld = useHold(ref, isHere && isLit);
  const beat = STORY[index];
  const isType = useLight({
    id: idOf(beat),
    world: beat.world,
    light: beat.light ?? 0.6,
    // White type on white light is black, so it has to go at once
    lingers: 80,
    isHere,
    isLit,
    isHeld: isHeld && !beat.stays,
    stays: beat.stays,
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    STORY.forEach((beat, i) => {
      if (beat.world === "signal") return; // has a shape of its own
      const word = stage.querySelectorAll<HTMLElement>("[data-word]")[i];
      addFigure(idOf(beat), {
        world: beat.world,
        near: [STORY[i + 1], STORY[i - 1]].filter(Boolean).map(idOf),
        load: () => readText(word, stage),
      });
    });
  }, []);

  return (
    <section
      ref={ref}
      aria-label="The story"
      className="relative select-none"
      style={{ height: `${STORY.length * 100}svh` }}
    >
      {/* The letters are the negative of the world that moves behind them */}
      <div ref={stageRef} className="sticky top-0 h-dvh w-full overflow-hidden mix-blend-difference">
        {STORY.map((beat, i) => {
          const isOn = isHere && i === index;
          const { word, ems, before, after } = beat;
          return (
            <div
              key={word[0]}
              className={`absolute inset-0 flex flex-col justify-center gap-5 px-6 pb-16 transition-opacity md:gap-8 md:px-16 lg:px-24 short:gap-2 short:pt-10 short:pb-6 ${
                isOn ? "opacity-100 duration-200" : "pointer-events-none opacity-0 duration-300"
              }`}
            >
              {before && (
                <p className="max-w-[18ch] text-2xl text-balance leading-tight font-semibold tracking-[-0.02em] text-white md:max-w-none md:text-4xl short:max-w-none short:text-xl">
                  <TunedText text={before} isOn={isOn} delay={150} />
                </p>
              )}
              <p
                data-word
                className={`scan -mb-[0.2em] pb-[0.2em] leading-[0.84] font-black tracking-[-0.055em] whitespace-nowrap text-white ${
                  isOn && isType ? "story-type" : "opacity-0"
                }`}
                style={{ fontSize: `min(${(84 / ems).toFixed(1)}vw, ${word.length > 1 ? 34 : 52}svh)` }}
              >
                {word.map((part) => (
                  <span key={part} className="block">
                    {part}
                  </span>
                ))}
              </p>
              {after && (
                <p className="max-w-[24ch] text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance text-white md:max-w-[34ch] md:text-4xl short:text-xl">
                  <TunedText text={after} isOn={isOn} delay={650} />
                </p>
              )}
            </div>
          );
        })}
        <StopRail
          label="The story"
          names={STORY.map(nameOf)}
          index={index}
          onPick={goTo}
          className={`absolute transition-opacity duration-500 ${isHere ? "" : "pointer-events-none opacity-0"}`}
        />
      </div>
    </section>
  );
}
