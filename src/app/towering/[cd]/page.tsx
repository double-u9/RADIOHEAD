"use client";

import { use, useMemo } from "react";
import Image from "next/image";
import BackLink from "@/components/tracks/BackLink";
import CollectionPage from "@/components/tracks/CollectionPage";

export default function ToweringCDPage({ params }: { params: Promise<{ cd: string }> }) {
  const name = decodeURIComponent(use(params).cd);
  const cover = `/api/towering/artwork?cd=${encodeURIComponent(name)}&v=2`;

  const album = useMemo(
    () => ({
      id: `towering-${name.replace(/\s+/g, "-").toLowerCase()}`,
      title: name,
      year: 2026, // Approximate year of the compilation
      folderName: `TOWERING ABOVE THE REST/${name}`,
      coverPath: cover,
      accentColor: "hsl(215, 20%, 30%)",
      accentColorRGB: "60, 75, 95",
      description: "Part of the Towering Above the Rest archive.",
      producer: "Various",
      label: "Archive",
      recordedAt: "Various",
    }),
    [name, cover]
  );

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
          <Image src={cover} alt="" width={176} height={176} priority className="h-36 w-36 object-cover md:h-44 md:w-44 short:hidden" />
        </div>
      }
    />
  );
}
