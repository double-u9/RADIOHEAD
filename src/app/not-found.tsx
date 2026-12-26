import type { Metadata } from "next";
import LostSignal from "@/components/world/LostSignal";

export const metadata: Metadata = { title: "No station here" };

export default function NotFound() {
  return (
    <LostSignal frequency="404.0" title="No station here">
      The dial ends at 117, and this address is a long way past it. Nothing has ever been broadcast from this page.
    </LostSignal>
  );
}
