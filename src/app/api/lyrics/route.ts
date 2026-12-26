import { NextRequest, NextResponse } from "next/server";

const MAX_PARAM_LENGTH = 200;
const MAX_CACHE_ENTRIES = 500;
const TIMEOUT_MS = 8000;

// In-memory lyrics cache (persists across requests in the same server process)
const lyricsCache = new Map<string, string | null>();

const text = (value: unknown) => (typeof value === "string" && value.trim().length > 20 ? value.trim() : null);

async function ask(params: Record<string, string>): Promise<{ syncedLyrics?: unknown; plainLyrics?: unknown } | null> {
  const res = await fetch(`https://lrclib.net/api/get?${new URLSearchParams(params)}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`LRCLIB returned ${res.status}`);
  return res.json();
}

/**
 * Look a song up on LRCLIB, the same source the lyrics scripts use. Null means no lyrics exist.
 * Timed lyrics only fit a recording of the same length, so without a duration they are plain.
 */
async function findLyrics(artist: string, title: string, duration: number): Promise<string | null> {
  const song = { artist_name: artist, track_name: title };
  if (duration > 0) {
    const same = await ask({ ...song, duration: String(duration) });
    const found = text(same?.syncedLyrics) ?? text(same?.plainLyrics);
    if (found) return found;
  }
  return text((await ask(song))?.plainLyrics);
}

export async function GET(request: NextRequest) {
  const artist = request.nextUrl.searchParams.get("artist") || "Radiohead";
  const title = request.nextUrl.searchParams.get("title") || "";

  const duration = Math.round(Number(request.nextUrl.searchParams.get("duration"))) || 0;

  if (!title) {
    return NextResponse.json({ lyrics: null });
  }
  if (title.length > MAX_PARAM_LENGTH || artist.length > MAX_PARAM_LENGTH) {
    return NextResponse.json({ error: "Title or artist is too long" }, { status: 400 });
  }

  const cacheKey = `${artist}:${title}:${duration}`.toLowerCase();
  const cached = lyricsCache.get(cacheKey);
  if (cached !== undefined) {
    return NextResponse.json({ lyrics: cached });
  }

  try {
    const lyrics = await findLyrics(artist, title, duration);

    // Drop the oldest entry so made-up titles cannot fill the server's memory
    if (lyricsCache.size >= MAX_CACHE_ENTRIES) {
      lyricsCache.delete(lyricsCache.keys().next().value!);
    }
    lyricsCache.set(cacheKey, lyrics);
    return NextResponse.json({ lyrics });
  } catch (error) {
    console.error("Lyrics fetch error:", error);
    return NextResponse.json({ error: "The lyrics search is not available" }, { status: 502 });
  }
}
