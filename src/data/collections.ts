import type { Album } from "@/types";

/** What the player shows for a collection. Its tracks come from a route. */
export type CollectionInfo = Omit<Album, "tracks" | "trackCount">;

export const B_SIDES: CollectionInfo = {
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

export const MINI_DISCS: CollectionInfo = {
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

export const toweringDisc = (name: string): CollectionInfo => ({
  id: `towering-${name.replace(/\s+/g, "-").toLowerCase()}`,
  title: name,
  year: 2026, // Approximate year of the compilation
  folderName: `TOWERING ABOVE THE REST/${name}`,
  coverPath: `/api/towering/artwork?cd=${encodeURIComponent(name)}&v=2`,
  accentColor: "hsl(215, 20%, 30%)",
  accentColorRGB: "60, 75, 95",
  description: "Part of the Towering Above the Rest archive.",
  producer: "Various",
  label: "Archive",
  recordedAt: "Various",
});
