import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ cd: string }> }): Promise<Metadata> {
  return { title: decodeURIComponent((await params).cd) };
}

export default function DiscLayout({ children }: { children: React.ReactNode }) {
  return children;
}
