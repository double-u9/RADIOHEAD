"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import TunedText from "@/components/text/TunedText";
import { useMiddle, useWorldStore } from "@/store/world-store";

/** The name itself is written by the particles behind the page. */
export default function HeroSection() {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(true);
  const entered = useWorldStore((s) => s.entered);
  const unavailable = useWorldStore((s) => s.unavailable);
  useMiddle(ref, useCallback((inside) => setInView(inside), []));

  useEffect(() => {
    if (!inView) return;
    const { show } = useWorldStore.getState();
    if (entered) show("signal");
    else show("static", { signal: 0, light: 0.9 });
  }, [entered, inView]);

  return (
    <section ref={ref} className="relative flex h-svh flex-col justify-end">
      <h1
        className={
          unavailable
            ? "absolute inset-0 flex items-center justify-center text-[15vw] font-black tracking-[-0.04em] text-white"
            : "sr-only"
        }
      >
        RADIOHEAD
      </h1>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: entered ? 1 : 0 }}
        transition={{ duration: 1.2, delay: entered ? 1.6 : 0 }}
        className="flex flex-col items-center gap-6 px-6 pb-24 text-center short:pb-14!"
      >
        <p className="max-w-[24ch] text-lg leading-snug font-medium text-balance text-white md:max-w-none md:text-xl">
          <TunedText text="Nine albums, 1993 to 2016. Each one is a world, and a station." isOn={entered && inView} delay={1700} />
        </p>
        <span aria-hidden className="h-12 w-px animate-pulse [animation-iteration-count:6] short:hidden bg-gradient-to-b from-white to-transparent" />
      </motion.div>
    </section>
  );
}
