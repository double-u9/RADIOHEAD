"use client";

import CollectionPage from "@/components/tracks/CollectionPage";

const ALBUM = {
  id: "b-sides",
  title: "B-Sides & Rarities",
  year: 2026,
  folderName: "B-side",
  // Each track has its own artwork, from /api/bsides/artwork
  coverPath: "",
  accentColor: "hsl(220, 15%, 60%)",
  accentColorRGB: "140, 148, 166",
  description: "A comprehensive collection of Radiohead's B-sides and rarities.",
  producer: "Various",
  label: "Various",
  recordedAt: "Various",
};

export default function BSidesPage() {
  return (
    <CollectionPage
      url="/api/bsides"
      album={ALBUM}
      world="b-sides"
      title="B-Sides"
      intro="Rarities, non-album singles and songs that were left on the other side of the tape."
      covers
    />
  );
}
