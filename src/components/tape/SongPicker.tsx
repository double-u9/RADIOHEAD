"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Plus } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import { albums } from "@/data/albums";
import { formatTime } from "@/lib/player-media";
import { isSame, roomOn, SIDE_NAMES, songsOf } from "@/lib/tape";
import { tick } from "@/lib/tick";
import { useTapeStore } from "@/store/tape-store";

/** Every album as a shelf. A tap puts a song on the side that is up, or takes it off. */
export default function SongPicker() {
  const { mine, side, toggle } = useTapeStore();
  const [album, setAlbum] = useState(albums[2]);
  const taken = songsOf(mine);
  const room = roomOn(mine.sides[side]);

  return (
    <section aria-labelledby="tape-shelf" className="mt-14">
      <h2 id="tape-shelf" className="px-6 text-2xl font-black tracking-[-0.03em] text-white md:px-12 md:text-3xl">
        Record on side {SIDE_NAMES[side]}
      </h2>
      <p className="mt-1 px-6 text-sm text-white/75 tabular-nums md:px-12" aria-live="polite">
        {formatTime(room)} left. Tap a song to put it on.
      </p>
      <div role="group" aria-label="Album" className="scrollbar-hide mt-5 flex gap-2.5 overflow-x-auto px-6 py-1.5 md:px-12">
        {albums.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-label={option.title}
            aria-pressed={option === album}
            onClick={() => setAlbum(option)}
            className={`relative h-18 w-18 shrink-0 transition duration-300 ${FOCUS_RING} ${
              option === album ? "-translate-y-1 opacity-100" : "opacity-50 hover:opacity-100"
            }`}
          >
            <Image src={option.coverPath} alt="" fill sizes="72px" className="object-cover" />
          </button>
        ))}
      </div>
      <ul aria-label={album.title} className="mt-4 px-6 md:px-12">
        {album.tracks.map((track) => {
          const song = { album, track };
          const isOn = taken.some((other) => isSame(other, song));
          const fits = track.durationSeconds <= room;
          return (
            <li key={track.fileName} className="border-t border-white/12">
              <button
                type="button"
                aria-pressed={isOn}
                disabled={!isOn && !fits}
                onClick={() => {
                  tick();
                  toggle(song);
                }}
                className={`flex min-h-14 w-full items-center gap-4 py-2 text-left text-white disabled:text-white/45 ${FOCUS_RING}`}
              >
                <span className={`min-w-0 flex-1 text-lg leading-tight font-bold tracking-[-0.02em] ${isOn ? "text-(--mood)" : ""}`}>
                  {track.title}
                </span>
                <span className="text-sm text-white/65 tabular-nums">{formatTime(track.durationSeconds)}</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center">
                  {isOn ? <Check aria-hidden size={20} strokeWidth={3} className="text-(--mood)" /> : fits && <Plus aria-hidden size={20} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
