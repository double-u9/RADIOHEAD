import { albums } from "@/data/albums";
import type { Album, Track } from "@/types";

/** A C60: half an hour on each side, and a song that does not fit does not go on. */
export const SIDE_SECONDS = 30 * 60;
export const NAME_LENGTH = 28;

export interface Song {
  album: Album;
  track: Track;
}

export interface Tape {
  name: string;
  sides: [Song[], Song[]];
}

export type Side = 0 | 1;
export const SIDE_NAMES = ["A", "B"] as const;

export const emptyTape = (): Tape => ({ name: "", sides: [[], []] });
export const isEmpty = ({ sides }: Tape) => !sides[0].length && !sides[1].length;
export const songsOf = ({ sides }: Tape) => [...sides[0], ...sides[1]];
export const isSame = (a: Song, b: Song) => a.album.id === b.album.id && a.track.fileName === b.track.fileName;
export const lengthOf = (songs: Song[]) => songs.reduce((sum, { track }) => sum + track.durationSeconds, 0);
export const roomOn = (songs: Song[]) => SIDE_SECONDS - lengthOf(songs);

/** The song at a place on a side, and how far into it that is. The end belongs to the last one. */
export function songAt(songs: Song[], seconds: number): { index: number; into: number } {
  let into = Math.max(0, seconds);
  for (let index = 0; index < songs.length - 1; index++) {
    const { durationSeconds } = songs[index].track;
    if (into < durationSeconds) return { index, into };
    into -= durationSeconds;
  }
  const last = songs.at(-1);
  return { index: songs.length - 1, into: last ? Math.min(into, last.track.durationSeconds - 1) : 0 };
}

// ─── The tape as a link ──────────────────────────────────────

/** Two characters for a song: the album, and its place in it. */
const codeOf = ({ album, track }: Song) =>
  albums.findIndex(({ id }) => id === album.id).toString(36) +
  album.tracks.findIndex(({ fileName }) => fileName === track.fileName).toString(36);

function readSide(code: string): Song[] {
  const songs: Song[] = [];
  for (const [album, track] of code.match(/../g) ?? []) {
    const found = albums[parseInt(album, 36)];
    const song = found?.tracks[parseInt(track, 36)];
    if (!song) continue;
    const next = { album: found, track: song };
    // A link is only text, and anybody can write one
    if (!songs.some((other) => isSame(other, next)) && song.durationSeconds <= roomOn(songs)) songs.push(next);
  }
  return songs;
}

/** Everything that is on the tape, as text: name/side A/side B. */
export const writeTape = ({ name, sides }: Tape) =>
  [encodeURIComponent(name), ...sides.map((songs) => songs.map(codeOf).join(""))].join("/");

/** The tape in a text, or null when there is none. */
export function readTape(text: string): Tape | null {
  const parts = text.replace(/^#/, "").split("/");
  if (parts.length !== 3) return null;
  let name = "";
  try {
    name = decodeURIComponent(parts[0]).slice(0, NAME_LENGTH);
  } catch {
    // Half a letter at the end of a cut link: the songs may still be there
  }
  const first = readSide(parts[1]);
  const second = readSide(parts[2]).filter((song) => !first.some((other) => isSame(other, song)));
  const tape: Tape = { name, sides: [first, second] };
  return isEmpty(tape) ? null : tape;
}
