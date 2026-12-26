"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { DisappearButton } from "@/components/world/Vanish";
import { useMiddle, useWorldStore } from "@/store/world-store";

const ARCHIVES = [
  { href: "/albums", label: "Albums", note: "Nine records, with the story of every song" },
  { href: "/b-sides", label: "B-Sides", note: "Rarities and songs left off the albums" },
  { href: "/minidiscs", label: "Mini Discs", note: "Eighteen discs from the OK Computer sessions" },
  { href: "/towering", label: "Towering Above the Rest", note: "A 24-disc archive made by fans" },
];

export default function ClosingSection() {
  const ref = useRef<HTMLElement>(null);
  useMiddle(
    ref,
    useCallback((inside) => {
      if (inside) useWorldStore.getState().show("king-of-limbs", { light: 0.5 });
    }, [])
  );

  return (
    <footer ref={ref} className="flex min-h-svh flex-col justify-end gap-16 px-6 pt-32 pb-20 md:px-12">
      <nav aria-label="Archives" className="flex flex-col">
        {ARCHIVES.map(({ href, label, note }, i) => (
          <Link
            key={href}
            href={href}
            className={`group flex flex-col gap-1 border-t border-white/20 py-5 md:flex-row md:items-baseline md:justify-between md:gap-8 ${FOCUS_RING}`}
          >
            <span className="text-3xl font-black tracking-[-0.03em] text-white transition-transform duration-500 ease-out group-hover:translate-x-3 md:text-6xl">
              <TunedText text={label} delay={i * 120} />
            </span>
            <span className="text-sm text-white/75 md:text-right"><TunedText text={note} delay={300 + i * 120} /></span>
          </Link>
        ))}
      </nav>
      <div className="flex flex-col gap-4 text-sm text-white/75 md:flex-row md:items-center md:justify-between">
        <DisappearButton className="w-fit" />
        <p>A fan-made discography. All music by Radiohead, from Oxford, England.</p>
      </div>
    </footer>
  );
}
