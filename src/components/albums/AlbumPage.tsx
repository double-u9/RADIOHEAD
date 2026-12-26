"use client";

import Image from "next/image";
import NextStation from "@/components/albums/NextStation";
import AlbumStrip from "@/components/tracks/AlbumStrip";
import LitText from "@/components/text/LitText";
import BackLink from "@/components/tracks/BackLink";
import PageHero from "@/components/tracks/PageHero";
import PlayButton from "@/components/tracks/PlayButton";
import TrackList from "@/components/tracks/TrackList";
import { SaveAlbumButton } from "@/components/phone/SaveButtons";
import { DisappearButton } from "@/components/world/Vanish";
import { albums } from "@/data/albums";
import { frequencyOf } from "@/lib/radio";
import { usePlayerStore } from "@/store/player-store";
import { usePageWorld } from "@/store/world-store";
import type { Album } from "@/types";

export default function AlbumPage({ album }: { album: Album }) {
  usePageWorld(album.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying && s.currentAlbum?.id === album.id);

  const minutes = Math.floor(album.tracks.reduce((sum, t) => sum + t.durationSeconds, 0) / 60);
  const next = albums[(albums.findIndex(({ id }) => id === album.id) + 1) % albums.length];
  const facts = [
    ["Producer", album.producer],
    ["Label", album.label],
    ["Recorded at", album.recordedAt],
  ];

  return (
    <div className="has-player">
      <PageHero
        title={album.title}
        isPlaying={isPlaying}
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
        <SaveAlbumButton album={album} />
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
          <LitText
            text={album.description}
            className="max-w-[34ch] text-[clamp(1.2rem,5.1vw,2.6rem)] leading-[1.42] font-semibold tracking-[-0.015em] text-white md:max-w-[30ch] md:leading-[1.18] md:font-bold md:tracking-[-0.025em]"
          />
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

      <NextStation album={album} next={next} />
    </div>
  );
}
