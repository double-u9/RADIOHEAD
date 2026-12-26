"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search as SearchIcon, X } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import { QueueButton } from "@/components/tracks/TrackList";
import { albums } from "@/data/albums";
import { useBackButton } from "@/hooks/useBackButton";
import { useGuestWorld } from "@/hooks/useGuestWorld";
import { useModal } from "@/hooks/useModal";
import { getAlbumWorld, getCoverUrl, trackKey } from "@/lib/player-media";
import { searchSongs, simplify, type Match } from "@/lib/search";
import type { SceneId } from "@/lib/world/scene";
import { usePlayerStore } from "@/store/player-store";
import { useSearchStore } from "@/store/search-store";
import { useWorldStore } from "@/store/world-store";

const PAGES = [
  ...albums.map(({ id, title, year }) => ({ href: `/albums/${id}`, world: id, title, detail: `Album, ${year}` })),
  { href: "/b-sides", world: "b-sides", title: "B-Sides", detail: "Collection" },
  { href: "/minidiscs", world: "minidiscs", title: "Mini Discs", detail: "Collection" },
  { href: "/towering", world: "towering", title: "Towering Above the Rest", detail: "Collection" },
  { href: "/tape", world: "moon-shaped-pool", title: "Your Tape", detail: "Mixtape" },
  { href: "/signal", world: "signal", title: "Name the song", detail: "Game" },
];

/** The part of a line that was asked for stands out. Accents and punctuation can hide it. */
function Marked({ text, query }: { text: string; query: string }): ReactNode {
  const at = text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (at < 0) return text;
  const end = at + query.trim().length;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-semibold text-(--mood)">{text.slice(at, end)}</mark>
      {text.slice(end)}
    </>
  );
}

function play({ song, line }: Match) {
  const player = usePlayerStore.getState();
  player.playTrack(song.album, song.track);
  // A line of a timed song starts right where it is sung
  if (line?.time) player.seek(line.time);
  useSearchStore.getState().close();
}

function Panel() {
  const { close } = useSearchStore.getState();
  const songs = useSearchStore((s) => s.songs);
  const isLoading = useSearchStore((s) => s.isLoading);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState("");
  const query = useDeferredValue(input);
  const plain = simplify(query);
  const matches = useMemo(() => searchSongs(songs, query), [songs, query]);
  const pages = plain ? PAGES.filter(({ title }) => ` ${simplify(title)}`.includes(` ${plain}`)).slice(0, 2) : [];
  const best = matches[0];

  // The world of what is found comes in behind the list
  const found = pages[0]?.world ?? (best ? getAlbumWorld(best.song.album) : null);
  const [shown, setShown] = useState<SceneId | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setShown(found), 260);
    return () => clearTimeout(timer);
  }, [found]);
  useGuestWorld(true, shown, 0.42, true);

  useModal(rootRef, inputRef);
  useBackButton(true, close);

  // The keyboard of a phone covers the page without resizing it
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      if (!rootRef.current) return;
      rootRef.current.style.height = `${view.height}px`;
      rootRef.current.style.top = `${view.offsetTop}px`;
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // The player's shortcuts stay out of the search
    e.stopPropagation();
    if (e.key === "Escape") close();
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const stops = [inputRef.current!, ...rootRef.current!.querySelectorAll<HTMLElement>("[data-result]")];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    // On a phone the list grows upwards from the field
    const isUpwards = window.matchMedia("(width < 48rem)").matches;
    const step = (e.key === "ArrowDown") !== isUpwards ? 1 : -1;
    stops[Math.min(stops.length - 1, Math.max(0, at + step))].focus();
  };

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal
      aria-label="Search"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-x-0 top-0 z-[80] flex h-dvh flex-col-reverse bg-black/45 outline-none md:flex-col"
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const now = searchSongs(songs, input)[0];
          if (now) play(now);
        }}
        className="mx-auto flex w-full max-w-4xl shrink-0 items-center gap-3 px-6 pb-[env(safe-area-inset-bottom)] md:px-12 md:pt-10 short:pt-2"
      >
        <SearchIcon aria-hidden size={22} className="shrink-0 text-white/75" />
        <input
          ref={inputRef}
          type="text"
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search every song"
          placeholder="Song, album or lyric"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="h-18 min-w-0 flex-1 bg-transparent text-3xl font-black tracking-[-0.04em] text-white caret-(--mood) outline-none placeholder:text-white/50 md:h-24 md:text-5xl short:h-14 short:text-2xl"
        />
        <IconButton label="Close search" onClick={close} className="-mr-2.5">
          <X size={22} />
        </IconButton>
      </form>

      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain border-b border-white/25 md:flex-col md:border-t md:border-b-0">
        <div className="mx-auto w-full max-w-4xl px-6 py-4 md:px-12">
          <p role="status" className={best || pages.length ? "sr-only" : "py-6 text-base leading-relaxed text-white/75"}>
            {plain
              ? best || pages.length
                ? `${matches.length} songs`
                : isLoading
                  ? "Still reading the archives…"
                  : `Nothing sounds like “${query.trim()}”.`
              : `${songs.length} songs. A line you remember works too: the song starts right there.`}
          </p>
          <ol className="flex flex-col-reverse md:flex-col">
            {pages.map(({ href, title, detail }) => (
              <li key={href}>
                <Link
                  href={href}
                  data-result
                  onClick={close}
                  className={`flex min-h-16 flex-col justify-center py-2 hover:bg-white/5 ${FOCUS_RING}`}
                >
                  <span className="text-4xl leading-none font-black tracking-[-0.045em] text-white md:text-5xl">{title}</span>
                  <span className="text-sm text-white/70">{detail}</span>
                </Link>
              </li>
            ))}
            {matches.map((match) => {
              const { album, track } = match.song;
              const cover = getCoverUrl(album, track);
              return (
                <li key={trackKey(album, track)} className="flex items-center hover:bg-white/5">
                  <button
                    type="button"
                    data-result
                    aria-label={`Play ${track.title}, ${album.title}`}
                    onClick={() => play(match)}
                    className={`flex min-h-16 min-w-0 flex-1 items-center gap-4 py-2 text-left ${FOCUS_RING}`}
                  >
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden bg-white/10">
                      {cover && <Image src={cover} alt="" fill sizes="48px" className="object-cover" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-xl leading-tight font-black tracking-[-0.03em] break-words text-white md:text-2xl">{track.title}</span>
                      <span className="text-sm leading-snug text-white/70">
                        {match.line ? <Marked text={match.line.text} query={query} /> : album.title}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-white/70 tabular-nums">{track.duration}</span>
                  </button>
                  <QueueButton album={album} track={track} />
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </motion.div>
  );
}

/** The way in for a thumb. Steps aside while the page is being read. */
function ThumbButton() {
  const hasTrack = usePlayerStore((s) => s.currentTrack !== null);
  const [isAway, setIsAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const moved = window.scrollY - last;
      if (Math.abs(moved) < 12) return;
      last = window.scrollY;
      setIsAway(moved > 0 && last > 80);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      aria-label="Search"
      onClick={useSearchStore.getState().open}
      className={`search-button fixed right-4 z-40 flex h-13 w-13 items-center justify-center rounded-full border border-white/30 bg-black/85 text-white transition duration-300 focus-visible:translate-y-0 focus-visible:opacity-100 lg:hidden ${
        hasTrack ? "bottom-26" : "bottom-4"
      } ${isAway ? "pointer-events-none translate-y-6 opacity-0" : ""} ${FOCUS_RING}`}
    >
      <SearchIcon size={21} />
    </button>
  );
}

/** Finds any song of the site, from any page. */
export default function Search() {
  const isOpen = useSearchStore((s) => s.isOpen);
  // Only the home page has an opening screen, and it stands alone
  const isOpening = useWorldStore((s) => !s.entered);
  const isHome = usePathname() === "/";
  // The answers of the game go all the way to the edge of the screen
  const isGuessing = useWorldStore((s) => s.guessing);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input:not([type='range']), textarea, dialog")) return;
      if (useWorldStore.getState().vanished) return;
      e.preventDefault(); // Firefox has a search of its own on this key
      useSearchStore.getState().open();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      {!(isHome && isOpening) && !isGuessing && <ThumbButton />}
      <AnimatePresence>{isOpen && <Panel />}</AnimatePresence>
    </>
  );
}
