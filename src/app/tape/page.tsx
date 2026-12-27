import type { Metadata } from "next";
import TapePage from "@/components/tape/TapePage";

export const metadata: Metadata = {
  title: "Your tape",
  description: "Record Radiohead songs on a tape with two sides, and give it to somebody.",
};

export default function Page() {
  return <TapePage />;
}
