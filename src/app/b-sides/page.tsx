"use client";

import CollectionPage from "@/components/tracks/CollectionPage";
import { B_SIDES } from "@/data/collections";

export default function BSidesPage() {
  return (
    <CollectionPage
      url="/api/bsides"
      album={B_SIDES}
      world="b-sides"
      title="B-Sides"
      intro="Rarities, non-album singles and songs that were left on the other side of the tape."
      covers
    />
  );
}
