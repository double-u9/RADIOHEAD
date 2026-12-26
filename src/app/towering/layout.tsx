import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Towering Above the Rest", template: "%s | Radiohead" },
  description: "The archive made by fans, disc by disc.",
};

export default function ToweringLayout({ children }: { children: React.ReactNode }) {
  return children;
}
