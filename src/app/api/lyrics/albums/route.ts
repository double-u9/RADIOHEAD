import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { albums } from "@/data/albums";
import { resolveInside } from "@/lib/safe-path";
import { mainAlbumsDir, siteLyricsDir } from "@/lib/songs";

let cached: Record<string, string> | null = null;

/** The lyrics files of every studio album, by album and file name, so the search can look inside them. */
export async function GET() {
  if (!cached) {
    const found: Record<string, string> = {};
    await Promise.all(
      albums.flatMap((album) =>
        album.tracks.map(async ({ fileName }) => {
          const read = (folder: string) => {
            const path = resolveInside(folder, album.folderName, fileName.replace(/\.flac$/, ".lrc"));
            return path && readFile(path, "utf-8").catch(() => null); // instrumentals have none
          };
          const text = (await read(siteLyricsDir())) ?? (await read(mainAlbumsDir()));
          if (text) found[`${album.id}/${fileName}`] = text;
        })
      )
    );
    // An unplugged music folder has nothing to remember
    if (Object.keys(found).length) cached = found;
    return NextResponse.json(found);
  }
  return NextResponse.json(cached);
}
