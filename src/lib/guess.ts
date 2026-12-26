import { albums } from "@/data/albums";
import type { Album, Track } from "@/types";

/**
 * Name the song before the static is gone. The music comes through from the first second, and
 * the world of its album half way, so the picture is a hint that costs points.
 */
export const ROUNDS = 5;
/** Seconds of music until the station is clear */
export const CLEAR_SECONDS = 24;
export const MOST_POINTS = 100;
/** A right answer is worth this much even when nothing is hidden any more */
const LEAST_POINTS = 10;
/** The music is this clear at the start: enough to know there is a song */
const FIRST_SIGNAL = 0.3;
const WORLD_FROM = 0.4;

export interface Song {
  album: Album;
  track: Track;
}

export interface Round extends Song {
  /** Where in the song the radio comes in, in seconds */
  startAt: number;
  choices: Song[];
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** How clear the music is after so many seconds of it, 0..1. */
export const soundAt = (heard: number) => FIRST_SIGNAL + (1 - FIRST_SIGNAL) * clamp(heard / CLEAR_SECONDS);

/** The same for the world behind it, which starts later. */
export const worldAt = (heard: number) => clamp((heard / CLEAR_SECONDS - WORLD_FROM) / (1 - WORLD_FROM));

export const pointsAt = (heard: number) =>
  Math.round(MOST_POINTS - (MOST_POINTS - LEAST_POINTS) * clamp(heard / CLEAR_SECONDS));

function pick<T>(items: T[], count: number, random: () => number): T[] {
  const left = [...items];
  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
}

/** One song and three others. Two share its album, so its world does not give the answer away. */
export function makeRound(album: Album, random = Math.random): Round {
  const [track, ...near] = pick(album.tracks, 3, random);
  const [far] = pick(albums.filter((other) => other.id !== album.id), 1, random);
  const answer = { album, track };
  const choices = [
    answer,
    ...near.map((other) => ({ album, track: other })),
    { album: far, track: pick(far.tracks, 1, random)[0] },
  ];
  return {
    ...answer,
    startAt: track.durationSeconds * (0.15 + random() * 0.4),
    choices: pick(choices, choices.length, random),
  };
}

/** Every round is on another album. */
export const makeGame = (random = Math.random) => pick(albums, ROUNDS, random).map((album) => makeRound(album, random));
