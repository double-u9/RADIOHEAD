import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { albums, getAlbumBySlug } from "@/data/albums";
import { frequencyOf } from "@/lib/radio";

export const alt = "The album on the radio dial";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export const generateStaticParams = () => albums.map(({ id }) => ({ slug: id }));

/** What a chat app shows for a link to an album: its cover, and its place on the dial. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const album = getAlbumBySlug((await params).slug);
  if (!album) return new Response(null, { status: 404 });
  const cover = await readFile(join(process.cwd(), "public", album.coverPath));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#000", color: "#fff", padding: "64px 72px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "flex-end", fontSize: 150, lineHeight: 0.85, letterSpacing: -7 }}>
              {frequencyOf(album)}.0
              <span style={{ fontSize: 34, letterSpacing: 0, marginLeft: 16, color: "#bbb" }}>MHz</span>
            </div>
            <div style={{ fontSize: 68, lineHeight: 1.05, letterSpacing: -2, marginTop: 44 }}>{album.title}</div>
            <div style={{ fontSize: 30, marginTop: 20, color: "#bbb" }}>{`Radiohead, ${album.year}`}</div>
          </div>
          <img src={`data:image/jpeg;base64,${cover.toString("base64")}`} alt="" width={380} height={380} />
        </div>
        <div style={{ display: "flex", position: "relative", height: 96, margin: "0 -72px" }}>
          {Array.from({ length: 61 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: i * 20, top: 0, width: 2, height: i % 5 === 0 ? 60 : 30, background: i % 5 === 0 ? "#fff" : "#777" }} />
          ))}
          <div style={{ position: "absolute", left: 598, top: -24, width: 6, height: 120, background: "#e7000b" }} />
        </div>
      </div>
    ),
    size
  );
}
