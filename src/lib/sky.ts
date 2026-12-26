import type { Album, Track } from "@/types";

export interface Star {
  album: Album;
  track: Track;
  /** Which line of the sky it belongs to */
  row: number;
  /** Place on the sky, 0..1 from the left and from the top */
  x: number;
  y: number;
  /** Its place among all songs by length: 0 for the shortest, 1 for the longest */
  length: number;
}

/** How far a constellation rises and falls, in rows. They reach into each other, or it would be a chart. */
const SWING = 1.7;

/** Every song as a star. An album is one constellation from left to right, and its longer songs stand higher. */
export function skyOf(albums: Album[]): Star[] {
  const lengths = albums.flatMap(({ tracks }) => tracks.map(({ durationSeconds }) => durationSeconds)).sort((a, b) => a - b);
  const rows = albums.length - 1 + SWING;
  return albums.flatMap((album, row) =>
    album.tracks.map((track, i) => {
      const length = lengths.indexOf(track.durationSeconds) / Math.max(1, lengths.length - 1);
      return {
        album,
        track,
        row,
        x: (i + 0.5) / album.tracks.length,
        y: (row + (1 - length) * SWING) / rows,
        length,
      };
    })
  );
}

/** The middle of a constellation, 0..1 from the top */
export const middleOf = (row: number, rows: number) => (row + SWING / 2) / (rows - 1 + SWING);

/** The star closest to a point of a sky that is `width` by `height` pixels. */
export function nearestStar(stars: Star[], x: number, y: number, width: number, height: number): number {
  let [best, distance] = [-1, Infinity];
  stars.forEach((star, i) => {
    const away = (star.x * width - x) ** 2 + (star.y * height - y) ** 2;
    if (away < distance) [best, distance] = [i, away];
  });
  return best;
}
