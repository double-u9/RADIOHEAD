"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { albums } from "@/data/albums";
import { B_SIDES, MINI_DISCS } from "@/data/collections";
import { matchSongs, type SongFile } from "@/lib/match-songs";
import { getAlbumHref, getCoverUrl, getLyricsUrl, getTrackUrl, hasLyrics } from "@/lib/player-media";
import type { Album, Track } from "@/types";

/** The newest Android app. Raise it to versionCode in android/app/build.gradle when that app is in public/. */
export const APP_VERSION = 2;
/** The signed app, in public/ */
export const APP_PATH = "/radiohead.apk";

/** What the Android app puts in the page. See android/app/src/main/assets/app.js. */
interface PhoneApp {
  version: number;
  send: (action: string, body: unknown) => Promise<Response>;
}
declare global {
  interface Window {
    RadioheadApp?: PhoneApp;
  }
}

export interface SavedSong {
  path: string;
  title: string;
  album: string;
  href: string;
  state: "waiting" | "saved" | "failed";
  problem?: string;
  size: number;
  have: number;
}

interface PhoneState {
  /** Null until the app has answered */
  address: string | null;
  /** The computer with the songs answers */
  isHere: boolean;
  /** The whole site is on the phone */
  isReady: boolean;
  /** Bytes left on the phone */
  free: number;
  songs: Record<string, SavedSong>;
  /** The app is used without a computer */
  isAlone: boolean;
  /** Song files of the phone itself: how many were chosen, and the songs they turned out to be */
  own: OwnSongs;
  /** The phone is reading chosen files */
  reading: { done: number; of: number } | null;
  /** The song that was asked for and is not here */
  missing: { album: Album; track: Track } | null;
}

interface OwnSongs {
  /** Changes with the files. The songs are right when `matched` is the same. */
  version: number;
  matched: number;
  files: number;
  songs: string[];
}
const NO_FILES: OwnSongs = { version: 0, matched: 0, files: 0, songs: [] };
/** The first app that opens without a computer and plays files of the phone */
export const OWN_FILES_VERSION = 2;

export const usePhoneStore = create<PhoneState>(() => ({
  address: null,
  isHere: true,
  isReady: false,
  free: 0,
  songs: {},
  isAlone: false,
  own: NO_FILES,
  reading: null,
  missing: null,
}));

const never = () => () => {};
/** True inside the Android app. */
export const useInApp = () =>
  useSyncExternalStore(
    never,
    () => !!window.RadioheadApp,
    () => false
  );

/** How the app names a song: its address, readable. */
const pathOf = (album: Album, track: Track) => decodeURIComponent(getTrackUrl(album, track));

export const useSavedSong = (album: Album, track: Track): SavedSong | undefined =>
  usePhoneStore((s) => s.songs[pathOf(album, track)]);

/** Plays without a computer: saved from one, or a file of the phone. */
export const isOnPhone = ({ songs, own }: Pick<PhoneState, "songs" | "own">, album: Album, track: Track) => {
  const path = pathOf(album, track);
  return songs[path]?.state === "saved" || own.songs.includes(path);
};

/** Without a computer, a song that is not on the phone opens a way to hear it elsewhere. False when it can play. */
export function offerElsewhere(album: Album, track: Track): boolean {
  const state = usePhoneStore.getState();
  if (!state.isAlone || isOnPhone(state, album, track)) return false;
  usePhoneStore.setState({ missing: { album, track } });
  return true;
}
/** The songs of an album that can play now. All of them when a computer has them, or when none can. */
export function playable(album: Album): Track[] {
  const state = usePhoneStore.getState();
  const here = state.isAlone ? album.tracks.filter((track) => isOnPhone(state, album, track)) : [];
  return here.length ? here : album.tracks;
}
/** False when there is no computer and no song of this album is on the phone. */
export function canPlay(album: Album): boolean {
  const state = usePhoneStore.getState();
  return !state.isAlone || album.tracks.some((track) => isOnPhone(state, album, track));
}
export const closeMissing = () => usePhoneStore.setState({ missing: null });

const POLL_MS = 1000;
let timer: ReturnType<typeof setTimeout> | undefined;

async function read(answer: Promise<Response>) {
  const response = await answer;
  if (!response.ok) throw new Error(`The app answered ${response.status}`);
  const { songs, ...state }: Omit<PhoneState, "songs" | "missing"> & { songs: SavedSong[] } = await response.json();
  usePhoneStore.setState({ ...state, songs: Object.fromEntries(songs.map((song) => [song.path, song])) });

  // Follow the songs on their way
  clearTimeout(timer);
  if (state.reading || songs.some((song) => song.state === "waiting")) timer = setTimeout(refreshPhone, POLL_MS);
  if (state.own && !state.reading && state.own.version !== state.own.matched) await matchOwn();
}

let isMatching = false;
/** Tells the app which of the chosen files is which song. */
async function matchOwn() {
  if (isMatching) return;
  isMatching = true;
  try {
    const get = async <T>(url: string): Promise<T> => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      return response.json();
    };
    const list = async (url: string) => get<Track[]>(url).catch(() => []);
    const [{ version, files }, bSides, miniDiscs] = await Promise.all([
      get<{ version: number; files: SongFile[] }>("/__app/own"),
      list("/api/bsides"),
      list("/api/minidiscs"),
    ]);
    const all: Album[] = [
      ...albums,
      { ...B_SIDES, tracks: bSides, trackCount: bSides.length },
      { ...MINI_DISCS, tracks: miniDiscs, trackCount: miniDiscs.length },
    ];
    const songs = Object.fromEntries(matchSongs(all, files).map(({ album, track, file }) => [pathOf(album, track), file.id]));
    ask("match", { version, songs });
  } finally {
    isMatching = false;
  }
}

export const refreshPhone = () => read(fetch("/__app/state")).catch(console.error);

const ask = (action: string, body: unknown) => {
  if (window.RadioheadApp) read(window.RadioheadApp.send(action, body)).catch(console.error);
};

/** Save songs on the phone, with what their page needs to open without the computer. */
export function saveSongs(album: Album, tracks: Track[]) {
  const href = getAlbumHref(album);
  ask(
    "save",
    tracks.map((track) => ({
      target: getTrackUrl(album, track),
      title: track.title,
      album: album.title,
      href,
      extras: [getCoverUrl(album, track), hasLyrics(album, track) && !track.lyrics && getLyricsUrl(album, track)].filter(Boolean),
    }))
  );
}
export const removeSongs = (paths: string[]) => ask("remove", paths);
export const retrySongs = () => ask("retry", null);
/** Opens the phone's own window to choose from. */
export const chooseFiles = (folder: boolean) => ask("choose", { folder });
export const forgetFiles = () => ask("forget", null);

export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  return `${Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1e6))} MB`;
}
