"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { Search, Shuffle, X } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import { SaveAlbumButton } from "@/components/phone/SaveButtons";
import TunedText from "@/components/text/TunedText";
import { DisappearButton } from "@/components/world/Vanish";
import type { CollectionInfo } from "@/data/collections";
import { useCollection } from "@/hooks/useCollection";
import { playable } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";
import { usePageWorld } from "@/store/world-store";
import type { Track } from "@/types";
import LetterRail from "./LetterRail";
import PageHero from "./PageHero";
import PlayButton from "./PlayButton";
import TrackList from "./TrackList";

/** Lists shorter than this do not need a search */
const SEARCH_FROM = 20;

interface CollectionPageProps {
  /** Route that returns the tracks */
  url: string;
  album: CollectionInfo;
  world: string;
  title: string;
  intro: string;
  above?: ReactNode;
  covers?: boolean;
}

/** B-sides, Mini Discs and the archive discs: a world, a title and a list of tracks. */
export default function CollectionPage({ url, album: info, world, title, intro, above, covers }: CollectionPageProps) {
  usePageWorld(world);
  const { items, loading, failed } = useCollection<Track>(url);
  const [search, setSearch] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const album = useMemo(() => ({ ...info, tracks: items, trackCount: items.length }), [info, items]);

  const words = search.trim().toLowerCase();
  const found = words ? items.filter((t) => t.title.toLowerCase().includes(words)) : items;

  return (
    <div className="has-player">
      <PageHero
        title={title}
        above={above}
        intro={
          <>
            {intro} {items.length > 0 && `${items.length} ${items.length === 1 ? "track" : "tracks"}.`}
          </>
        }
      >
        <PlayButton album={album} />
        <SaveAlbumButton album={album} />
        <button
          type="button"
          disabled={!items.length}
          onClick={() => {
            const songs = playable(album);
            usePlayerStore.getState().playTrack(album, songs[Math.floor(Math.random() * songs.length)]);
          }}
          className={`flex h-12 items-center gap-2 text-sm font-semibold text-white hover:text-white/75 disabled:opacity-40 ${FOCUS_RING}`}
        >
          <Shuffle size={16} strokeWidth={2} /> Surprise me
        </button>
        <DisappearButton />
      </PageHero>

      <section aria-label="Tracks" className="px-6 pt-6 pb-24 md:px-12">
        {items.length >= SEARCH_FROM && (
          <div className="mb-6 flex h-13 max-w-md items-center border-b border-white/40 focus-within:border-white">
            <Search size={18} className="mr-3 shrink-0 text-white/75" />
            <input
              type="text"
              aria-label="Find a song"
              placeholder="Find a song"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-full min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/65"
            />
            {search && (
              <IconButton label="Clear" onClick={() => setSearch("")}>
                <X size={17} />
              </IconButton>
            )}
          </div>
        )}
        {loading && <p className="py-16 text-white/75"><TunedText text="Reading the tapes…" isOn /></p>}
        {failed && <p className="py-16 text-white/75">This list could not be loaded. Reload the page to try again.</p>}
        {!loading && !failed && !items.length && (
          <p className="py-16 text-white/75">There are no audio files in this folder yet.</p>
        )}
        {words && !found.length && <p className="py-10 text-white/75">No song is called “{search.trim()}”.</p>}
        <div ref={listRef}>
          <TrackList album={album} tracks={found} covers={covers} />
        </div>
        {found.length >= SEARCH_FROM && <LetterRail tracks={found} listRef={listRef} />}
      </section>
    </div>
  );
}
