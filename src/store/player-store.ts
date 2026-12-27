"use client";

import { create } from "zustand";
import { offerElsewhere, playable } from "@/store/phone-store";
import type { Album, QueueItem, Track } from "@/types";
import { audioEngine } from "@/lib/audio-engine";
import { getTrackUrl, trackKey } from "@/lib/player-media";
import { loadPlayer, savePlayer } from "@/lib/player-storage";

export type RepeatMode = "off" | "all" | "one";
export type PlayerPanel = "lyrics" | "queue" | "sound";
/** Minutes, or the end of the current track. */
export type SleepOption = number | "track" | null;

type Favourite = { album: Album; track: Track };

interface PlayerState {
  // Current playback
  currentAlbum: Album | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  progress: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  hasError: boolean;
  /** 1 when the last change went forwards, -1 backwards. Drives the cover transition. */
  direction: 1 | -1;

  // Queue
  queue: QueueItem[];
  queueIndex: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  favourites: Favourite[];

  // Sound
  /** 10 bands, -12 to +12 dB */
  eqBands: number[];
  /** Seconds two tracks overlap. 0 is gapless. */
  crossfade: number;
  sleep: SleepOption;
  /** Timestamp when the sleep timer ends */
  sleepAt: number | null;

  // UI
  isExpanded: boolean;
  isQueueOpen: boolean;
  isHelpOpen: boolean;
  panel: PlayerPanel | null;

  // Actions
  init: () => void;
  playTrack: (album: Album, track: Track) => void;
  playAlbum: (album: Album, startIndex?: number) => void;
  playQueueIndex: (index: number) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleExpanded: () => void;
  toggleQueue: () => void;
  toggleHelp: () => void;
  togglePanel: (panel: PlayerPanel) => void;
  openPanel: (panel: PlayerPanel) => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  addToQueue: (album: Album, track: Track) => void;
  removeFromQueue: (uid: number) => void;
  reorderQueue: (queue: QueueItem[]) => void;
  toggleFavourite: (album: Album, track: Track) => void;
  /** Play all favourites, starting from this one. */
  playFavourite: (index: number) => void;
  /** Play songs of any albums in exactly this order. */
  playInOrder: (songs: Favourite[], index: number, startAt?: number) => void;
  /** Change what is lined up around the song that plays. */
  lineUp: (songs: Favourite[]) => void;
  setEqBand: (index: number, gain: number) => void;
  setEqPreset: (bands: number[]) => void;
  setCrossfade: (seconds: number) => void;
  setSleep: (sleep: SleepOption) => void;
}

const REPEAT_CYCLE: Record<RepeatMode, RepeatMode> = { off: "all", all: "one", one: "off" };
const SAVE_EVERY_MS = 5000;

let nextUid = 1;
let initialised = false;

const makeItem = (album: Album, track: Track, order: number): QueueItem => ({
  uid: nextUid++,
  order,
  album,
  track,
});

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Keeps the playing track first and shuffles everything else. */
function shuffleAround(queue: QueueItem[], index: number): QueueItem[] {
  return [queue[index], ...shuffled(queue.filter((_, i) => i !== index))];
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  /** Index that follows the current track by itself, or null to stop. */
  const upcomingIndex = (): number | null => {
    const { queue, queueIndex, repeatMode, sleep } = get();
    if (!queue.length || sleep === "track") return null;
    if (repeatMode === "one") return queueIndex;
    if (queueIndex < queue.length - 1) return queueIndex + 1;
    return repeatMode === "all" ? 0 : null;
  };

  /** Point the state at a queue item without touching the audio. */
  const select = (index: number, direction: 1 | -1 = 1) => {
    const item = get().queue[index];
    set({
      currentAlbum: item.album,
      currentTrack: item.track,
      queueIndex: index,
      progress: 0,
      duration: item.track.durationSeconds || 0,
      isPlaying: true,
      hasError: false,
      direction,
    });
    return item;
  };

  const start = (index: number, direction: 1 | -1 = 1) => {
    const item = select(index, direction);
    audioEngine.load(getTrackUrl(item.album, item.track));
  };

  const stop = () => {
    audioEngine.pause();
    audioEngine.seek(0);
    set({ isPlaying: false, progress: 0 });
  };

  const save = () => {
    const s = get();
    savePlayer({
      volume: s.volume,
      isMuted: s.isMuted,
      repeatMode: s.repeatMode,
      shuffle: s.shuffle,
      eqBands: s.eqBands,
      crossfade: s.crossfade,
      queue: s.queue,
      queueIndex: s.queueIndex,
      progress: s.progress,
      favourites: s.favourites,
    });
  };

  return {
    currentAlbum: null,
    currentTrack: null,
    isPlaying: false,
    progress: 0,
    duration: 0,
    volume: 0.8,
    isMuted: false,
    hasError: false,
    direction: 1,
    queue: [],
    queueIndex: -1,
    repeatMode: "all",
    shuffle: false,
    favourites: [],
    eqBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    crossfade: 0,
    sleep: null,
    sleepAt: null,
    isExpanded: false,
    isQueueOpen: false,
    isHelpOpen: false,
    panel: null,

    init: () => {
      if (initialised) return;
      initialised = true;

      audioEngine.init({
        onTime: (progress) => set({ progress }),
        onDuration: (duration) => set({ duration }),
        onPlayingChange: (isPlaying) => set({ isPlaying }),
        getNextUrl: () => {
          const index = upcomingIndex();
          if (index === null) return null;
          const { album, track } = get().queue[index];
          return getTrackUrl(album, track);
        },
        onAdvance: () => {
          const index = upcomingIndex();
          if (index !== null) select(index);
        },
        onFinished: () => {
          stop();
          set({ sleep: null });
        },
        onError: () => set({ isPlaying: false, hasError: true }),
      });

      const saved = loadPlayer();
      if (saved) {
        const { queue, queueIndex, progress, ...settings } = saved;
        nextUid = queue.length + 1;
        set(settings);
        const item = queue[queueIndex];
        if (item) {
          set({
            queue,
            queueIndex,
            progress,
            currentAlbum: item.album,
            currentTrack: item.track,
            duration: item.track.durationSeconds || 0,
          });
          audioEngine.load(getTrackUrl(item.album, item.track), {
            autoplay: false,
            startAt: progress,
          });
        }
      }
      const { volume, isMuted, eqBands, crossfade } = get();
      audioEngine.setVolume(isMuted ? 0 : volume);
      audioEngine.setEq(eqBands);
      audioEngine.setCrossfade(crossfade);

      // Remember settings right away, and the position every few seconds
      let lastSave = 0;
      usePlayerStore.subscribe((state, previous) => {
        const onlyTimeMoved =
          state.queue === previous.queue &&
          state.queueIndex === previous.queueIndex &&
          state.favourites === previous.favourites &&
          state.isPlaying === previous.isPlaying &&
          state.repeatMode === previous.repeatMode;
        if (onlyTimeMoved && Date.now() - lastSave < SAVE_EVERY_MS) return;
        lastSave = Date.now();
        save();
      });
      window.addEventListener("pagehide", save);
    },

    playTrack: (album, track) => {
      const index = album.tracks.findIndex((t) => t.fileName === track.fileName);
      const queue = album.tracks.map((t, i) => makeItem(album, t, i));
      if (index < 0 || offerElsewhere(album, track)) return;
      if (get().shuffle) {
        set({ queue: shuffleAround(queue, index) });
        start(0);
      } else {
        set({ queue });
        start(index);
      }
    },

    playAlbum: (album, startIndex = 0) => {
      const asked = album.tracks[startIndex];
      const track = playable(album).includes(asked) ? asked : playable(album)[0];
      if (track) get().playTrack(album, track);
    },

    playQueueIndex: (index) => {
      const { queue, queueIndex, togglePlay } = get();
      if (index === queueIndex) togglePlay();
      else if (queue[index]) start(index, index > queueIndex ? 1 : -1);
    },

    togglePlay: () => (get().isPlaying ? get().pause() : get().resume()),

    pause: () => {
      audioEngine.pause();
      set({ isPlaying: false });
    },

    resume: () => {
      const { currentTrack, hasError, queueIndex } = get();
      if (!currentTrack) return;
      if (hasError) return start(queueIndex);
      set({ isPlaying: true });
      audioEngine.play();
    },

    next: () => {
      const { queue, queueIndex, repeatMode } = get();
      if (!queue.length) return;
      if (queueIndex < queue.length - 1) start(queueIndex + 1);
      else if (repeatMode !== "off") start(0);
      else stop();
    },

    previous: () => {
      const { queueIndex, progress, seek } = get();
      // More than 3 seconds in, or nothing before it: restart the current track
      if (progress > 3 || queueIndex <= 0) seek(0);
      else start(queueIndex - 1, -1);
    },

    seek: (time) => {
      if (!get().currentTrack) return;
      audioEngine.seek(time);
      set({ progress: time });
    },

    setVolume: (volume) => {
      audioEngine.setVolume(volume);
      set({ volume, isMuted: false });
    },

    toggleMute: () => {
      const { isMuted, volume } = get();
      audioEngine.setVolume(isMuted ? volume : 0);
      set({ isMuted: !isMuted });
    },

    toggleExpanded: () => set((s) => ({ isExpanded: !s.isExpanded, isQueueOpen: false })),
    toggleQueue: () => set((s) => ({ isQueueOpen: !s.isQueueOpen })),
    toggleHelp: () => set((s) => ({ isHelpOpen: !s.isHelpOpen })),
    togglePanel: (panel) => set((s) => ({ panel: s.panel === panel ? null : panel })),
    openPanel: (panel) => set({ panel, isExpanded: true, isQueueOpen: false }),

    toggleRepeat: () => set((s) => ({ repeatMode: REPEAT_CYCLE[s.repeatMode] })),

    toggleShuffle: () =>
      set(({ shuffle, queue, queueIndex }) => {
        if (!queue.length) return { shuffle: !shuffle };
        if (!shuffle) {
          // Remember the order as it is now, including anything moved by hand
          const numbered = queue.map((item, order) => ({ ...item, order }));
          return { shuffle: true, queue: shuffleAround(numbered, queueIndex), queueIndex: 0 };
        }
        const ordered = [...queue].sort((a, b) => a.order - b.order);
        return { shuffle: false, queue: ordered, queueIndex: ordered.indexOf(queue[queueIndex]) };
      }),

    addToQueue: (album, track) =>
      set(({ queue }) => {
        const order = Math.max(-1, ...queue.map((item) => item.order)) + 1;
        return { queue: [...queue, makeItem(album, track, order)] };
      }),

    removeFromQueue: (uid) =>
      set(({ queue, queueIndex }) => {
        const index = queue.findIndex((item) => item.uid === uid);
        if (index < 0 || index === queueIndex) return {};
        return {
          queue: queue.filter((item) => item.uid !== uid),
          queueIndex: index < queueIndex ? queueIndex - 1 : queueIndex,
        };
      }),

    reorderQueue: (reordered) =>
      set(({ queue, queueIndex }) => ({
        queue: reordered,
        queueIndex: reordered.indexOf(queue[queueIndex]),
      })),

    toggleFavourite: (album, track) =>
      set(({ favourites }) => {
        const key = trackKey(album, track);
        const kept = favourites.filter((f) => trackKey(f.album, f.track) !== key);
        return {
          favourites: kept.length < favourites.length ? kept : [{ album, track }, ...favourites],
        };
      }),

    playFavourite: (index) => {
      const queue = get().favourites.map((f, i) => makeItem(f.album, f.track, i));
      if (!queue[index]) return;
      const { shuffle } = get();
      set({ queue: shuffle ? shuffleAround(queue, index) : queue });
      start(shuffle ? 0 : index);
    },

    playInOrder: (songs, index, startAt = 0) => {
      const song = songs[index];
      if (!song || offerElsewhere(song.album, song.track)) return;
      set({ queue: songs.map(({ album, track }, i) => makeItem(album, track, i)), shuffle: false });
      start(index);
      if (startAt > 0) get().seek(startAt);
    },

    lineUp: (songs) => {
      const { currentAlbum, currentTrack } = get();
      if (!currentAlbum || !currentTrack) return;
      const key = trackKey(currentAlbum, currentTrack);
      const queueIndex = songs.findIndex(({ album, track }) => trackKey(album, track) === key);
      if (queueIndex < 0) return;
      set({ queue: songs.map(({ album, track }, i) => makeItem(album, track, i)), queueIndex });
    },

    setEqBand: (index, gain) => get().setEqPreset(get().eqBands.map((b, i) => (i === index ? gain : b))),

    setEqPreset: (eqBands) => {
      audioEngine.setEq(eqBands);
      set({ eqBands });
    },

    setCrossfade: (crossfade) => {
      audioEngine.setCrossfade(crossfade);
      set({ crossfade });
    },

    setSleep: (sleep) =>
      set({ sleep, sleepAt: typeof sleep === "number" ? Date.now() + sleep * 60_000 : null }),
  };
});
