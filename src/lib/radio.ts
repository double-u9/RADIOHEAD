import { albums } from "@/data/albums";
import type { Album } from "@/types";

/**
 * Every album broadcasts on its year: 1997 is 97.0 MHz, 2007 is 107.0.
 * Real FM ends at 108, so the last two albums are past the end of the band.
 */
export const MIN_MHZ = 92;
export const MAX_MHZ = 117;
export const FM_END_MHZ = 108;

/** How far from a station it can still be heard */
const REACH_MHZ = 0.48;
/** How far off the needle can be with a perfect picture */
const CLEAR_MHZ = 0.08;

export const frequencyOf = (album: Album) => album.year - 1900;

export const STATIONS = albums.map((album) => ({ album, mhz: frequencyOf(album) }));

/** The closest station, and how well it is received from 0 to 1. */
export function receive(mhz: number): { index: number; signal: number } {
  let index = 0;
  STATIONS.forEach((station, i) => {
    if (Math.abs(station.mhz - mhz) < Math.abs(STATIONS[index].mhz - mhz)) index = i;
  });
  const off = Math.abs(STATIONS[index].mhz - mhz);
  const lost = Math.min(1, Math.max(0, (off - CLEAR_MHZ) / (REACH_MHZ - CLEAR_MHZ)));
  return { index, signal: 1 - lost * lost * (3 - 2 * lost) };
}

/**
 * The whole band under one sweep of a thumb. The albums stand at equal distances here, since
 * real ones leave a few pixels between 2000 and 2001. Takes and gives the place as 0..1.
 */
export function sweep(place: number) {
  const at = Math.min(1, Math.max(0, place));
  const slot = Math.min(STATIONS.length - 1, Math.max(0, at * STATIONS.length - 0.5));
  const index = Math.round(slot);
  const low = Math.floor(slot);
  const from = STATIONS[low].mhz;
  const to = STATIONS[Math.min(low + 1, STATIONS.length - 1)].mhz;
  const signal = Math.min(1, Math.max(0, 1.5 - Math.abs(slot - index) * 3));
  return { at, index, mhz: from + (to - from) * (slot - low), signal };
}
