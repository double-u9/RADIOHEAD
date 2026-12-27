"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { ArrowRight, CassetteTape, Ear, Pointer, Sparkles } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import { useMiddle, useWorldStore } from "@/store/world-store";

const ROW = `flex min-h-18 w-full items-center gap-4 py-3 text-left text-white transition-colors hover:text-(--mood) ${FOCUS_RING}`;

const WAYS = [
  { href: "/signal", icon: Ear, label: "Name the song", note: "Five songs come out of the static. How fast are you?" },
  { href: "/tape", icon: CassetteTape, label: "Record a tape", note: "Two sides, wound by hand, for you or somebody else" },
  { href: "/albums#songs", icon: Sparkles, label: "Songs as stars", note: "Every song in one sky. Slide to find one" },
];

function Text({ label, note }: { label: string; note: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-xl leading-tight font-black tracking-[-0.03em] md:text-2xl">{label}</span>
      <span className="mt-0.5 block text-sm leading-snug text-white/75">{note}</span>
    </span>
  );
}

/** What there is to play with, in one place. Each of these is also somewhere deeper in the site. */
export default function WaysToPlay() {
  const hasNoWorld = useWorldStore((s) => s.unavailable);
  const ref = useRef<HTMLElement>(null);
  // A list to read, so the world behind it is only a little static
  useMiddle(
    ref,
    useCallback((inside) => {
      if (inside) useWorldStore.getState().show("static", { light: 0.3 });
    }, [])
  );
  /** Something to play on, when no album is there to bring its own world */
  const touch = () => {
    useWorldStore.getState().show("in-rainbows");
    useWorldStore.getState().setVanished(true);
  };
  return (
    <section ref={ref} aria-labelledby="ways-title" className="px-6 pt-[16svh] pb-[12svh] md:px-12">
      <h2 id="ways-title" className="text-3xl font-black tracking-[-0.04em] text-white md:text-5xl">
        Play with it
      </h2>
      <ul className="mt-5 max-w-3xl">
        {WAYS.map(({ href, icon: Icon, label, note }) => (
          <li key={href} className="border-t border-white/20">
            <Link href={href} className={ROW}>
              <Icon aria-hidden size={24} strokeWidth={1.75} className="shrink-0" />
              <Text label={label} note={note} />
              <ArrowRight aria-hidden size={20} className="shrink-0" />
            </Link>
          </li>
        ))}
        {!hasNoWorld && (
          <li className="border-t border-white/20">
            <button type="button" onClick={touch} className={ROW}>
              <Pointer aria-hidden size={24} strokeWidth={1.75} className="shrink-0" />
              <Text label="Touch the world" note="The page goes away, and your finger plays what is left" />
              <ArrowRight aria-hidden size={20} className="shrink-0" />
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}
