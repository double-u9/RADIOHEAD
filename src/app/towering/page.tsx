"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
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
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-4 xl:grid-cols-6">
          {cds.map((cd, i) => {
            const words = cd.name.split(" ");
            return (
              <motion.div
                key={cd.name}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.7, delay: (i % 6) * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link href={`/towering/${encodeURIComponent(cd.folderName)}`} className={`group block ${FOCUS_RING}`}>
                  <div className="relative mb-3 aspect-square overflow-hidden">
                    <Image
                      src={`/api/towering/artwork?cd=${encodeURIComponent(cd.folderName)}&v=2`}
                      alt=""
                      fill
                      className="object-cover transition duration-700 group-hover:scale-105"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                      unoptimized
                    />
                  </div>
                  <h2 className="text-lg leading-tight font-bold text-white">{words.slice(0, 2).join(" ")}</h2>
                  <p className="mt-1 text-sm leading-snug text-white/80">{words.slice(2).join(" ") || "Collection"}</p>
                  <p className="mt-1 text-sm text-white/65">
                    {cd.trackCount ? `${cd.trackCount} tracks` : "No audio yet"}
                  </p>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
