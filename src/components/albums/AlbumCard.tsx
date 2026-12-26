"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { FOCUS_RING } from "@/components/player/controls";
import PlayButton from "@/components/tracks/PlayButton";
import { getAlbumWorld } from "@/lib/player-media";
import { useWorldStore } from "@/store/world-store";
import type { Album } from "@/types";

export default function AlbumCard({ album, index }: { album: Album; index: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.1, ease: [0.16, 1, 0.3, 1] }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") useWorldStore.getState().show(getAlbumWorld(album), { light: 0.7 });
      }}
    >
      <Link href={`/albums/${album.id}`} className={`group block ${FOCUS_RING}`}>
        <div className="relative mb-4 aspect-square overflow-hidden">
          <Image
            src={album.coverPath}
            alt={`${album.title} cover`}
            fill
            className="object-cover transition duration-700 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        </div>
      </Link>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl leading-tight font-bold tracking-[-0.02em] text-white">{album.title}</h2>
          <p className="mt-1 text-sm text-white/75">
            {album.year}, {album.trackCount} songs
          </p>
        </div>
        <PlayButton album={album} />
      </div>
    </motion.article>
  );
}
