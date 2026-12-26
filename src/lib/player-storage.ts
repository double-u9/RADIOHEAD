import type { Album, QueueItem } from "@/types";

const KEY = "radiohead-player";
const VERSION = 1;

export interface SavedPlayer {
  volume: number;
  isMuted: boolean;
  repeatMode: "off" | "all" | "one";
  shuffle: boolean;
  eqBands: number[];
  crossfade: number;
  queue: QueueItem[];
  queueIndex: number;
  progress: number;
  favourites: Omit<QueueItem, "uid" | "order">[];
}

/** A track as [album id, index in that album, queue order]. */
type Ref = [string, number, number];

/**
 * Every queue item points at its whole album, so albums are stored once and
 * tracks refer to them. Otherwise a 60-track queue would save 60 copies.
 */
export function savePlayer(state: SavedPlayer) {
  const albums: Record<string, Album> = {};
  const toRef = ({ album, track }: { album: Album; track: QueueItem["track"] }, order = 0): Ref => {
    albums[album.id] = album;
    return [album.id, album.tracks.findIndex((t) => t.fileName === track.fileName), order];
  };
  const queue = state.queue.map((item) => toRef(item, item.order));
  const favourites = state.favourites.map((item) => toRef(item));
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...state, version: VERSION, queue, favourites, albums })
    );
  } catch {
    // Private mode or a full disk: the player works, it just will not remember
  }
}

export function loadPlayer(): SavedPlayer | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.version !== VERSION) return null;
    const fromRef = ([albumId, index, order]: Ref, uid: number): QueueItem => {
      const album: Album = saved.albums[albumId];
      const track = album.tracks[index];
      if (!track) throw new Error("Saved track is missing");
      return { album, track, order, uid };
    };
    return {
      ...saved,
      queue: saved.queue.map(fromRef),
      favourites: saved.favourites.map(fromRef),
    };
  } catch {
    return null;
  }
}
