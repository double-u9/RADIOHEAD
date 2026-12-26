import type { Album, Track } from "@/types";

/** A song file somebody chose on their phone, as its tags and its folder describe it. */
export interface SongFile {
  id: string;
  /** The file's name */
  name: string;
  folder?: string;
  title?: string;
  album?: string;
  artist?: string;
  /** Seconds, 0 when unknown */
  duration?: number;
}

/** Words that make another recording of the same song */
const VERSIONS =
  /\b(live|remix|rmx|mix|acoustic|demo|extended|instrumental|rehearsal|session|sessions|cover|karaoke|tribute|again|drill|edit|orchestral|full length|los angeles|basement|bbc|soundcheck|version)\b/g;
/** What stores and rippers add, which is still the same recording */
const NOISE =
  /\b(\d{4} )?(digital )?remaster(ed)?( \d{4})?\b|\bofficial( music)? (video|audio)\b|\b(lyrics?|flac|mp3|\d+ ?kbps|\d+ ?bit|explicit|album version|studio version|original version|\d{4} version)\b/g;

const plain = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}|['’‘`´]/gu, "")
    .replace(/[^\p{L}\p{N}()]+/gu, " ")
    .replace(/\band\b/g, " "); // files write "Weird Fishes+Arpeggi" and "Dollars & Cents"

const letters = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, "");

interface Name {
  /** Every letter of the title, without noise and version words */
  full: string;
  /** The same without what stands in brackets: "2 + 2 = 5 (The Lukewarm.)" */
  short: string;
  versions: string;
}

export function readTitle(text: string, isLive = false): Name {
  // "[FLAC][862 kbps]" says nothing, unless it is all there is: "[Nice Dream]"
  const clean = plain(text.replace(/\[[^\]]*\]/g, " ").trim() || text).replace(NOISE, " ");
  // "(Los Angeles Version)" is named by its place, "('Why Us?' Version)" only by being another version
  const found = clean.match(VERSIONS) ?? [];
  const versions = found.length > 1 ? found.filter((word) => word !== "version") : [...found];
  if (isLive && !versions.includes("live")) versions.push("live");
  const bare = clean.replace(/^\s*radiohead (?=.*\S)|(?<=\S.*) radiohead\s*$/g, " ");
  const strip = (part: string) => letters(part.replace(VERSIONS, " ")) || letters(part);
  // A title may be all in brackets, or start with them: "(Nice Dream)"
  return {
    full: strip(bare),
    short: strip(bare.replace(/(?<=[^\s(].*)\([^)]*\)?/g, " ")),
    versions: versions.sort().join(),
  };
}

/**
 * What a file name may be saying, from the whole of it to only its end: "03 - 15 Step.mp3" and
 * "Radiohead - Kid A - 08 Idioteque.mp3". Some titles start with a number, so each reading stays.
 */
function titlesIn(name: string): string[] {
  const whole = name.replace(/\.[a-z][a-z0-9]{1,4}$/i, "").replace(/_/g, " ");
  const titles: string[] = [];
  for (const part of [whole, whole.split(" - ").at(-1)!]) {
    let rest = part;
    for (let i = 0; i < 3; i++) {
      titles.push(rest);
      rest = rest.replace(/^\s*(radiohead\s*-|\d{1,4}\s*[-.)]?)\s*(?=\S)/i, "");
    }
  }
  return [...new Set(titles)];
}

/** Letters that were typed, left out or changed. Stops counting above the limit. */
function differs(a: string, b: string, limit: number): boolean {
  if (Math.abs(a.length - b.length) > limit) return true;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length] > limit;
}

/** 3 for the same title, 2 without its brackets, 1 with a typing mistake, 0 for another song. */
function sameTitle(a: Name, b: Name): number {
  if (a.versions !== b.versions || !a.full || !b.full) return 0;
  if (a.full === b.full) return 3;
  if (a.short === b.short || a.short === b.full || a.full === b.short) return 2;
  const length = Math.min(a.full.length, b.full.length);
  // The numbers in "MK 1" and "MK 2" are the whole difference
  if (length < 8 || a.full.replace(/\D/g, "") !== b.full.replace(/\D/g, "")) return 0;
  return differs(a.full, b.full, length < 16 ? 1 : 2) ? 0 : 1;
}

const NEAR_SECONDS = 4;
const FAR_SECONDS = 25;

interface Read {
  file: SongFile;
  names: Name[];
  /** Where the file says it belongs: its album tag, its folder */
  places: string[];
}

function read(file: SongFile): Read {
  const places = [file.album, file.folder].filter((place): place is string => !!place);
  const isLive = [...places, file.name].some((place) => /\blive\b/i.test(place));
  const names = [file.title ?? "", ...titlesIn(file.name)]
    .filter((title) => title.trim())
    .map((title) => readTitle(title, isLive));
  return { file, names, places: places.map((place) => letters(plain(place))) };
}

function score({ file, names, places }: Read, album: Album, track: Track, title: Name): number {
  const disc = track.title.match(/^MD\d{3}$/)?.[0];
  if (disc) return `${file.name} ${file.title ?? ""}`.toUpperCase().includes(disc) ? 10 : 0;

  if (file.artist && !/radiohead|unknown|various/i.test(file.artist)) return 0;
  const same = Math.max(0, ...names.map((name) => sameTitle(name, title)));
  if (!same) return 0;

  let points = same * 2;
  if (file.duration && track.durationSeconds) {
    const apart = Math.abs(file.duration - track.durationSeconds);
    if (apart > FAR_SECONDS) return 0;
    if (apart <= NEAR_SECONDS) points += 3;
    else if (same === 1) return 0;
  } else if (same === 1) return 0;
  const home = letters(plain(album.title));
  if (places.includes(home)) points += 3;
  else if (places.some((place) => place.includes(home))) points += 2;
  return points;
}

/** The best file for every song of these albums. One file may be right for a song that is on two of them. */
export function matchSongs(albums: Album[], files: SongFile[]): { album: Album; track: Track; file: SongFile }[] {
  const readFiles = files.map(read);
  return albums.flatMap((album) =>
    album.tracks.flatMap((track) => {
      const title = readTitle(track.title);
      let best: SongFile | null = null;
      let most = 0;
      for (const candidate of readFiles) {
        const points = score(candidate, album, track, title);
        if (points > most) [best, most] = [candidate.file, points];
      }
      return best ? [{ album, track, file: best }] : [];
    })
  );
}
