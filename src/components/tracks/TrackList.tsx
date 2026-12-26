"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { BookOpen, Check, ListPlus, Play } from "lucide-react";
import { FOCUS_RING, IconButton, PlayingBars } from "@/components/player/controls";
import { SaveTrackButton } from "@/components/phone/SaveButtons";
import LiveWave from "@/components/tracks/LiveWave";
import SongStory, { storyOf } from "@/components/tracks/SongStory";
import { getCoverUrl, trackKey } from "@/lib/player-media";
import { offerElsewhere } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";
import type { Album, Track } from "@/types";

export function QueueButton({ album, track }: { album: Album; track: Track }) {
  const [added, setAdded] = useState(false);
  return (
    <IconButton
      label={added ? `${track.title} was added to the queue` : `Add ${track.title} to the queue`}
      onClick={() => {
        usePlayerStore.getState().addToQueue(album, track);
        setAdded(true);
        setTimeout(() => setAdded(false), 1600);
      }}
    >
      {added ? <Check size={18} strokeWidth={2} /> : <ListPlus size={18} strokeWidth={1.75} />}
    </IconButton>
  );
}

interface TrackListProps {
  album: Album;
  /** Fewer than the album has when the list is filtered */
  tracks?: Track[];
  /** Show each track's own cover in place of its number */
  covers?: boolean;
}

/** The songs of an album or collection, each with its story. */
export default function TrackList({ album, tracks = album.tracks, covers = false }: TrackListProps) {
  const [told, setTold] = useState<Track | null>(null);
  const activeFile = usePlayerStore((s) => (s.currentAlbum?.id === album.id ? s.currentTrack?.fileName : null));
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const hasQueue = usePlayerStore((s) => s.currentTrack !== null);
  const { playTrack, togglePlay } = usePlayerStore.getState();
  const closeStory = useCallback(() => setTold(null), []);

  return (
    <>
      <ol className="flex flex-col">
        {tracks.map((track) => {
          const isActive = track.fileName === activeFile;
          const hasStory = storyOf(track).length > 0;
          return (
            <li key={trackKey(album, track)} className="border-t border-white/15 last:border-b">
              <div className="relative flex items-center">
                {isActive && <LiveWave isPlaying={isPlaying} />}
                <button
                  type="button"
                  aria-label={`${isActive && isPlaying ? "Pause" : "Play"} ${track.title}`}
                  onClick={() => {
                    if (isActive) togglePlay();
                    else if (!offerElsewhere(album, track)) playTrack(album, track);
                  }}
                  className={`group relative flex min-h-18 min-w-0 flex-1 items-center gap-3 py-3 text-left ${FOCUS_RING}`}
                >
                  <span className="relative flex h-11 w-10 shrink-0 items-center justify-center overflow-hidden text-sm font-semibold text-(--mood) tabular-nums md:w-12">
                    {covers && (
                      <Image
                        src={getCoverUrl(album, track)}
                        alt=""
                        fill
                        sizes="48px"
                        className={`object-cover transition ${isActive ? "brightness-40" : "group-hover:brightness-40"}`}
                      />
                    )}
                    <span className="relative">
                      {isActive ? (
                        <PlayingBars paused={!isPlaying} />
                      ) : (
                        <>
                          {!covers && <span className="group-hover:hidden">{track.number}</span>}
                          <Play size={15} fill="currentColor" className="hidden text-white group-hover:block" />
                        </>
                      )}
                    </span>
                  </span>
                  <span
                    className={`tune-row min-w-0 flex-1 leading-[1.05] font-black tracking-[-0.035em] text-balance break-words transition-colors ${
                      covers ? "text-xl md:text-3xl" : "text-[min(1.6rem,6.4vw)] md:text-5xl"
                    } ${isActive ? "text-(--mood)" : "text-white group-hover:text-(--mood) group-active:text-(--mood)"}`}
                  >
                    {track.title}
                    <span className="mt-1.5 block text-xs font-medium tracking-normal text-white/70 tabular-nums md:hidden">
                      {track.duration}
                    </span>
                  </span>
                  <span className="hidden shrink-0 px-1 text-sm text-white/70 tabular-nums md:block">{track.duration}</span>
                </button>
                {hasQueue && <QueueButton album={album} track={track} />}
                <SaveTrackButton album={album} track={track} />
                {hasStory && (
                  <IconButton label={`Story of ${track.title}`} aria-haspopup="dialog" onClick={() => setTold(track)}>
                    <BookOpen size={18} strokeWidth={1.75} />
                  </IconButton>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {told && (
        <SongStory
          album={album}
          tracks={tracks.filter((track) => storyOf(track).length > 0)}
          start={told}
          onClose={closeStory}
        />
      )}
    </>
  );
}
