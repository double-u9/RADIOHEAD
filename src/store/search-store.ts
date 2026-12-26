"use client";

import { create } from "zustand";
import { albums } from "@/data/albums";
import { B_SIDES, MINI_DISCS, toweringDisc, type CollectionInfo } from "@/data/collections";
import { parseLyrics } from "@/lib/lyrics";
import { trackKey } from "@/lib/player-media";
import { makeSong, type Song } from "@/lib/search";
import type { Track } from "@/types";

interface SearchState {
  isOpen: boolean;
  songs: Song[];
  /** Some collections are still on their way */
  isLoading: boolean;
  open: () => void;
  close: () => void;
}

async function read<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

const studio = albums.flatMap((album) => album.tracks.map((track) => makeSong(album, track)));

export const useSearchStore = create<SearchState>((set, get) => {
  /** What was read already, by collection. A part that failed is tried again next time. */
  const parts = new Map<string, Song[]>();

  const readPart = async (name: string, load: () => Promise<Song[]>) => {
    if (parts.has(name)) return;
    try {
      parts.set(name, await load());
    } catch (error) {
      console.warn(`The search is missing a part (${name}):`, error);
      return;
    }
    const { studio: withWords = studio, ...others } = Object.fromEntries(parts);
    set({ songs: [withWords, ...Object.values(others)].flat() });
  };

  const readCollection = (info: CollectionInfo, url: string) =>
    readPart(info.title, async () => {
      const tracks = await read<Track[]>(url);
      const album = { ...info, tracks, trackCount: tracks.length };
      return tracks.map((track) => makeSong(album, track, parseLyrics(track.lyrics, false)?.lines));
    });

  const load = async () => {
    if (get().isLoading) return;
    set({ isLoading: true });
    await Promise.all([
      // The same studio songs, now with their words
      readPart("studio", async () => {
        const lyrics = await read<Record<string, string>>("/api/lyrics/albums");
        return albums.flatMap((album) =>
          album.tracks.map((track) => makeSong(album, track, parseLyrics(lyrics[trackKey(album, track)])?.lines))
        );
      }),
      readCollection(B_SIDES, "/api/bsides"),
      readCollection(MINI_DISCS, "/api/minidiscs"),
    ]);
    const discs = await read<{ folderName: string; trackCount: number }[]>("/api/towering").catch(() => []);
    // One at a time: the first visit makes the server read every file of the disc
    for (const { folderName, trackCount } of discs) {
      if (trackCount) await readCollection(toweringDisc(folderName), `/api/towering/${encodeURIComponent(folderName)}`);
    }
    set({ isLoading: false });
  };

  return {
    isOpen: false,
    songs: studio,
    isLoading: false,
    open: () => {
      set({ isOpen: true });
      void load();
    },
    close: () => set({ isOpen: false }),
  };
});
