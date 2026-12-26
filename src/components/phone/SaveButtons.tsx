"use client";

import { ArrowDownToLine, Check, RotateCw } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import { getTrackUrl } from "@/lib/player-media";
import { saveSongs, useInApp, usePhoneStore, useSavedSong, type SavedSong } from "@/store/phone-store";
import type { Album, Track } from "@/types";

/** A ring that fills while a song comes to the phone. */
function Ring({ song }: { song: SavedSong }) {
  const done = song.size ? song.have / song.size : 0;
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="h-5 w-5 -rotate-90 text-(--mood)" fill="none" strokeWidth="2">
      <circle cx="10" cy="10" r="8" stroke="white" strokeOpacity="0.25" />
      <circle cx="10" cy="10" r="8" stroke="currentColor" pathLength="1" strokeDasharray={`${done} 1`} />
    </svg>
  );
}

/** Saves one song on the phone. Only in the Android app. */
export function SaveTrackButton({ album, track }: { album: Album; track: Track }) {
  const inApp = useInApp();
  const song = useSavedSong(album, track);
  if (!inApp) return null;
  const canSave = !song || song.state === "failed";
  const label = !song
    ? `Save ${track.title} on the phone`
    : song.state === "failed"
      ? `${track.title} was not saved: ${song.problem}. Try again`
      : song.state === "saved"
        ? `${track.title} is on the phone`
        : `${track.title} is on its way to the phone`;
  return (
    <IconButton label={label} aria-disabled={!canSave} onClick={() => canSave && saveSongs(album, [track])}>
      {!song && <ArrowDownToLine size={18} strokeWidth={1.75} />}
      {song?.state === "failed" && <RotateCw size={18} strokeWidth={1.75} className="text-[#ff9d8a]" />}
      {song?.state === "waiting" && <Ring song={song} />}
      {song?.state === "saved" && <Check size={18} strokeWidth={2.25} className="text-(--mood)" />}
    </IconButton>
  );
}

/** Saves a whole album or collection on the phone. Only in the Android app. */
export function SaveAlbumButton({ album }: { album: Album }) {
  const inApp = useInApp();
  const songs = usePhoneStore((s) => s.songs);
  if (!inApp || !album.tracks.length) return null;

  const states = album.tracks.map((track) => songs[decodeURIComponent(getTrackUrl(album, track))]?.state);
  const saved = states.filter((state) => state === "saved").length;
  const isComing = states.includes("waiting");
  const isSaved = saved === album.tracks.length;
  const missing = album.tracks.filter((_, i) => !states[i] || states[i] === "failed");

  return (
    <button
      type="button"
      disabled={!missing.length}
      onClick={() => saveSongs(album, missing)}
      className={`flex h-12 items-center gap-2 text-sm font-semibold text-white tabular-nums hover:text-white/75 ${FOCUS_RING}`}
    >
      {isSaved ? (
        <Check size={17} strokeWidth={2.25} className="text-(--mood)" />
      ) : (
        <ArrowDownToLine size={17} strokeWidth={2} className={isComing ? "animate-pulse text-(--mood)" : ""} />
      )}
      {isSaved ? "On the phone" : isComing ? `Saving, ${saved} of ${album.tracks.length}` : saved ? "Save the rest" : "Save"}
    </button>
  );
}
