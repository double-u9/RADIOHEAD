"use client";

import { useEffect, useRef, useState } from "react";
import AlbumCard from "@/components/albums/AlbumCard";
import AlbumWorld from "@/components/albums/AlbumWorld";
import { FOCUS_RING } from "@/components/player/controls";
import StopRail from "@/components/layout/StopRail";
import { useStops } from "@/hooks/useStops";
import { albums } from "@/data/albums";
import { useWorldStore } from "@/store/world-store";

type View = "worlds" | "covers";

function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <div role="group" aria-label="View" className="flex rounded-full bg-black/60 p-1">
      {(["worlds", "covers"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={view === option}
          onClick={() => onChange(option)}
          className={`h-11 rounded-full px-5 text-sm font-semibold capitalize transition-colors ${FOCUS_RING} ${
            view === option ? "bg-white text-black" : "text-white/80 hover:text-white"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/** One short swipe, one album */
function Worlds() {
  const ref = useRef<HTMLDivElement>(null);
  const { index, goTo } = useStops(ref, albums.length, { flows: true });
  return (
    <>
      <div ref={ref}>
        {albums.map((album, i) => (
          <AlbumWorld key={album.id} album={album} isFirst={i === 0} />
        ))}
      </div>
      <StopRail label="Albums" names={albums.map((album) => album.title)} index={index} onPick={goTo} className="fixed" />
    </>
  );
}

export default function AlbumsPage() {
  const [view, setView] = useState<View>("worlds");

  useEffect(() => {
    if (view === "covers") useWorldStore.getState().show("static", { light: 0.5 });
  }, [view]);

  return (
    <div className="relative has-player">
      <div
        className={`z-20 flex items-center justify-between gap-4 px-6 md:px-12 ${
          view === "worlds" ? "absolute inset-x-0 top-20 md:top-24 short:top-14!" : "pt-28 pb-10"
        }`}
      >
        <h1 className="text-[min(1.5rem,6vw)] font-black tracking-[-0.03em] whitespace-nowrap text-white md:text-4xl short:text-lg!">Nine albums</h1>
        <ViewSwitch view={view} onChange={setView} />
      </div>

      {view === "worlds" ? (
        <Worlds />
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-12 px-6 pb-32 sm:grid-cols-2 md:gap-x-10 md:px-12 lg:grid-cols-3">
          {albums.map((album, i) => (
            <AlbumCard key={album.id} album={album} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
