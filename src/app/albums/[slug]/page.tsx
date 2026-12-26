"use client";

import { use } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FOCUS_RING } from "@/components/player/controls";
import AlbumStrip from "@/components/tracks/AlbumStrip";
import BackLink from "@/components/tracks/BackLink";
import PageHero from "@/components/tracks/PageHero";
import PlayButton from "@/components/tracks/PlayButton";
import TrackList from "@/components/tracks/TrackList";
import { DisappearButton } from "@/components/world/Vanish";
import { albums, getAlbumBySlug } from "@/data/albums";
import { frequencyOf } from "@/lib/radio";
import { usePageWorld } from "@/store/world-store";

export default function AlbumDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const album = getAlbumBySlug(slug);
  usePageWorld(slug);
  if (!album) notFound();

  const minutes = Math.floor(album.tracks.reduce((sum, t) => sum + t.durationSeconds, 0) / 60);
  const next = albums[(albums.indexOf(album) + 1) % albums.length];
  const facts = [
    ["Producer", album.producer],
    ["Label", album.label],
    ["Recorded at", album.recordedAt],
  ];

  return (
    <div className="has-player">
      <PageHero
        title={album.title}
        above={
          <>
            <div className="mb-auto pb-8 short:pb-2">
              <BackLink href="/albums">Albums</BackLink>
            </div>
            <Image
              src={album.coverPath}
              alt=""
              width={176}
              height={176}
              priority
              className="mb-6 h-24 w-24 object-cover md:h-40 md:w-40 short:hidden"
            />
          </>
        }
        intro={`${album.year}, on ${frequencyOf(album)}.0 MHz. ${album.tracks.length} songs, ${minutes} minutes.`}
      >
        <PlayButton album={album} />
        <DisappearButton />
      </PageHero>

      <section aria-label="Songs" className="flex flex-col gap-8 px-6 pb-20 md:px-12">
        <AlbumStrip album={album} />
        <TrackList album={album} />
      </section>

      <section
        aria-label="About this album"
        className="grid gap-10 px-6 pb-24 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-16 md:px-12"
      >
        <div className="relative aspect-square w-full overflow-hidden">
          <Image
            src={album.coverPath}
            alt={`${album.title} cover`}
            fill
            sizes="(max-width: 768px) 100vw, 352px"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-between gap-10">
          <p className="max-w-[60ch] text-lg leading-relaxed text-white/90 md:text-xl">{album.description}</p>
          <dl className="grid gap-5 sm:grid-cols-3">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="text-sm text-white/65">{name}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Link
        href={`/albums/${next.id}`}
        className={`group flex flex-col gap-2 border-t border-white/20 px-6 py-12 md:px-12 ${FOCUS_RING}`}
      >
        <span className="text-sm text-white/75">Next station, {frequencyOf(next)}.0</span>
        <span className="text-4xl leading-none font-black tracking-[-0.04em] text-white transition-transform duration-500 ease-out group-hover:translate-x-3 md:text-7xl">
          {next.title}
        </span>
      </Link>
    </div>
  );
}
