"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Rock_Salt } from "next/font/google";
import { FOCUS_RING } from "@/components/player/controls";
import { useStops } from "@/hooks/useStops";
import type { WorldId } from "@/lib/world/formations";
import { useWorldStore } from "@/store/world-store";

const rockSalt = Rock_Salt({ weight: "400", subsets: ["latin"] });

interface Member {
  id: string;
  world: WorldId;
  name: string;
  role: string;
  birthDate: string;
  bio: string;
  signature: string;
  image: string;
}

/** Each one plays in front of a world that suits them. */
const members: Member[] = [
  {
    id: "thom-yorke",
    world: "moon-shaped-pool",
    name: "Thom Yorke",
    role: "Lead Vocalist, Keyboards, Guitars",
    birthDate: "October 7, 1968",
    bio: "The emotional and thematic core of Radiohead, Yorke's ethereal falsetto and cryptic lyricism define the band's signature sound. His constant push towards electronic experimentation continues to shape modern music.",
    signature: "Ethereal Falsetto & Electronics",
    image: "/shadow/Thom Yorke.png",
  },
  {
    id: "jonny-greenwood",
    world: "in-rainbows",
    name: "Jonny Greenwood",
    role: "Lead Guitar, Keyboards, Orchestral",
    birthDate: "November 5, 1971",
    bio: "A multi-instrumental virtuoso and classically trained composer. Greenwood's aggressive guitar playing in the 90s paved the way for his breathtaking orchestral arrangements in their later work.",
    signature: "Aggressive Guitar & Orchestration",
    image: "/shadow/Jonny Greenwood.png",
  },
  {
    id: "ed-obrien",
    world: "the-bends",
    name: "Ed O'Brien",
    role: "Guitars, Backing Vocals, Effects",
    birthDate: "April 15, 1968",
    bio: "The architect of Radiohead's ambient textures. O'Brien uses his guitar not just as an instrument, but as a textural tool to create vast, atmospheric soundscapes and immersive effects.",
    signature: "Ambient Textures & Atmospheric Effects",
    image: "/shadow/Ed O'Brien.png",
  },
  {
    id: "colin-greenwood",
    world: "amnesiac",
    name: "Colin Greenwood",
    role: "Bass Guitar",
    birthDate: "June 26, 1969",
    bio: "The rhythmic anchor of Radiohead. His melodic, deep-pocket basslines provide the soulful foundation upon which the band builds its most complex sonic architectures.",
    signature: "Melodic & Deep-pocket Basslines",
    image: "/shadow/Colin Greenwood.png",
  },
  {
    id: "philip-selway",
    world: "king-of-limbs",
    name: "Philip Selway",
    role: "Drums, Percussion",
    birthDate: "May 23, 1967",
    bio: "Blending human precision with mechanical complexities, Selway's drumming bridges the gap between organic rock and electronic IDM, serving as the heartbeat of the band's evolving rhythm.",
    signature: "Precise & IDM-influenced Rhythms",
    image: "/shadow/Philip Selway.png",
  },
];

const EASE = [0.16, 1, 0.3, 1] as const;
/** How long the world is lost in static between two members */
const TUNING_MS = 380;

/** Copies of the photo that arrive from both sides and close into one, like a print in register */
const GHOSTS = [
  { x: -0.34, scale: 1.3, delay: 0, color: "brightness(0.55) sepia(1) saturate(9) hue-rotate(-38deg)" },
  { x: 0.24, scale: 1.18, delay: 0.05, color: "brightness(0.8) contrast(1.3)" },
];

const photo: Variants = {
  hidden: (direction: number) => ({ opacity: 0, x: `${direction * 26}%`, scale: 1.22, "--scan": 0.08 }),
  shown: {
    opacity: 1,
    x: "0%",
    scale: 1,
    "--scan": 1,
    transition: { duration: 1.15, ease: EASE, "--scan": { duration: 0.8, ease: "easeOut" }, opacity: { duration: 0.25 } },
  },
  gone: (direction: number) => ({
    opacity: 0,
    x: `${direction * -18}%`,
    scale: 0.94,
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

function Picture({ member, clip }: { member: Member; clip?: string }) {
  const [isClipReady, setIsClipReady] = useState(false);
  const fit = "object-contain object-right-top md:object-[80%_center]";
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
          <Image src={member.image} alt={member.name} fill sizes="100vw" className={`${fit} opacity-90`} />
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
              <Image src={member.image} alt="" fill sizes="100vw" className={fit} />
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
  // Upwards, the page lands on the last line of the story before this section
  const { index, direction, isHere, goTo } = useStops(ref, members.length, 1.29);
  const reducedMotion = useReducedMotion();
  const clips = useClips();
  const member = members[index];

  // Between two members the station is lost, then the world of the next one comes in
  useEffect(() => {
    if (!isHere) return;
    const { show } = useWorldStore.getState();
    show(member.world, { signal: 0, light: 0.95 });
    const timer = setTimeout(() => show(member.world, { signal: 1, light: 0.42 }), TUNING_MS);
    return () => clearTimeout(timer);
  }, [isHere, member]);

  return (
    <section ref={ref} aria-label="The band" className="relative" style={{ height: `${members.length * 100}svh` }}>
      <div className="sticky top-0 h-dvh w-full overflow-hidden">
        <AnimatePresence custom={direction} initial={false}>
          <motion.article
            key={isHere ? member.id : "away"}
            custom={direction}
            initial="hidden"
            animate={isHere ? "shown" : "hidden"}
            exit="gone"
            className="absolute inset-0 flex items-end"
          >
            <motion.div custom={direction} variants={reducedMotion ? undefined : photo} className="scan absolute inset-0">
              <Picture member={member} clip={reducedMotion ? undefined : clips[member.id]} />
            </motion.div>
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent md:bg-gradient-to-tr md:via-black/40"
            />
            <motion.div
              variants={words}
              className="relative w-full max-w-4xl px-6 pb-28 md:px-16 lg:px-24 short:pb-14"
            >
              <motion.p variants={line} className="mb-3 text-sm text-white/80 short:mb-1">
                {member.birthDate}
              </motion.p>
              <motion.h2
                variants={written}
                className={`${rockSalt.className} mb-4 w-fit text-4xl leading-tight text-[#FF0000] md:mb-6 md:text-6xl lg:text-[6rem] short:mb-2 short:text-3xl`}
              >
                {member.name}
              </motion.h2>
              <motion.p variants={line} className="mb-4 text-base font-semibold text-white md:mb-6 md:text-xl short:mb-2 short:text-base">
                {member.role}
              </motion.p>
              <motion.p
                variants={line}
                className="max-w-3xl text-base leading-relaxed text-white/90 md:text-xl lg:text-2xl lg:font-light short:text-sm"
              >
                {member.bio}
              </motion.p>
              <motion.p variants={line} className="mt-5 text-sm text-white/80 italic md:mt-8 md:text-base short:mt-2 short:text-sm">
                {member.signature}
              </motion.p>
            </motion.div>
          </motion.article>
        </AnimatePresence>

        <nav
          aria-label="Members of the band"
          className={`absolute top-1/2 right-1 z-10 flex -translate-y-1/2 flex-col transition-opacity duration-500 md:right-6 ${
            isHere ? "" : "pointer-events-none opacity-0"
          }`}
        >
          {members.map(({ id, name }, i) => (
            <button
              key={id}
              type="button"
              aria-label={name}
              aria-current={i === index}
              onClick={() => goTo(i)}
              className={`group flex h-11 w-11 items-center justify-end pr-3 short:h-9 ${FOCUS_RING}`}
            >
              <span
                className={`h-0.5 transition-all duration-500 ${
                  i === index ? "w-6 bg-red-600" : "w-3 bg-white/50 group-hover:w-5 group-hover:bg-white"
                }`}
              />
            </button>
          ))}
        </nav>

        <ChevronDown
          aria-hidden
          size={24}
          className={`absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 transition-opacity duration-700 motion-safe:animate-bounce short:hidden ${
            isHere && index === 0 ? "opacity-100 delay-[1.6s]" : "opacity-0"
          }`}
        />
      </div>
    </section>
  );
}
