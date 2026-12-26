"use client";

import { useEffect, useMemo, useState } from "react";
import { getLyricsUrl, hasLyrics, trackKey } from "@/lib/player-media";
import { parseLyrics, type Lyrics } from "@/lib/lyrics";
import type { Album, Track } from "@/types";

const cache = new Map<string, string | null>();
const INSTRUMENTAL = /^\[au:\s*instrumental\]/i;

/** The best lyrics there are: timed ones, else plain ones. Fails when the search could not be made. */
async function fetchLyrics(album: Album, track: Track): Promise<string | null> {
  let own = track.lyrics ?? null;
  if (!own) {
    const file = await fetch(getLyricsUrl(album, track));
    if (file.ok) own = await file.text();
  }
  if (own && (INSTRUMENTAL.test(own) || parseLyrics(own)?.synced)) return own;

  const title = track.title.replace(/\s*\((Remastered|Live|Again|.*version.*)\)/gi, "").trim();
  const query = new URLSearchParams({ artist: "Radiohead", title, duration: String(track.durationSeconds) });
  const online = await fetch(`/api/lyrics?${query}`);
  if (!online.ok) throw new Error(`The lyrics search answered ${online.status}`);
  const found: string | null = (await online.json()).lyrics ?? null;
  return own && !parseLyrics(found)?.synced ? own : found;
}

/** Lyrics of the current track, from its own data, a local file or the lyrics API. */
export function useLyrics(album: Album | null, track: Track | null) {
  const available = !!album && !!track && hasLyrics(album, track);
  const key = available ? trackKey(album, track) : null;
  const [fetched, setFetched] = useState<{ key: string; text: string | null } | null>(null);

  useEffect(() => {
    if (!key || !album || !track) return;
    let stale = false;
    const load = async () => {
      if (!cache.has(key)) {
        try {
          const text = await fetchLyrics(album, track);
          cache.set(key, text && text.trim().length > 20 ? text : null);
        } catch (error) {
          // Not kept, so the next time the song plays it is tried again
          console.warn("The lyrics could not be loaded:", error);
        }
      }
      if (!stale) setFetched({ key, text: cache.get(key) ?? null });
    };
    load();
    return () => {
      stale = true;
    };
  }, [key, album, track]);

  const own = available ? track.lyrics : undefined;
  const isFetched = fetched?.key === key;
  const ready = !!own || isFetched;
  // A track's own words are there at once; timed ones may follow
  const text = (isFetched && fetched?.text) || own;
  const lyrics: Lyrics | null = useMemo(() => (available ? parseLyrics(text) : null), [available, text]);

  return { available, loading: available && !ready, lyrics };
}
