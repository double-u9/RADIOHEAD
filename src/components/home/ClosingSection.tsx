"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import ReportIssue from "@/components/layout/ReportIssue";
import PhoneLink from "@/components/phone/PhoneLink";
import TunedText from "@/components/text/TunedText";
import { DisappearButton } from "@/components/world/Vanish";
import type { WorldId } from "@/lib/world/formations";
import { useMiddle, useWorldStore } from "@/store/world-store";

interface Archive {
  href: string;
  label: string;
  note: string;
  world: WorldId;
}

const ARCHIVES: Archive[] = [
  { href: "/albums", label: "Albums", note: "Nine records, with the story of every song", world: "in-rainbows" },
  { href: "/b-sides", label: "B-Sides", note: "Rarities and songs left off the albums", world: "b-sides" },
  { href: "/minidiscs", label: "Mini Discs", note: "Eighteen discs from the OK Computer sessions", world: "minidiscs" },
  { href: "/towering", label: "Towering Above the Rest", note: "A 24-disc archive made by fans", world: "towering" },
];

/** A way out of the home page. Its world comes in when it reaches the middle of the screen. */
function Door({ href, label, note, world }: Archive) {
  const ref = useRef<HTMLLIElement>(null);
  const [isHere, setIsHere] = useState(false);
  useMiddle(
    ref,
    useCallback(
      (inside) => {
        setIsHere(inside);
        if (inside) useWorldStore.getState().show(world, { aside: true });
      },
      [world]
    )
  );
  return (
    <li ref={ref}>
      <Link
        href={href}
        className={`group flex min-h-[72svh] items-end justify-between gap-6 px-6 pb-12 short:pb-22 md:px-12 short:min-h-[80svh] ${FOCUS_RING}`}
      >
        <span
          className={`flex flex-col gap-3 transition-opacity duration-500 focus-within:opacity-100 ${isHere ? "" : "opacity-30"}`}
        >
          <span className="text-[clamp(3.2rem,15vw,10rem)] leading-[0.86] font-black tracking-[-0.055em] text-balance text-white mix-blend-difference">
            {label}
          </span>
          <span className="text-base text-white/85 md:text-xl">
            <TunedText text={note} isOn={isHere} delay={150} world={world} />
          </span>
        </span>
        <ArrowRight
          aria-hidden
          size={40}
          className={`shrink-0 text-(--mood) transition duration-500 ease-out group-hover:translate-x-2 ${
            isHere ? "" : "-translate-x-6 opacity-0"
          }`}
        />
      </Link>
    </li>
  );
}

export default function ClosingSection() {
  return (
    <footer className="pt-[8svh] pb-24">
      <nav aria-label="Archives">
        <ul>
          {ARCHIVES.map((archive) => (
            <Door key={archive.href} {...archive} />
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-4 px-6 pt-[10svh] text-sm text-white/75 md:flex-row md:items-center md:justify-between md:px-12">
        <DisappearButton className="w-fit" />
        <PhoneLink className="w-fit" />
        <ReportIssue className="w-fit" />
        <p>A fan-made discography. All music by Radiohead, from Oxford, England.</p>
      </div>
    </footer>
  );
}
