"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const NOISE = "/\\|-_=+*#%:.<>01";
/** All letters are there after about this long */
const TUNE_MS = 900;
const FLICKER_MS = 55;

/**
 * Words that come in like a station: every letter is noise first and finds itself, from the
 * first to the last. The letters hold their places from the start, so nothing jumps.
 */
export default function TunedText({ text, isOn, delay = 0 }: { text: string; isOn: boolean; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const letters = [...(ref.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? [])];
    const set = (state: string) => letters.forEach((letter) => (letter.dataset.letter = state));
    if (!isOn || reducedMotion) return set(isOn ? "clear" : "off");
    set("off");
    const found = letters.map((_, i) => (i / letters.length) * TUNE_MS * 0.7 + Math.random() * TUNE_MS * 0.3);
    const start = performance.now() + delay;
    const timer = setInterval(() => {
      const at = performance.now() - start;
      letters.forEach((letter, i) => {
        if (letter.dataset.letter === "clear" || at < found[i] - 320) return;
        const isFound = at >= found[i];
        letter.dataset.letter = isFound ? "clear" : "noise";
        if (!isFound) letter.dataset.noise = NOISE[Math.floor(Math.random() * NOISE.length)];
      });
      if (at > TUNE_MS) clearInterval(timer);
    }, FLICKER_MS);
    return () => clearInterval(timer);
  }, [text, isOn, delay, reducedMotion]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden className="tuned">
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
