import { NextRequest, NextResponse } from "next/server";
import { stat, createReadStream } from "fs";
import { extname, join } from "path";
import { promisify } from "util";
import { Readable } from "stream";
import { parseByteRange } from "@/lib/byte-range";
import { decodeSegment, resolveInside } from "@/lib/safe-path";

const statAsync = promisify(stat);

// Collections stored in the project's songs folder; everything else is a main album
const LOCAL_COLLECTIONS = ["B-side", "MINI DISKS", "TOWERING ABOVE THE REST"];
const MUSIC_BASE = process.env.MUSIC_BASE_PATH || join(process.cwd(), "songs", "MAIN ALBUMS");

// Only these files are served; caches and anything else in the folders stay private
const CONTENT_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".flac": "audio/flac",
  ".lrc": "text/plain; charset=utf-8",
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const decodedPath = path.map(decodeSegment);
  const [collection, ...rest] = decodedPath;

  // Security: resolveInside rejects any path that leaves its own folder
  const filePath = LOCAL_COLLECTIONS.includes(collection)
    ? resolveInside(join(process.cwd(), "songs", collection), ...rest)
    : resolveInside(MUSIC_BASE, ...decodedPath);

  if (!filePath) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const contentType = CONTENT_TYPES[extname(filePath).toLowerCase()];
  if (!contentType) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  try {
    const fileStat = await statAsync(filePath);
    if (!fileStat.isFile()) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const fileSize = fileStat.size;
    const range = parseByteRange(request.headers.get("range"), fileSize);

    if (range === "unsatisfiable") {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${fileSize}`, "Accept-Ranges": "bytes" },
      });
    }

    const stream = createReadStream(filePath, range ?? undefined);
    const webStream = Readable.toWeb(stream) as ReadableStream;

    return new NextResponse(webStream, {
      status: range ? 206 : 200,
      headers: {
        ...(range && { "Content-Range": `bytes ${range.start}-${range.end}/${fileSize}` }),
        "Content-Length": String(range ? range.end - range.start + 1 : fileSize),
        "Content-Type": contentType,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
