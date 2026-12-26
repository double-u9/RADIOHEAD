"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import PlayButton from "@/components/tracks/PlayButton";
import { albums } from "@/data/albums";
import { getAlbumWorld } from "@/lib/player-media";
import { tick } from "@/lib/tick";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const DRAG_START_PX = 10;
/** The covers at the sides grow inwards, so none leaves the screen */
const ORIGINS = ["origin-left", "origin-center", "origin-right"];

/**
 * All nine covers as one wall. A thumb that slides over it lights one cover at a time, with its
 * name and its world, and opens the one it lets go of. A mouse does the same by moving.
 */
export default function CoverWall() {
  const [index, setIndex] = useState(() => {
    const playing = albums.findIndex(({ id }) => id === usePlayerStore.getState().currentAlbum?.id);
    return playing < 0 ? albums.findIndex(({ id }) => id === "ok-computer") : playing;
  });
  const router = useRouter();
  const slide = useRef<{ x: number; y: number; isSliding: boolean } | null>(null);
  const wasSlide = useRef(false);
  const album = albums[index];

  useEffect(() => useWorldStore.getState().show(getAlbumWorld(album), { aside: true }), [album]);

  const point = (next: number) => {
    if (next === index) return;
    setIndex(next);
    tick();
  };
  const coverAt = (e: React.PointerEvent) => {
    const cover = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cover-index]");
    return cover ? Number(cover.dataset.coverIndex) : null;
  };

  return (
    <div className="flex min-h-[calc(100svh-10.5rem)] short:min-h-0 flex-col gap-6 pb-28 wide:flex-row wide:items-end wide:gap-12 wide:px-12 wide:pb-16 short:pb-22!">
      <ul
        aria-label="Covers"
        className="mx-auto grid w-[min(100%,calc(100svh-25rem))] shrink-0 touch-none grid-cols-3 select-none wide:mx-0 wide:w-[min(48vw,calc(100svh-15rem))] short:w-[calc(100svh-13.5rem)]!"
        onPointerDown={(e) => {
          wasSlide.current = false;
          if (e.isPrimary && e.button === 0) slide.current = { x: e.clientX, y: e.clientY, isSliding: false };
        }}
        onPointerMove={(e) => {
          const at = slide.current;
          if (e.pointerType !== "mouse" && !at) return;
          if (at && !at.isSliding) {
            if (Math.hypot(e.clientX - at.x, e.clientY - at.y) < DRAG_START_PX) return;
            at.isSliding = wasSlide.current = true;
          }
          const cover = coverAt(e);
          if (cover !== null) point(cover);
        }}
        onPointerUp={(e) => {
          const isSliding = slide.current?.isSliding;
          slide.current = null;
          // Letting go outside the wall is a way to change your mind
          const cover = isSliding ? coverAt(e) : null;
          if (cover !== null) router.push(`/albums/${albums[cover].id}`);
        }}
        onPointerCancel={() => (slide.current = null)}
        // The click that ends a slide is not a tap, and has opened its album already
        onClickCapture={(e) => {
          if (!wasSlide.current || e.detail === 0) return;
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {albums.map((each, i) => (
          <li key={each.id} className={i === index ? "relative z-10" : ""}>
            <Link
              href={`/albums/${each.id}`}
              data-cover-index={i}
              draggable={false}
              onFocus={() => setIndex(i)}
              className={`relative block aspect-square overflow-hidden transition-[scale,opacity] duration-300 ease-out ${ORIGINS[i % 3]} ${FOCUS_RING} ${
                i === index ? "scale-[1.12] shadow-[0_0_4rem_rgb(0_0_0/0.8)]" : "opacity-45"
              }`}
            >
              <Image
                src={each.coverPath}
                alt={`${each.title} cover`}
                fill
                draggable={false}
                sizes="(max-width: 768px) 34vw, 18vw"
                className="object-cover"
              />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-auto w-full px-6 wide:px-0">
        <div className="flex items-center justify-between gap-4 small:justify-start small:gap-6 wide:flex-col-reverse wide:items-start short:flex-row!">
          <p className="text-base text-white/85 tabular-nums">
            {album.year}, {album.trackCount} songs
          </p>
          <PlayButton album={album} />
        </div>
        <h2
          className="mt-3 pr-14 wide:pr-0 leading-[0.95] font-black tracking-[-0.045em] text-balance text-white"
          style={{ fontSize: `clamp(1.7rem, min(${album.title.length > 12 ? 8 : 11.5}vw, 14svh), 7rem)` }}
        >
          <TunedText key={album.id} text={album.title} isOn duration={420} />
        </h2>
      </div>
    </div>
  );
}
