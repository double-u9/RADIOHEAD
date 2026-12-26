"use client";

import CollectionPage from "@/components/tracks/CollectionPage";

const ALBUM = {
  id: "minidiscs",
  title: "Mini Discs",
  year: 2019,
  folderName: "MINI DISKS",
  coverPath: "",
  accentColor: "hsl(0, 0%, 50%)",
  accentColorRGB: "128, 128, 128",
  description: "Hacked MD archives released by the band.",
  producer: "Radiohead",
  label: "Self-released",
  recordedAt: "Various",
};

export default function MiniDiscsPage() {
  return (
    <CollectionPage
      url="/api/minidiscs"
      album={ALBUM}
      world="minidiscs"
      title="Mini Discs"
      intro="Hours of sessions from the OK Computer era, stolen and then released by the band themselves."
      covers
    />
  );
}
