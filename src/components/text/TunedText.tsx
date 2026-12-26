"use client";

import { useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { useDance } from "@/hooks/useDance";
import { moodOf } from "@/lib/world/moods";
import type { SceneId } from "@/lib/world/scene";
import { useWorldStore } from "@/store/world-store";

const TUNE_MS = 900;
const FLICKER_MS = 55;

interface TunedTextProps {
  text: string;
  isOn?: boolean;
  delay?: number;
  /** All letters are there after about this long */
  duration?: number;
  /** The world whose static the letters come out of, if it is not the one on the screen */
  world?: SceneId;
  /** The letters move with the music */
  dances?: boolean;
}

/**
 * Words that come in like a station: every letter is noise first and finds itself, from the
 * first to the last. The letters hold their places from the start, so nothing jumps.
 *
 * Without `isOn` they come in whenever they are on the screen.
 */
export default function TunedText({ text, isOn, delay = 0, duration = TUNE_MS, world, dances }: TunedTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();
  const isInView = useInView(ref, { amount: 0.4 });
  const isTuned = isOn ?? isInView;
  useDance(ref, !!dances && isTuned, text);

  useEffect(() => {
    const letters = [...(ref.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? [])];
    const set = (state: string) => letters.forEach((letter) => (letter.dataset.letter = state));
    if (!isTuned || reducedMotion) return set(isTuned ? "clear" : "off");
    set("off");
    const found = letters.map((_, i) => (i / letters.length) * duration * 0.7 + Math.random() * duration * 0.3);
    const start = performance.now() + delay;
    const { id, guest } = useWorldStore.getState();
    const { noise } = moodOf(world ?? guest?.id ?? id);
    const timer = setInterval(() => {
      const at = performance.now() - start;
      letters.forEach((letter, i) => {
        if (letter.dataset.letter === "clear" || at < found[i] - 320) return;
        const isFound = at >= found[i];
        letter.dataset.letter = isFound ? "clear" : "noise";
        if (!isFound) letter.dataset.noise = noise[Math.floor(Math.random() * noise.length)];
      });
      if (at > duration) clearInterval(timer);
    }, FLICKER_MS);
    return () => clearInterval(timer);
  }, [text, isTuned, delay, duration, world, reducedMotion]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden className={`tuned ${dances === undefined ? "" : "dances"}`}>
        {text.split(" ").map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, j) => (
                <span key={j} data-letter="off">
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
