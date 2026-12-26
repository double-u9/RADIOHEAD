"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { tick } from "@/lib/tick";
import type { Track } from "@/types";

const letterOf = (title: string) => {
  const letter = title.trim()[0]?.toUpperCase() ?? "#";
  return /[A-Z]/.test(letter) ? letter : "#";
};

/** The letters of a list, and the first song of each */
export function lettersOf(titles: string[]): { letter: string; index: number }[] {
  const letters: { letter: string; index: number }[] = [];
  titles.forEach((title, index) => {
    const letter = letterOf(title);
    if (!letters.some((known) => known.letter === letter)) letters.push({ letter, index });
  });
  return letters;
}

/** A strip under the right thumb that flies through a long list, with the letter as big as the screen. */
export default function LetterRail({ tracks, listRef }: { tracks: Track[]; listRef: RefObject<HTMLElement | null> }) {
  const letters = useMemo(() => lettersOf(tracks.map(({ title }) => title)), [tracks]);
  const [isInList, setIsInList] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const heldNow = useRef<number | null>(null);

  // Only there while the list fills the middle of the screen
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new IntersectionObserver((entries) => setIsInList(entries[entries.length - 1].isIntersecting), {
      rootMargin: "-50% 0px -50% 0px",
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [listRef]);

  const flyTo = (e: React.PointerEvent<HTMLElement>) => {
    const { top, height } = e.currentTarget.getBoundingClientRect();
    const share = (e.clientY - top) / height;
    const next = Math.min(letters.length - 1, Math.max(0, Math.floor(share * letters.length)));
    if (next === heldNow.current) return;
    heldNow.current = next;
    setHeld(next);
    tick();
    const row = listRef.current?.querySelectorAll("ol > li")[letters[next].index];
    if (row) window.scrollTo({ top: row.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4, behavior: "instant" });
  };
  const letGo = () => {
    heldNow.current = null;
    setHeld(null);
  };

  if (letters.length < 6) return null;
  return (
    // The list itself is there for the keyboard and for screen readers
    <div aria-hidden className={`transition-opacity duration-300 ${isInList ? "" : "pointer-events-none opacity-0"}`}>
      <p
        className={`pointer-events-none fixed inset-0 z-30 flex items-center justify-center text-[min(82vw,70svh)] leading-none font-black text-white mix-blend-difference transition-opacity duration-200 ${
          held === null ? "opacity-0" : ""
        }`}
      >
        {held !== null && letters[held].letter}
      </p>
      <div
        data-letters
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          flyTo(e);
        }}
        onPointerMove={(e) => heldNow.current !== null && flyTo(e)}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        className="fixed top-[16svh] right-0 z-30 flex h-[54svh] w-7 cursor-ns-resize touch-none flex-col items-center justify-between select-none short:top-14 short:h-[46svh]"
      >
        {letters.map(({ letter }, i) => (
          <span
            key={letter}
            className={`text-[11px] leading-none font-bold transition-[color,translate,scale] duration-150 short:text-[8px] ${
              held === i ? "-translate-x-4 scale-[2.2] text-(--mood)" : "text-white/70"
            }`}
          >
            {letter}
          </span>
        ))}
      </div>
    </div>
  );
}
