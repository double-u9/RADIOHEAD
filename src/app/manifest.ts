import type { MetadataRoute } from "next";

/** Lets a phone put the site on its home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Radiohead",
    short_name: "Radiohead",
    description: "Nine albums as nine worlds, on one radio dial.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    categories: ["music"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Albums", url: "/albums" },
      { name: "B-Sides", url: "/b-sides" },
      { name: "Mini Discs", url: "/minidiscs" },
    ],
  };
}
