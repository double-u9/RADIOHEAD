import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import GrainOverlay from "@/components/layout/GrainOverlay";
import MissingSong from "@/components/phone/MissingSong";
import FloatingPlayer from "@/components/player/FloatingPlayer";
import CustomCursor from "@/components/layout/CustomCursor";
import Search from "@/components/search/Search";
import World from "@/components/world/World";
import Vanish from "@/components/world/Vanish";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  // Share images need a full address. Set SITE_URL when the site has one of its own.
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "Radiohead: nine albums, nine worlds", template: "%s | Radiohead" },
  description:
    "Explore the complete Radiohead discography. Stream all 9 studio albums, discover track stories, and immerse yourself in the world of Radiohead.",
  keywords: [
    "Radiohead",
    "discography",
    "OK Computer",
    "Kid A",
    "In Rainbows",
    "music",
    "streaming",
  ],
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className="min-h-screen bg-black text-text-primary font-sans antialiased">
        <World />
        <CustomCursor />
        <GrainOverlay />
        <Header />
        <main className="relative">{children}</main>
        <FloatingPlayer />
        <MissingSong />
        <Search />
        <Vanish />
      </body>
    </html>
  );
}
