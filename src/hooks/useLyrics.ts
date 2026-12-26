"use client";

import { useEffect, useMemo, useState } from "react";
import { getLyricsUrl, hasLyrics, trackKey } from "@/lib/player-media";
import { parseLyrics, type Lyrics } from "@/lib/lyrics";
import type { Album, Track } from "@/types";

const cache = new Map<string, string | null>();

async function fetchLyrics(album: Album, track: Track): Promise<string | null> {
  const file = await fetch(getLyricsUrl(album, track));
  if (file.ok) return file.text();

  const title = track.title.replace(/\s*\((Remastered|Live|Again|.*version.*)\)/gi, "").trim();
  const online = await fetch(`/api/lyrics?artist=Radiohead&title=${encodeURIComponent(title)}`);
  return online.ok ? ((await online.json()).lyrics ?? null) : null;
}

/** Lyrics of the current track, from its own data, a local file or the lyrics API. */
export function useLyrics(album: Album | null, track: Track | null) {
  const available = !!album && !!track && hasLyrics(album, track);
  const key = available ? trackKey(album, track) : null;
  const [fetched, setFetched] = useState<{ key: string; text: string | null } | null>(null);

  useEffect(() => {
    if (!key || !album || !track || track.lyrics) return;
    let stale = false;
    const load = async () => {
      if (!cache.has(key)) {
        const text = await fetchLyrics(album, track).catch(() => null);
        cache.set(key, text && text.trim().length > 20 ? text : null);
      }
      if (!stale) setFetched({ key, text: cache.get(key) ?? null });
    };
    load();
    return () => {
      stale = true;
    };
  }, [key, album, track]);

  const own = available ? track.lyrics : undefined;
  const ready = !!own || fetched?.key === key;
  const text = own || (ready ? fetched?.text : null);
  // B-side timings are not reliable enough to follow
  const canSync = album?.id !== "b-sides";
  const lyrics: Lyrics | null = useMemo(
    () => (available ? parseLyrics(text, canSync) : null),
    [available, text, canSync]
  );

  return { available, loading: available && !ready, lyrics };
}
