import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mini Discs",
  description: "The OK Computer sessions, disc by disc.",
};

export default function MinidiscsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
