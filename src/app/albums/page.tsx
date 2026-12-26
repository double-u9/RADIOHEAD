"use client";

import { useEffect, useRef, useState } from "react";
import AlbumWorld from "@/components/albums/AlbumWorld";
import CoverWall from "@/components/albums/CoverWall";
import SongSky from "@/components/albums/SongSky";
import { FOCUS_RING } from "@/components/player/controls";
import StopRail from "@/components/layout/StopRail";
import { useStops } from "@/hooks/useStops";
import { albums } from "@/data/albums";

const VIEWS = ["worlds", "covers", "songs"] as const;
type View = (typeof VIEWS)[number];
/** The way back from an album leads to the view it was opened from */
let lastView: View = "worlds";

function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <div role="group" aria-label="View" className="flex rounded-full bg-black/60 p-1">
      {VIEWS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={view === option}
          onClick={() => onChange(option)}
          className={`h-11 rounded-full px-4 text-sm md:px-5 font-semibold capitalize transition-colors ${FOCUS_RING} ${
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
  const [view, setView] = useState<View>(lastView);
  // A link can lead straight to one of them, such as /albums#songs
  useEffect(() => {
    const asked = VIEWS.find((option) => window.location.hash === `#${option}`);
    if (!asked) return;
    lastView = asked;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server never sees this part of the address
    setView(asked);
  }, []);
  const change = (next: View) => {
    lastView = next;
    setView(next);
  };

  return (
    <div className="relative has-player">
      <div
        className={`z-20 flex items-center justify-between gap-4 px-6 md:px-12 ${
          view === "worlds" ? "absolute inset-x-0 top-20 md:top-24 short:top-14!" : "pt-24 pb-8 short:pt-14 short:pb-2"
        }`}
      >
        <h1 className="text-[min(1.5rem,6vw)] font-black tracking-[-0.03em] whitespace-nowrap text-white max-sm:sr-only md:text-4xl short:text-lg!">Nine albums</h1>
        <ViewSwitch view={view} onChange={change} />
      </div>

      {view === "worlds" && <Worlds />}
      {view === "covers" && <CoverWall />}
      {view === "songs" && <SongSky />}
    </div>
  );
}
