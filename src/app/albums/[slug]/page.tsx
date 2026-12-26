import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AlbumPage from "@/components/albums/AlbumPage";
import { albums, getAlbumBySlug } from "@/data/albums";
import { frequencyOf } from "@/lib/radio";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => albums.map(({ id }) => ({ slug: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const album = getAlbumBySlug((await params).slug);
  if (!album) return {};
  const title = `${album.title} (${album.year})`;
  return {
    title,
    description: album.description,
    openGraph: { title, description: `On ${frequencyOf(album)}.0 MHz. ${album.tracks.length} songs.` },
  };
}

export default async function Page({ params }: Props) {
  const album = getAlbumBySlug((await params).slug);
  if (!album) notFound();
  return <AlbumPage album={album} />;
}
