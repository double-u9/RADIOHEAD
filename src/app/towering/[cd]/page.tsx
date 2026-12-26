"use client";

import { use, useMemo } from "react";
import Image from "next/image";
import BackLink from "@/components/tracks/BackLink";
import CollectionPage from "@/components/tracks/CollectionPage";
import { toweringDisc } from "@/data/collections";

export default function ToweringCDPage({ params }: { params: Promise<{ cd: string }> }) {
  const name = decodeURIComponent(use(params).cd);
  const album = useMemo(() => toweringDisc(name), [name]);

  return (
    <CollectionPage
      url={`/api/towering/${encodeURIComponent(name)}`}
      album={album}
      world="towering"
      title={name}
      intro="Part of Towering Above the Rest, the archive made by fans."
      above={
        <div className="mb-8 flex flex-col items-start gap-6">
          <BackLink href="/towering">All discs</BackLink>
          <Image src={album.coverPath} alt="" width={176} height={176} priority className="h-36 w-36 object-cover md:h-44 md:w-44 short:hidden" />
        </div>
      }
    />
  );
}
