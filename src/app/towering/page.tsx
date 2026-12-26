"use client";

import Image from "next/image";
import Link from "next/link";
import { FOCUS_RING } from "@/components/player/controls";
import PageHero from "@/components/tracks/PageHero";
import { DisappearButton } from "@/components/world/Vanish";
import { useCollection } from "@/hooks/useCollection";
import { usePageWorld } from "@/store/world-store";

interface CD {
  name: string;
  folderName: string;
  trackCount: number;
}

export default function ToweringPage() {
  usePageWorld("towering");
  const { items: cds, loading, failed } = useCollection<CD>("/api/towering");

  return (
    <div className="has-player">
      <PageHero
        title="Towering Above the Rest"
        intro="A 24-disc archive made by fans: B-sides, live sessions, demos, covers and rarities from every era of the band."
      >
        <DisappearButton />
      </PageHero>

      <section aria-label="Discs" className="px-6 pt-6 pb-24 md:px-12">
        {loading && <p className="py-16 text-white/75">Stacking the discs…</p>}
        {failed && <p className="py-16 text-white/75">The archive could not be loaded. Reload the page to try again.</p>}
        {!loading && !failed && !cds.length && (
          <p className="py-16 text-white/75">The discs of this archive show up once a computer that has them is connected.</p>
        )}
        <ul>
          {cds.map((cd, i) => {
            // The folders are called "CD 07 Name of the disc"
            const [, number, name] = cd.name.match(/^CD\s*(\d+)[\s-]*(.*)$/i) ?? [null, String(i + 1), cd.name];
            return (
              <li key={cd.name} className="border-t border-white/12">
                <Link
                  href={`/towering/${encodeURIComponent(cd.folderName)}`}
                  className={`tune-row group flex items-center gap-4 py-4 md:gap-10 ${FOCUS_RING}`}
                >
                  <span className="w-[1.3em] shrink-0 text-[clamp(4.5rem,21vw,10rem)] leading-[0.82] font-black tracking-[-0.05em] text-white tabular-nums transition-colors duration-200 group-hover:text-(--mood) group-active:text-(--mood)">
                    <span className="sr-only">Disc </span>
                    {number.padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-3 text-lg leading-tight font-bold tracking-tight text-white md:text-3xl">
                      {name || "Collection"}
                    </span>
                    <span className="mt-1.5 block text-sm text-white/70">
                      {cd.trackCount ? `${cd.trackCount} tracks` : "No audio yet"}
                    </span>
                  </span>
                  <Image
                    src={`/api/towering/artwork?cd=${encodeURIComponent(cd.folderName)}&v=2`}
                    alt=""
                    width={128}
                    height={128}
                    className="h-16 w-16 shrink-0 object-cover md:h-32 md:w-32"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
