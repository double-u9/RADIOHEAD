"use client";

import { FOCUS_RING } from "@/components/player/controls";
import { formatTime } from "@/lib/player-media";
import { usePlayerStore } from "@/store/player-store";
import type { Album } from "@/types";

/** The whole album on one line. Each song is as wide as it is long, and fills as it plays. */
export default function AlbumStrip({ album }: { album: Album }) {
  const activeFile = usePlayerStore((s) => (s.currentAlbum?.id === album.id ? s.currentTrack?.fileName : null));
  const played = usePlayerStore((s) =>
    s.currentAlbum?.id === album.id && s.duration ? Math.round((s.progress / s.duration) * 200) / 2 : 0
  );
  const { playTrack, togglePlay } = usePlayerStore.getState();

  return (
    <div className="flex h-14 w-full gap-0.5">
      {album.tracks.map((track) => {
        const isActive = track.fileName === activeFile;
        const label = `${track.title}, ${formatTime(track.durationSeconds)}`;
        return (
          <button
            key={track.fileName}
            type="button"
            aria-label={`Play ${label}`}
            title={label}
            onClick={() => (isActive ? togglePlay() : playTrack(album, track))}
            style={{ flexGrow: track.durationSeconds }}
            className={`group relative min-w-0 basis-0 py-3 ${FOCUS_RING}`}
          >
            <span
              className={`relative block h-full overflow-hidden transition-colors ${
                isActive ? "bg-white/45" : "bg-white/25 group-hover:bg-white/60"
              }`}
            >
              {isActive && <span className="absolute inset-y-0 left-0 bg-(--mood)" style={{ width: `${played}%` }} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
