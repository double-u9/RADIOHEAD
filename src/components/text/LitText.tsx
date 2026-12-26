"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/** Where on the screen reading starts and ends, from the top */
const [FROM, TO] = [0.85, 0.42];

/** A long text that lights up word by word as it scrolls through the reader's eye line. */
export default function LitText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion) return;
    const words = [...element.querySelectorAll<HTMLElement>("span")];
    words.forEach((word) => (word.dataset.lit = "false"));
    let lit = 0;
    const read = () => {
      const { top, height } = element.getBoundingClientRect();
      const screen = window.innerHeight;
      // The first word lights as the top comes in, the last one when the foot reaches the eye line
      const share = (screen * FROM - top) / (height + screen * (FROM - TO) * 0.5);
      const next = Math.round(Math.min(1, Math.max(0, share)) * words.length);
      for (let i = Math.min(lit, next); i < Math.max(lit, next); i++) words[i].dataset.lit = String(i < next);
      lit = next;
    };
    const stop = () => window.removeEventListener("scroll", read);
    const observer = new IntersectionObserver(([entry]) => {
      stop();
      read();
      if (entry.isIntersecting) window.addEventListener("scroll", read, { passive: true });
    });
    observer.observe(element);
    return () => {
      stop();
      observer.disconnect();
    };
  }, [text, reducedMotion]);

  return (
    <p ref={ref} className={`lit ${className}`}>
      {text.split(" ").map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </p>
  );
}
