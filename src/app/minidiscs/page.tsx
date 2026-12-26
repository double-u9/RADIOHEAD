"use client";

import CollectionPage from "@/components/tracks/CollectionPage";
import { MINI_DISCS } from "@/data/collections";

export default function MiniDiscsPage() {
  return (
    <CollectionPage
      url="/api/minidiscs"
      album={MINI_DISCS}
      world="minidiscs"
      title="Mini Discs"
      intro="Hours of sessions from the OK Computer era, stolen and then released by the band themselves."
      covers
    />
  );
}
