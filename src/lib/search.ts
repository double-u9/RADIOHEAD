import type { Album, Track } from "@/types";

/** One song of the collection, prepared for searching. */
export interface Song {
  album: Album;
  track: Track;
  title: string;
  /** Words of the title and the album */
  words: string[];
  lines: SongLine[];
}

export interface SongLine {
  /** Seconds into the song, or null when the lyrics are not timed */
  time: number | null;
  text: string;
  plain: string;
}

export interface Match {
  song: Song;
  /** The lyric that was found, when it was not the title */
  line?: SongLine;
}

const MAX_RESULTS = 30;
/** Shorter than this, almost every song has the words somewhere */
const LYRIC_FROM = 6;

/** Lower case, without accents and punctuation: "Don't" and "dont" are the same word. */
export function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function makeSong(album: Album, track: Track, lines: { time: number | null; text: string }[] = []): Song {
  const title = simplify(track.title);
  return {
    album,
    track,
    title,
    words: `${title} ${simplify(album.title)}`.split(" "),
    lines: lines.filter((l) => l.text).map((l) => ({ ...l, plain: simplify(l.text) })),
  };
}

/** One letter wrong, missing, extra, or swapped with the next one. */
export function isTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) {
    const [short, long] = a.length < b.length ? [a, b] : [b, a];
    return short.slice(i) === long.slice(i + 1);
  }
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}

/** Lower is better. Null when the title and album do not match at all. */
function rank({ title, words }: Song, query: string, asked: string[]): number | null {
  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (` ${title}`.includes(` ${query}`)) return 2;
  if (title.includes(query)) return 3;
  if (asked.every((word) => words.some((w) => w.startsWith(word)))) return 4;
  return null;
}

/** Songs by title, then by album, then by a line of their lyrics. Forgives a typo when nothing else fits. */
export function searchSongs(songs: Song[], input: string): Match[] {
  const query = simplify(input);
  if (!query) return [];
  const asked = query.split(" ");

  const found: { match: Match; score: number }[] = [];
  for (const song of songs) {
    const score = rank(song, query, asked);
    if (score !== null) {
      found.push({ match: { song }, score });
      continue;
    }
    const line = query.length >= LYRIC_FROM ? song.lines.find((l) => ` ${l.plain}`.includes(` ${query}`)) : undefined;
    if (line) found.push({ match: { song, line }, score: 5 });
  }
  if (!found.length) {
    for (const song of songs) {
      const close = asked.every((word) =>
        song.words.some((w) => w.startsWith(word) || (word.length > 3 && isTypo(word, w)))
      );
      if (close) found.push({ match: { song }, score: 6 });
    }
  }
  // Sorting keeps songs with the same score in the order of the albums
  return found
    .sort((a, b) => a.score - b.score)
    .slice(0, MAX_RESULTS)
    .map(({ match }) => match);
}
