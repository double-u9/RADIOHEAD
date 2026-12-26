"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, FolderOpen, X } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import { officialLinks } from "@/data/official";
import { useBackButton } from "@/hooks/useBackButton";
import { useModal } from "@/hooks/useModal";
import { closeMissing, usePhoneStore } from "@/store/phone-store";
import type { Album, Track } from "@/types";

const ROW = `flex min-h-16 items-center justify-between gap-4 border-t border-white/15 text-xl font-bold tracking-tight text-white transition-colors hover:text-white/75 ${FOCUS_RING}`;

function Sheet({ album, track }: { album: Album; track: Track }) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref);
  useBackButton(true, closeMissing);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && closeMissing();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const { youtube, spotify } = officialLinks(album, track);

  return (
    <div className="fixed inset-0 z-[70] flex items-end bg-black/70" onClick={(e) => e.target === e.currentTarget && closeMissing()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="missing-song"
        tabIndex={-1}
        className="w-full bg-neutral-950 px-6 pt-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] outline-none md:px-12"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="missing-song" className="pt-2 text-4xl leading-[0.95] font-black tracking-[-0.045em] text-balance text-white">
            {track.title}
          </h2>
          <IconButton label="Close" onClick={closeMissing} className="-mr-3">
            <X size={22} strokeWidth={1.75} />
          </IconButton>
        </div>
        <p className="mt-3 mb-6 max-w-[44ch] text-base text-white/80">
          This song is not on your phone. Hear it from the band, or add your own file of it.
        </p>
        <a href={youtube} target="_blank" rel="noreferrer" className={ROW}>
          {youtube.includes("/watch") ? "Open on YouTube" : "Find on YouTube"} <ArrowUpRight size={20} aria-hidden />
        </a>
        <a href={spotify} target="_blank" rel="noreferrer" className={ROW}>
          Find on Spotify <ArrowUpRight size={20} aria-hidden />
        </a>
        <Link href="/phone" onClick={closeMissing} className={ROW}>
          Add your songs <FolderOpen size={20} aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/** In the Android app without a computer: where else a song can be heard. */
export default function MissingSong() {
  const missing = usePhoneStore((s) => s.missing);
  return missing && <Sheet {...missing} />;
}
