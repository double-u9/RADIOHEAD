import { readdir, readFile } from "fs/promises";
import { join } from "path";
import { NextResponse } from "next/server";
import { albums } from "@/data/albums";
import { members } from "@/data/members";
import { songsDir } from "@/lib/songs";

/** Read again each time, so a new disc is on the list without a restart */
export const dynamic = "force-dynamic";

const BUILD = join(process.cwd(), ".next");

/** Everything the Android app keeps on the phone, so the site opens while this computer is off. */
export async function GET() {
  const build = await readFile(join(BUILD, "BUILD_ID"), "utf-8").catch(() => "dev");
  const files = await readdir(join(BUILD, "static"), { recursive: true }).catch(() => []);
  const discs = await readdir(songsDir("TOWERING ABOVE THE REST"), { withFileTypes: true }).catch(() => []);
  const names = discs.filter((disc) => disc.isDirectory()).map((disc) => encodeURIComponent(disc.name));

  return NextResponse.json({
    build: build.trim(),
    pages: [
      "/",
      "/albums",
      ...albums.map(({ id }) => `/albums/${id}`),
      "/b-sides",
      "/minidiscs",
      "/towering",
      ...names.map((name) => `/towering/${name}`),
      "/signal",
      "/tape",
      "/phone",
    ],
    lists: [
      "/api/band",
      "/api/bsides",
      "/api/lyrics/albums",
      "/api/minidiscs",
      "/api/towering",
      ...names.map((name) => `/api/towering/${name}`),
    ],
    files: [
      ...files
        .filter((file) => /\.\w+$/.test(file)) // the rest are folders
        .map((file) => `/_next/static/${file.split(/[\\/]/).map(encodeURIComponent).join("/")}`),
      ...albums.map(({ coverPath }) => coverPath),
      ...members.map(({ image }) => encodeURI(image)),
      "/ambient.mp3",
    ],
  });
}
