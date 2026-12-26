"use client";

import { create } from "zustand";
import { emptyTape, isSame, readTape, roomOn, songsOf, writeTape, type Side, type Song, type Tape } from "@/lib/tape";
import { usePlayerStore } from "@/store/player-store";

const KEY = "radiohead-tape";

interface TapeState {
  /** The visitor's own tape */
  mine: Tape;
  /** One that came with a link */
  guest: Tape | null;
  /** The side that is up */
  side: Side;
  /** Where each side was wound to, in seconds, for the next time it plays */
  cue: [number, number];
  load: () => void;
  open: (hash: string) => void;
  rename: (name: string) => void;
  /** Put a song on the side that is up, or take it off the tape. False when there is no room. */
  toggle: (song: Song) => boolean;
  /** The same from anywhere on the site: the first side with room takes it. Null when it went on neither. */
  record: (song: Song) => Side | null;
  reorder: (songs: Song[]) => void;
  turnOver: (side?: Side) => void;
  wind: (seconds: number) => void;
  /** The guest's tape takes the place of the visitor's own */
  keepGuest: () => void;
  leaveGuest: () => void;
}

function save(tape: Tape) {
  try {
    localStorage.setItem(KEY, writeTape(tape));
  } catch {
    // Private mode: the tape is there until the page closes
  }
}

function read(): Tape {
  try {
    const text = localStorage.getItem(KEY) ?? "";
    // A name on an empty tape is kept as well
    return readTape(text) ?? { ...emptyTape(), name: decodeURIComponent(text.split("/")[0]) };
  } catch {
    return emptyTape();
  }
}

/** The player plays this tape: everything that is lined up is on it. */
export function isOnDeck(tape: Tape, { queue, currentTrack }: Pick<ReturnType<typeof usePlayerStore.getState>, "queue" | "currentTrack">) {
  const songs = songsOf(tape);
  return !!currentTrack && queue.length > 0 && queue.every((item) => songs.some((song) => isSame(song, item)));
}

export const useTapeStore = create<TapeState>((set, get) => {
  const change = (sides: Tape["sides"]) => {
    const { mine } = get();
    const next = { ...mine, sides };
    const wasOnDeck = isOnDeck(mine, usePlayerStore.getState());
    set({ mine: next, cue: [0, 0] });
    save(next);
    if (wasOnDeck) usePlayerStore.getState().lineUp(songsOf(next));
  };
  const withSide = (side: Side, songs: Song[]) =>
    get().mine.sides.map((old, i) => (i === side ? songs : old)) as Tape["sides"];

  return {
    mine: emptyTape(),
    guest: null,
    side: 0,
    cue: [0, 0],

    load: () => set({ mine: read() }),
    open: (hash) => {
      const mine = read();
      const guest = readTape(hash);
      set({ mine, guest: guest && writeTape(guest) !== writeTape(mine) ? guest : null, cue: [0, 0] });
    },
    rename: (name) => {
      const mine = { ...get().mine, name };
      set({ mine });
      save(mine);
    },
    toggle: (song) => {
      const { mine, side } = get();
      if (songsOf(mine).some((other) => isSame(other, song))) {
        change(mine.sides.map((songs) => songs.filter((other) => !isSame(other, song))) as Tape["sides"]);
        return true;
      }
      if (song.track.durationSeconds > roomOn(mine.sides[side])) return false;
      change(withSide(side, [...mine.sides[side], song]));
      return true;
    },
    record: (song) => {
      const { mine, side } = get();
      if (songsOf(mine).some((other) => isSame(other, song))) {
        get().toggle(song);
        return null;
      }
      const free = ([0, 1] as const).find((i) => song.track.durationSeconds <= roomOn(mine.sides[i]));
      if (free === undefined) return null;
      set({ side: free });
      get().toggle(song);
      set({ side });
      return free;
    },
    reorder: (songs) => change(withSide(get().side, songs)),
    turnOver: (side) => set({ side: side ?? (get().side === 0 ? 1 : 0) }),
    wind: (seconds) => {
      const cue: [number, number] = [...get().cue];
      cue[get().side] = seconds;
      set({ cue });
    },
    keepGuest: () => {
      const { guest } = get();
      if (!guest) return;
      set({ mine: guest, guest: null });
      save(guest);
    },
    leaveGuest: () => set({ guest: null, side: 0, cue: [0, 0] }),
  };
});
