"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, Check, FolderOpen, RotateCw } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import { getTrackUrl } from "@/lib/player-media";
import {
  isOnPhone,
  offerElsewhere,
  saveSongs,
  useInApp,
  usePhoneStore,
  useSavedSong,
  type SavedSong,
} from "@/store/phone-store";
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
  const isHere = usePhoneStore((s) => isOnPhone(s, album, track));
  const isAlone = usePhoneStore((s) => s.isAlone);
  if (!inApp) return null;
  if (isHere) {
    return (
      <span role="img" aria-label={`${track.title} is on the phone`} className="flex h-11 w-11 shrink-0 items-center justify-center">
        <Check size={18} strokeWidth={2.25} className="text-(--mood)" />
      </span>
    );
  }
  if (isAlone) {
    return (
      <IconButton label={`Hear ${track.title} elsewhere`} aria-haspopup="dialog" onClick={() => offerElsewhere(album, track)}>
        <ArrowUpRight size={18} strokeWidth={1.75} />
      </IconButton>
    );
  }
  const canSave = !song || song.state === "failed";
  const label = !song
    ? `Save ${track.title} on the phone`
    : song.state === "failed"
      ? `${track.title} was not saved: ${song.problem}. Try again`
      : `${track.title} is on its way to the phone`;
  return (
    <IconButton label={label} aria-disabled={!canSave} onClick={() => canSave && saveSongs(album, [track])}>
      {!song && <ArrowDownToLine size={18} strokeWidth={1.75} />}
      {song?.state === "failed" && <RotateCw size={18} strokeWidth={1.75} className="text-[#ff9d8a]" />}
      {song?.state === "waiting" && <Ring song={song} />}
    </IconButton>
  );
}

/** Saves a whole album or collection on the phone. Only in the Android app. */
export function SaveAlbumButton({ album }: { album: Album }) {
  const inApp = useInApp();
  const { songs, own, isAlone } = usePhoneStore();
  if (!inApp || !album.tracks.length) return null;

  const here = album.tracks.filter((track) => isOnPhone({ songs, own }, album, track)).length;
  if (isAlone) {
    return (
      <Link href="/phone" className={`flex h-12 items-center gap-2 text-sm font-semibold text-white tabular-nums hover:text-white/75 ${FOCUS_RING}`}>
        {here ? <Check size={17} strokeWidth={2.25} className="text-(--mood)" /> : <FolderOpen size={17} strokeWidth={2} />}
        {here ? `${here} of ${album.tracks.length} on the phone` : "Add your songs"}
      </Link>
    );
  }
  const states = album.tracks.map((track) =>
    isOnPhone({ songs, own }, album, track) ? "saved" : songs[decodeURIComponent(getTrackUrl(album, track))]?.state
  );
  const saved = here;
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
