import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Albums", template: "%s | Radiohead" },
  description: "All nine Radiohead albums, each with a world of its own.",
};

export default function AlbumsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
