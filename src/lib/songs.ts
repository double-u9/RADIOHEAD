import { createHash } from "crypto";
import { basename, dirname, join, resolve } from "path";

const PROJECT_SONGS = join(process.cwd(), "songs");

/**
 * A folder inside the music collection. The collection is the project's songs
 * folder unless SONGS_PATH points somewhere else, such as another drive.
 */
export function songsDir(...segments: string[]): string {
  // Resolved so it can be compared with paths from resolveInside, whatever slashes the setting uses
  return resolve(/* turbopackIgnore: true */ process.env.SONGS_PATH || PROJECT_SONGS, ...segments);
}

/** The studio albums may live apart from the rest. */
export const mainAlbumsDir = () => process.env.MUSIC_BASE_PATH || songsDir("MAIN ALBUMS");

/**
 * The site's own lyrics, timed to these recordings. They come with the site and go before a
 * file in the music folder, which may be an older copy on another drive.
 */
export const siteLyricsDir = () => join(process.cwd(), "lyrics");

/**
 * Where to keep a cache file that belongs in a songs folder. A collection set
 * with SONGS_PATH is only ever read, so its caches go in the project's .cache folder.
 */
export function cacheFileFor(filePath: string): string {
  if (!process.env.SONGS_PATH) return filePath;
  const id = createHash("sha256").update(dirname(filePath)).digest("hex").slice(0, 16);
  return join(process.cwd(), ".cache", "songs", `${id}-${basename(filePath)}`);
}
