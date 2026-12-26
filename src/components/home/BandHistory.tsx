"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import type { WorldId } from "@/lib/world/formations";
import { useMiddle, useWorldStore } from "@/store/world-store";

/** Each line of the story, and the world that appears behind it. */
const STORY: { text: string; world: WorldId; signal: number }[] = [
  { text: "1985. Abingdon School, Oxfordshire.", world: "static", signal: 0.35 },
  { text: "Five teenagers form a band called 'On a Friday'.", world: "static", signal: 0.75 },
  { text: "1991. They sign to EMI and change their name.", world: "static", signal: 0 },
  { text: "RADIOHEAD.", world: "signal", signal: 1 },
  { text: "From the explosive angst of 'Creep'...", world: "pablo-honey", signal: 1 },
  { text: "...to the dystopian dread of 'OK Computer'...", world: "ok-computer", signal: 1 },
  { text: "...and the electronic reinvention of 'Kid A'.", world: "kid-a", signal: 1 },
  { text: "A relentless pursuit of the avant-garde.", world: "moon-shaped-pool", signal: 1 },
];

function StoryLine({ text, index, progress }: { text: string; index: number; progress: MotionValue<number> }) {
  const [start, end] = [index / STORY.length, (index + 1) / STORY.length];
  const at = (part: number) => start + (end - start) * part;
  const opacity = useTransform(progress, [at(0), at(0.2), at(0.8), at(1)], [0, 1, 1, 0]);
  const y = useTransform(progress, [at(0), at(0.2), at(0.8), at(1)], [40, 0, 0, -40]);
  return (
    <motion.p
      style={{ opacity, y }}
      className="absolute inset-0 flex items-center justify-center px-8 text-center text-3xl leading-[1.08] font-black tracking-[-0.04em] text-balance text-white [text-shadow:0_0_40px_#000,0_0_12px_#000] md:text-5xl lg:text-7xl"
    >
      {text}
    </motion.p>
  );
}

export default function BandHistory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [line, setLine] = useState(0);
  const [inView, setInView] = useState(false);
  const unavailable = useWorldStore((s) => s.unavailable);
  useMiddle(ref, useCallback((inside) => setInView(inside), []));

  useMotionValueEvent(scrollYProgress, "change", (progress) =>
    setLine(Math.min(STORY.length - 1, Math.max(0, Math.floor(progress * STORY.length))))
  );

  useEffect(() => {
    if (!inView) return;
    const { world, signal } = STORY[line];
    useWorldStore.getState().show(world, { signal, light: world === "signal" || world === "static" ? 1 : 0.6 });
  }, [inView, line]);

  return (
    <section ref={ref} className="relative h-[560vh]">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {STORY.map(({ text, world }, i) =>
          // The particles write the band's name themselves
          world === "signal" && !unavailable ? (
            <p key={text} className="sr-only">
              {text}
            </p>
          ) : (
            <StoryLine key={text} text={text} index={i} progress={scrollYProgress} />
          )
        )}
      </div>
    </section>
  );
}
