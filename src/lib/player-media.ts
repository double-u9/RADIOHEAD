import { isWorldId, type WorldId } from "@/lib/world/formations";
import type { Album, Track } from "@/types";

const INSTRUMENTALS = ["Treefingers", "Hunting Bears", "Feral"];

const isTowering = (album: Album) => album.id.startsWith("towering-");

export function getTrackUrl(album: Album, track: Track): string {
  const folder = album.folderName.split("/").map(encodeURIComponent).join("/");
  return `/api/music/${folder}/${encodeURIComponent(track.fileName)}`;
}

/** The file with a track's lyrics. Not every track has one. */
export function getLyricsUrl(album: Album, track: Track): string {
  return album.id === "b-sides"
    ? `/lyrics/b-sides/${encodeURIComponent(track.fileName.replace(".mp3", ".txt"))}`
    : `/api/music/${encodeURIComponent(album.folderName)}/${encodeURIComponent(track.fileName.replace(".flac", ".lrc"))}`;
}

export function getCoverUrl(album: Album, track: Track): string {
  if (album.id === "b-sides") {
    return `/api/bsides/artwork?file=${encodeURIComponent(track.fileName)}`;
  }
  if (album.id === "minidiscs") return track.coverPath || "";
  if (isTowering(album)) return track.coverPath || album.coverPath || "";
  return album.coverPath || "";
}

/** The page that lists this album's tracks. */
export function getAlbumHref(album: Album): string {
  if (album.id === "b-sides" || album.id === "minidiscs") return `/${album.id}`;
  if (isTowering(album)) {
    return `/towering/${encodeURIComponent(album.folderName.split("/").pop() ?? "")}`;
  }
  return `/albums/${album.id}`;
}

/** The world that belongs to an album or collection. */
export function getAlbumWorld(album: Album): WorldId {
  if (isTowering(album)) return "towering";
  return isWorldId(album.id) ? album.id : "static";
}

/** Mini Discs, Towering Above the Rest and instrumentals have no lyrics. */
export function hasLyrics(album: Album, track: Track): boolean {
  return album.id !== "minidiscs" && !isTowering(album) && !INSTRUMENTALS.includes(track.title);
}

export function trackKey(album: Album, track: Track): string {
  return `${album.id}/${track.fileName}`;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
