"use client";

import { useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import PlayButton from "@/components/tracks/PlayButton";
import { getAlbumWorld } from "@/lib/player-media";
import { useMiddle, useWorldStore } from "@/store/world-store";
import type { Album } from "@/types";

/** One album, one screen. Its world appears when it reaches the middle. */
export default function AlbumWorld({ album, isFirst }: { album: Album; isFirst: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useMiddle(
    ref,
    useCallback((inside) => inside && useWorldStore.getState().show(getAlbumWorld(album), { aside: true }), [album])
  );

  return (
    <section ref={ref} className="flex min-h-svh flex-col justify-end px-6 pt-28 pb-28 md:px-12 short:pt-26 short:pb-22">
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ amount: 0.4 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12"
      >
        <Link href={`/albums/${album.id}`} className={`group flex min-w-0 flex-col gap-3 ${FOCUS_RING}`}>
          <span className="text-lg font-medium text-white/85 tabular-nums">{album.year}</span>
          <h2
            className="max-w-[11ch] short:max-w-none leading-[0.88] font-black tracking-[-0.045em] text-balance text-white transition-transform duration-700 ease-out group-hover:translate-x-2"
            style={{ fontSize: `clamp(3rem, min(${album.title.length > 14 ? 11.5 : 14}vw, 26svh), 10rem)` }}
          >
            <TunedText text={album.title} />
          </h2>
        </Link>
        <div className="flex shrink-0 items-end gap-5">
          <Link href={`/albums/${album.id}`} aria-hidden tabIndex={-1} className="group relative h-28 w-28 shrink-0 overflow-hidden md:h-52 md:w-52 short:h-28! short:w-28!">
            <Image
              src={album.coverPath}
              alt=""
              fill
              priority={isFirst}
              sizes="(max-width: 768px) 112px, 208px"
              className="object-cover transition duration-700 group-hover:scale-105"
            />
          </Link>
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm leading-snug text-white/85">
              {album.trackCount} songs
              <br />
              {album.label}
            </p>
            <PlayButton album={album} />
          </div>
        </div>
      </motion.div>
    </section>
  );
}
