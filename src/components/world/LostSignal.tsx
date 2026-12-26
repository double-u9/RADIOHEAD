"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import TunedText from "@/components/text/TunedText";
import { FOCUS_RING } from "@/components/player/controls";
import { useWorldStore } from "@/store/world-store";

const DRIFT_MS = 1400;

interface LostSignalProps {
  /** Where on the band the visitor ended up */
  frequency: string;
  title: string;
  children: ReactNode;
  /** The first thing to try, before the way back to the radio */
  action?: ReactNode;
}

/** A place between the stations. The name of the site keeps almost coming through. */
export default function LostSignal({ frequency, title, children, action }: LostSignalProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const { show, setSignal } = useWorldStore.getState();
    show("signal", { signal: 0.5, aside: true });
    if (reducedMotion) return;
    const timer = setInterval(() => setSignal(0.2 + Math.random() * 0.5), DRIFT_MS);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  return (
    <section className="has-player relative isolate flex min-h-svh flex-col justify-end px-6 pt-28 pb-24 md:px-12 short:pt-16 short:pb-8">
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-black via-black/75 to-transparent" />
      <p aria-hidden className="text-[clamp(4.5rem,23vw,12rem)] leading-[0.8] font-black tracking-[-0.06em] text-white tabular-nums short:text-7xl">
        {frequency}
        <span className="ml-2 text-base font-medium tracking-normal text-white/75">MHz</span>
      </p>
      <h1 className="mt-6 text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl short:mt-4"><TunedText text={title} /></h1>
      <p className="mt-2 max-w-[44ch] text-base leading-relaxed text-white/80">{children}</p>
      <div className="mt-7 flex flex-wrap items-center gap-3 short:mt-4">
        {action}
        <Link
          href="/#dial"
          className={`flex h-12 items-center rounded-full px-5 text-sm font-semibold transition-colors ${FOCUS_RING} ${
            action ? "text-white hover:text-white/75" : "bg-white text-black hover:bg-white/85"
          }`}
        >
          Back to the dial
        </Link>
        <Link
          href="/albums"
          className={`flex h-12 items-center rounded-full px-4 text-sm font-semibold text-white underline decoration-white/40 underline-offset-8 hover:decoration-white ${FOCUS_RING}`}
        >
          All albums
        </Link>
      </div>
    </section>
  );
}
