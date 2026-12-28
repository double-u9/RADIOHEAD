"use client";

import { useMemo } from "react";
import { canWrite, handOf, write } from "@/lib/hand";
import type { SceneId } from "@/lib/world/scene";
import TunedText from "./TunedText";

/** Room around a word for the letters that lean out of it, in units of the hand */
const [SIDE, ABOVE, HEIGHT] = [1.4, 1.8, 14];
/** One unit of the hand, in ems: a letter is as tall as a capital in the type it stands in for */
const UNIT = 0.069;
/** The ink that did not land where it should */
const SLIP = 0.45;

interface HandTextProps {
  text: string;
  /** Whose hand it is */
  world: SceneId;
  /** Being sung: written in ink over the pencil */
  isSung?: boolean;
  /** How long the pen takes for all of it, in seconds */
  seconds?: number;
  /** The pen waits with the song */
  isPaused?: boolean;
}

/** A line of a song, written by hand. It waits in pencil, and the pen follows the voice through it. */
export default function HandText({ text, world, isSung = false, seconds = 1, isPaused = false }: HandTextProps) {
  const hand = handOf(world);
  const words = useMemo(() => (canWrite(text) ? write(text, hand) : null), [text, hand]);
  if (!words) return isSung ? <TunedText text={text} isOn duration={350} world={world} /> : text;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className={`hand ${isPaused ? "is-paused" : ""}`} data-sung={isSung || undefined}>
        {words.map(({ width, strokes }, i) => (
          <span key={i}>
            {i > 0 && " "}
            <svg
              viewBox={`${-SIDE} ${-ABOVE} ${width + SIDE * 2} ${HEIGHT}`}
              style={{ width: `${(width + SIDE * 2) * UNIT}em`, height: `${HEIGHT * UNIT}em` }}
            >
              <path className="pencil" d={strokes.map((s) => s.d).join("")} strokeWidth={hand.weight * 0.8} />
              {isSung &&
                ["slip", "ink"].map((layer) => (
                  <g
                    key={layer}
                    className={layer}
                    strokeWidth={hand.weight}
                    transform={layer === "slip" ? `translate(${SLIP} ${SLIP})` : undefined}
                  >
                    {strokes.map(({ d, from, share }, j) => (
                      <path
                        key={j}
                        d={d}
                        pathLength={1}
                        style={{
                          animationDelay: `${(from * seconds).toFixed(3)}s`,
                          // A dot still takes a moment
                          animationDuration: `${Math.max(0.05, share * seconds).toFixed(3)}s`,
                        }}
                      />
                    ))}
                  </g>
                ))}
            </svg>
          </span>
        ))}
      </span>
    </>
  );
}
