"use client";

import { useEffect, type RefObject } from "react";
import { useReducedMotion } from "framer-motion";
import { audioEngine } from "@/lib/audio-engine";

const FRAME_MS = 30;
/** Most a letter grows, as a share of its height */
const REACH = 0.42;
/** The part of the spectrum music lives in, from about 40 Hz to 6 kHz */
const [LOW, HIGH] = [2, 280];

/** Letters that stand on their line like an equalizer: the first ones follow the bass, the last ones the treble. */
export function useDance(ref: RefObject<HTMLElement | null>, isOn: boolean, text: string) {
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const letters = [...(ref.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? [])];
    if (!isOn || reducedMotion || !letters.length) return;
    const bands = letters.map((_, i) => Math.round(LOW * (HIGH / LOW) ** (i / Math.max(1, letters.length - 1))));
    const height = new Float32Array(letters.length);
    const usual = new Float32Array(letters.length);
    let frame = 0;
    let drawnAt = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - drawnAt < FRAME_MS) return;
      drawnAt = now;
      const spectrum = audioEngine.readSpectrum();
      if (!spectrum) return;
      letters.forEach((letter, i) => {
        const loud = spectrum[bands[i]] / 255;
        // Only what stands out from the last moments counts, or a loud song would stand still
        usual[i] += (loud - usual[i]) * 0.04;
        const target = Math.min(1, Math.max(0, (loud - usual[i] * 0.86) * 2.6));
        height[i] += (target - height[i]) * (target > height[i] ? 0.55 : 0.16);
        letter.style.transform = `scaleY(${(1 + height[i] * REACH).toFixed(3)})`;
      });
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      letters.forEach((letter) => (letter.style.transform = ""));
    };
  }, [ref, isOn, text, reducedMotion]);
}
