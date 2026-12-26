"use client";

import { useCallback, useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { Rock_Salt } from "next/font/google";
import { useMiddle, useWorldStore } from "@/store/world-store";

const rockSalt = Rock_Salt({ weight: "400", subsets: ["latin"] });

const members = [
  {
    id: "thom-yorke",
    name: "Thom Yorke",
    role: "Lead Vocalist, Keyboards, Guitars",
    birthDate: "October 7, 1968",
    bio: "The emotional and thematic core of Radiohead, Yorke's ethereal falsetto and cryptic lyricism define the band's signature sound. His constant push towards electronic experimentation continues to shape modern music.",
    signature: "Ethereal Falsetto & Electronics",
    image: "/shadow/Thom Yorke.png",
  },
  {
    id: "jonny-greenwood",
    name: "Jonny Greenwood",
    role: "Lead Guitar, Keyboards, Orchestral",
    birthDate: "November 5, 1971",
    bio: "A multi-instrumental virtuoso and classically trained composer. Greenwood's aggressive guitar playing in the 90s paved the way for his breathtaking orchestral arrangements in their later work.",
    signature: "Aggressive Guitar & Orchestration",
    image: "/shadow/Jonny Greenwood.png",
  },
  {
    id: "ed-obrien",
    name: "Ed O'Brien",
    role: "Guitars, Backing Vocals, Effects",
    birthDate: "April 15, 1968",
    bio: "The architect of Radiohead's ambient textures. O'Brien uses his guitar not just as an instrument, but as a textural tool to create vast, atmospheric soundscapes and immersive effects.",
    signature: "Ambient Textures & Atmospheric Effects",
    image: "/shadow/Ed O'Brien.png",
  },
  {
    id: "colin-greenwood",
    name: "Colin Greenwood",
    role: "Bass Guitar",
    birthDate: "June 26, 1969",
    bio: "The rhythmic anchor of Radiohead. His melodic, deep-pocket basslines provide the soulful foundation upon which the band builds its most complex sonic architectures.",
    signature: "Melodic & Deep-pocket Basslines",
    image: "/shadow/Colin Greenwood.png",
  },
  {
    id: "philip-selway",
    name: "Philip Selway",
    role: "Drums, Percussion",
    birthDate: "May 23, 1967",
    bio: "Blending human precision with mechanical complexities, Selway's drumming bridges the gap between organic rock and electronic IDM, serving as the heartbeat of the band's evolving rhythm.",
    signature: "Precise & IDM-influenced Rhythms",
    image: "/shadow/Philip Selway.png",
  },
];

function MemberCard({ member, index }: { member: (typeof members)[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isLast = index === members.length - 1;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // Read through a function: Framer Motion hands direct mappings to the browser's own
  // scroll timeline, which measures these offsets differently and fades the card too early
  const progress = useTransform(() => scrollYProgress.get());

  // The photo arrives as scan lines that close into a picture, and leaves into the static
  const leaving = isLast ? 1 : 0;
  const scan = useTransform(progress, [0.3, 0.62], [0.1, 1]);
  const photo = useTransform(progress, [0.25, 0.5, 0.88, 1], [0, 1, 1, leaving]);
  const zoom = useTransform(progress, [0.25, 1], [1.12, 1]);
  const text = useTransform(progress, [0.5, 0.64, 0.86, 0.97], [0, 1, 1, leaving]);
  const y = useTransform(progress, [0.5, 0.64, 0.86, 1], [50, 0, 0, isLast ? 0 : -50]);

  return (
    <div ref={ref} className="h-[190vh] w-full">
      <article className="sticky top-0 flex h-svh w-full items-end overflow-hidden">
        <motion.div
          style={{ opacity: photo, scale: zoom, "--scan": scan } as React.ComponentProps<typeof motion.div>["style"]}
          className="scan absolute inset-0"
        >
          <Image
            src={member.image}
            alt={member.name}
            fill
            className="object-contain object-right-top opacity-90 md:object-[80%_center]"
            sizes="100vw"
          />
        </motion.div>
        <motion.div
          aria-hidden
          style={{ opacity: photo }}
          className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent md:bg-gradient-to-tr md:via-black/40"
        />

        <motion.div
          style={{ opacity: text, y }}
          className="relative w-full max-w-4xl px-6 pb-28 md:px-16 lg:px-24 short:pb-14"
        >
          <p className="mb-3 text-sm text-white/80 short:mb-1">{member.birthDate}</p>
          <h2
            className={`${rockSalt.className} mb-4 text-4xl leading-tight text-[#FF0000] md:mb-6 md:text-6xl lg:text-[6rem] short:mb-2 short:text-3xl`}
          >
            {member.name}
          </h2>
          <p className="mb-4 text-base font-semibold text-white md:mb-6 md:text-xl short:mb-2 short:text-base">{member.role}</p>
          <p className="max-w-3xl text-base leading-relaxed text-white/90 md:text-xl lg:text-2xl lg:font-light short:text-sm">
            {member.bio}
          </p>
          <p className="mt-5 text-sm text-white/80 italic md:mt-8 md:text-base short:mt-2 short:text-sm">{member.signature}</p>
        </motion.div>
      </article>
    </div>
  );
}

export default function BandMembersShowcase() {
  const ref = useRef<HTMLElement>(null);
  useMiddle(
    ref,
    useCallback((inside) => {
      if (inside) useWorldStore.getState().show("static", { signal: 0.6, light: 0.45 });
    }, [])
  );

  return (
    <section ref={ref} aria-label="The band" className="relative">
      {members.map((member, index) => (
        <MemberCard key={member.id} member={member} index={index} />
      ))}
    </section>
  );
}
