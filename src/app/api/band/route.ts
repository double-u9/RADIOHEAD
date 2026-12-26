import { readdir } from "fs/promises";
import { NextResponse } from "next/server";
import { songsDir } from "@/lib/songs";

/** Read again each time, so a new clip shows up without a restart */
export const dynamic = "force-dynamic";

/** Clips of the members playing, by member: songs/BAND/thom-yorke.mp4 and so on. */
export async function GET() {
  const files = await readdir(songsDir("BAND")).catch(() => []); // the folder is optional
  const clips = files.filter((file) => /\.(mp4|webm)$/.test(file));
  return NextResponse.json(
    Object.fromEntries(clips.map((file) => [file.replace(/\.\w+$/, ""), `/api/music/BAND/${encodeURIComponent(file)}`]))
  );
}
