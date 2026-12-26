import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "B-Sides",
  description: "Rarities, non-album singles and songs from the other side of the tape.",
};

export default function BSidesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
