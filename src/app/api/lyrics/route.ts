import { NextRequest, NextResponse } from "next/server";

const MAX_PARAM_LENGTH = 200;
const MAX_CACHE_ENTRIES = 500;
const TIMEOUT_MS = 8000;

// In-memory lyrics cache (persists across requests in the same server process)
const lyricsCache = new Map<string, string | null>();

/** Look a song up on LRCLIB, the same source the lyrics scripts use. Null means no lyrics exist. */
async function findLyrics(artist: string, title: string): Promise<string | null> {
  const query = new URLSearchParams({ artist_name: artist, track_name: title });
  const res = await fetch(`https://lrclib.net/api/get?${query}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`LRCLIB returned ${res.status}`);

  const { plainLyrics } = await res.json();
  return typeof plainLyrics === "string" && plainLyrics.trim().length > 20
    ? plainLyrics.trim()
    : null;
}

export async function GET(request: NextRequest) {
  const artist = request.nextUrl.searchParams.get("artist") || "Radiohead";
  const title = request.nextUrl.searchParams.get("title") || "";

  if (!title) {
    return NextResponse.json({ lyrics: null });
  }
  if (title.length > MAX_PARAM_LENGTH || artist.length > MAX_PARAM_LENGTH) {
    return NextResponse.json({ error: "Title or artist is too long" }, { status: 400 });
  }

  const cacheKey = `${artist}:${title}`.toLowerCase();
  const cached = lyricsCache.get(cacheKey);
  if (cached !== undefined) {
    return NextResponse.json({ lyrics: cached });
  }

  try {
    const lyrics = await findLyrics(artist, title);

    // Drop the oldest entry so made-up titles cannot fill the server's memory
    if (lyricsCache.size >= MAX_CACHE_ENTRIES) {
      lyricsCache.delete(lyricsCache.keys().next().value!);
    }
    lyricsCache.set(cacheKey, lyrics);
    return NextResponse.json({ lyrics });
  } catch (error) {
    console.error("Lyrics fetch error:", error);
    return NextResponse.json({ lyrics: null });
  }
}
