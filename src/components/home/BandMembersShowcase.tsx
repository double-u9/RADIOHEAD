"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { ChevronDown, Play } from "lucide-react";
import { Rock_Salt } from "next/font/google";
import TunedText from "@/components/text/TunedText";
import LiveVideo from "@/components/home/LiveVideo";
import StopRail from "@/components/layout/StopRail";
import { FOCUS_RING } from "@/components/player/controls";
import { members, type Member } from "@/data/members";
import { useHold } from "@/hooks/useHold";
import { useLight } from "@/hooks/useLight";
import { useStops } from "@/hooks/useStops";
import { placeOf, type Stage } from "@/lib/world/portraits";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const rockSalt = Rock_Salt({ weight: "400", subsets: ["latin"] });

const EASE = [0.16, 1, 0.3, 1] as const;
/** Copies of the photo that arrive from both sides and close into one, like a print in register */
const GHOSTS = [
  { x: -0.12, scale: 1.12, delay: 0, color: "brightness(0.55) sepia(1) saturate(9) hue-rotate(-38deg)" },
  { x: 0.09, scale: 1.07, delay: 0.05, color: "brightness(0.8) contrast(1.3)" },
];

interface Entrance {
  direction: number;
  /** There are particles to arrive from */
  isLit: boolean;
}

const photo: Variants = {
  // With particles behind it, the photo develops where the figure stands. Without, it slides in.
  hidden: ({ direction, isLit }: Entrance) => ({
    opacity: 0,
    x: isLit ? "0%" : `${direction * 26}%`,
    scale: isLit ? 1 : 1.22,
    "--scan": 0.08,
    transition: { duration: 0.45, ease: "easeOut" },
  }),
  shown: {
    opacity: 1,
    x: "0%",
    scale: 1,
    "--scan": 1,
    transition: { duration: 1.15, ease: EASE, "--scan": { duration: 0.8, ease: "easeOut" }, opacity: { duration: 0.35 } },
  },
  gone: ({ direction, isLit }: Entrance) => ({
    opacity: 0,
    x: isLit ? "0%" : `${direction * -18}%`,
    "--scan": 0.05,
    transition: { duration: 0.42, ease: "easeIn" },
  }),
};

const words: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09, delayChildren: 0.42 } },
  gone: { opacity: 0, transition: { duration: 0.2 } },
};
const line: Variants = {
  hidden: { opacity: 0, y: 26 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};
/** The name is written, from its first letter to its last */
const written: Variants = {
  hidden: { clipPath: "inset(-30% 100% -30% -5%)" },
  shown: { clipPath: "inset(-30% -5% -30% -5%)", transition: { duration: 0.85, ease: [0.5, 0, 0.2, 1] } },
};

/** Real footage of a member, when there is some. It plays once and holds its last picture. */
function useClips() {
  const [clips, setClips] = useState<Record<string, string>>({});
  useEffect(() => {
    fetch("/api/band")
      .then((response) => (response.ok ? response.json() : {}))
      .then(setClips)
      .catch(() => {}); // the photos are enough
  }, []);
  return clips;
}

/** The size of the canvas behind the page, where the particles stand. The photo has to meet them there. */
function useStage(): Stage | null {
  const [stage, setStage] = useState<Stage | null>(null);
  useEffect(() => {
    const canvas = document.querySelector("canvas[data-world]");
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setStage({ width, height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return stage;
}

function Picture({ member, stage, clip }: { member: Member; stage: Stage; clip?: string }) {
  const [isClipReady, setIsClipReady] = useState(false);
  const place = placeOf(stage, member.pose);
  const image = (alt: string, className = "") => (
    <div className={`photo-edges absolute ${className}`} style={place}>
      <Image src={member.image} alt={alt} fill sizes={`${Math.ceil(place.width / 100) * 100}px`} />
    </div>
  );
  return (
    <>
      {clip && (
        <video
          src={clip}
          muted
          autoPlay
          playsInline
          aria-hidden
          onPlaying={() => setIsClipReady(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${isClipReady ? "opacity-90" : "opacity-0"}`}
        />
      )}
      {!isClipReady && (
        <>
          {image(member.name, "opacity-90")}
          {GHOSTS.map(({ x, scale, delay, color }) => (
            <motion.div
              key={x}
              aria-hidden
              initial={{ x: `${x * 100}%`, scale, opacity: 0.75 }}
              animate={{ x: "0%", scale: 1, opacity: 0 }}
              transition={{ duration: 1.1, delay, ease: EASE, opacity: { duration: 0.95, delay, ease: "easeIn" } }}
              className="absolute inset-0 mix-blend-screen motion-reduce:hidden"
              style={{ filter: color }}
            >
              {image("")}
            </motion.div>
          ))}
        </>
      )}
    </>
  );
}

/** Five people, one at a time. A short swipe brings the next one, who comes to a stop by themself. */
export default function BandMembersShowcase() {
  const ref = useRef<HTMLElement>(null);
  const { index, direction, isHere, goTo } = useStops(ref, members.length);
  const hasNoScene = useWorldStore((s) => s.unavailable);
  const hasTrack = usePlayerStore((s) => s.currentTrack !== null);
  const reducedMotion = useReducedMotion();
  const isLit = !hasNoScene && !reducedMotion;
  const clips = useClips();
  const stage = useStage();
  const [watched, setWatched] = useState<Member | null>(null);
  const [hasHeld, setHasHeld] = useState(false);
  const member = members[index];
  // A finger that rests on someone turns them back into light
  const isHeld = useHold(ref, isHere && isLit);
  const isPhoto = useLight({ id: member.id, world: member.world, light: 0.42, lingers: 750, isHere, isLit, isHeld });
  if (isHeld && !hasHeld) setHasHeld(true);
  const entrance: Entrance = { direction, isLit };

  return (
    <section ref={ref} aria-label="The band" className="relative select-none" style={{ height: `${members.length * 100}svh` }}>
      <div className="sticky top-0 h-dvh w-full overflow-hidden">
        <AnimatePresence custom={entrance} initial={false}>
          <motion.article
            key={isHere ? member.id : "away"}
            custom={entrance}
            initial="hidden"
            animate={isHere ? "shown" : "hidden"}
            exit="gone"
            className="absolute inset-0 flex items-end"
          >
            <motion.div
              custom={entrance}
              variants={photo}
              initial="hidden"
              animate={isHere && isPhoto ? "shown" : "hidden"}
              exit="gone"
              className="scan absolute inset-0"
            >
              {stage && (isPhoto || isHeld) && <Picture member={member} stage={stage} clip={clips[member.id]} />}
            </motion.div>
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent md:bg-gradient-to-tr md:via-black/40"
            />
            <motion.div
              variants={words}
              // On a phone the ambience switch stands above the player's bar, and the last button above the switch
              className={`relative w-full max-w-4xl px-6 md:px-16 lg:px-24 ${hasTrack ? "pb-36 md:pb-24 short:pb-20" : "pb-24 short:pb-10"}`}
            >
              <motion.p variants={line} className="mb-3 text-sm text-white/80 short:mb-1">
                <TunedText text={member.birthDate} isOn={isHere} delay={200} />
              </motion.p>
              <motion.h2
                variants={written}
                className={`${rockSalt.className} mb-4 w-fit text-4xl leading-tight text-[#FF0000] md:mb-6 md:text-6xl lg:text-[6rem] short:mb-2 short:text-3xl small:mb-2 small:text-2xl`}
              >
                {member.name}
              </motion.h2>
              <motion.p variants={line} className="mb-4 text-base font-semibold text-white md:mb-6 md:text-xl short:mb-2 short:text-base">
                <TunedText text={member.role} isOn={isHere} delay={350} />
              </motion.p>
              <motion.p
                variants={line}
                className="max-w-3xl text-base leading-relaxed text-white/90 md:text-xl lg:text-2xl lg:font-light short:text-sm small:text-sm"
              >
                <TunedText text={member.bio} isOn={isHere} delay={500} />
              </motion.p>
              <motion.p variants={line} className="mt-5 text-sm text-white/80 italic md:mt-8 md:text-base short:mt-2 short:text-sm">
                <TunedText text={member.signature} isOn={isHere} delay={900} />
              </motion.p>
              <motion.div variants={line} className="mt-4 md:mt-6 short:mt-1">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setWatched(member)}
                  className={`-ml-2 flex min-h-11 items-center gap-3 rounded-full px-2 text-left text-sm font-semibold text-white transition-colors hover:text-(--mood) md:text-base ${FOCUS_RING}`}
                >
                  <Play aria-hidden size={18} className="shrink-0 fill-current" />
                  Watch them play {member.live.title}
                </button>
              </motion.div>
            </motion.div>
          </motion.article>
        </AnimatePresence>

        {isLit && (
          <p
            className={`pointer-events-none absolute top-14 left-6 text-sm text-white/80 transition-opacity duration-700 md:top-20 md:left-16 lg:left-24 short:hidden small:hidden ${
              isHere && isPhoto && !hasHeld ? "opacity-100 delay-1000" : "opacity-0"
            }`}
          >
            Hold the picture to turn it into light
          </p>
        )}

        <StopRail
          label="Members of the band"
          names={members.map(({ name }) => name)}
          index={index}
          onPick={goTo}
          className={`absolute transition-opacity duration-500 ${isHere ? "" : "pointer-events-none opacity-0"}`}
        />

        <ChevronDown
          aria-hidden
          size={24}
          className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 transition-opacity duration-700 short:hidden ${
            isHere && index === 0 ? "opacity-100 delay-[1.6s] motion-safe:animate-bounce" : "opacity-0"
          }`}
        />
      </div>
      <LiveVideo live={watched?.live ?? null} onClose={() => setWatched(null)} />
    </section>
  );
}
