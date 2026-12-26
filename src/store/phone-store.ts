"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { getAlbumHref, getCoverUrl, getLyricsUrl, getTrackUrl, hasLyrics } from "@/lib/player-media";
import type { Album, Track } from "@/types";

/** The newest Android app. Raise it together with versionCode in android/app/build.gradle. */
export const APP_VERSION = 1;
export const APP_URL = "https://github.com/double-u9/radiohead/releases/latest/download/radiohead.apk";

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
}

export const usePhoneStore = create<PhoneState>(() => ({
  address: null,
  isHere: true,
  isReady: false,
  free: 0,
  songs: {},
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

const POLL_MS = 1000;
let timer: ReturnType<typeof setTimeout> | undefined;

async function read(answer: Promise<Response>) {
  const response = await answer;
  if (!response.ok) throw new Error(`The app answered ${response.status}`);
  const { songs, ...state }: Omit<PhoneState, "songs"> & { songs: SavedSong[] } = await response.json();
  usePhoneStore.setState({ ...state, songs: Object.fromEntries(songs.map((song) => [song.path, song])) });

  // Follow the songs on their way
  clearTimeout(timer);
  if (songs.some((song) => song.state === "waiting")) timer = setTimeout(refreshPhone, POLL_MS);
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

export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  return `${Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1e6))} MB`;
}
