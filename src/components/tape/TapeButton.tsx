"use client";

import { useEffect, useState } from "react";
import { CassetteTape } from "lucide-react";
import { IconButton } from "@/components/player/controls";
import { albums } from "@/data/albums";
import { isSame, SIDE_NAMES, songsOf, type Song } from "@/lib/tape";
import { useTapeStore } from "@/store/tape-store";

const NOTE_MS = 2200;

/** Puts the song that plays on the visitor's tape, on the first side with room for it. */
export default function TapeButton({ song }: { song: Song }) {
  const mine = useTapeStore((s) => s.mine);
  const [note, setNote] = useState<string | null>(null);
  const isOn = songsOf(mine).some((other) => isSame(other, song));

  useEffect(() => useTapeStore.getState().load(), []);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  // A tape holds songs of the nine albums, so that its link stays short
  if (!albums.some(({ id }) => id === song.album.id)) return null;

  const press = () => {
    const side = useTapeStore.getState().record(song);
    setNote(isOn ? "Off the tape" : side === null ? "The tape is full" : `On side ${SIDE_NAMES[side]}`);
  };
  return (
    <span className="relative">
      <IconButton label={isOn ? "Take it off your tape" : "Record it on your tape"} pressed={isOn} onClick={press}>
        <CassetteTape size={21} strokeWidth={1.75} />
      </IconButton>
      <span
        role="status"
        className={`pointer-events-none absolute top-full right-0 mt-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-black transition-opacity duration-200 ${note ? "" : "opacity-0"}`}
      >
        {note}
      </span>
    </span>
  );
}
