import type { Metadata } from "next";
import SignalGame from "@/components/signal/SignalGame";

export const metadata: Metadata = {
  title: "Name the song",
  description: "A Radiohead song comes out of the static. Name it before the station is clear.",
};

export default function SignalPage() {
  return <SignalGame />;
}
