import type { Metadata } from "next";
import PhonePage from "@/components/phone/PhonePage";

export const metadata: Metadata = {
  title: "On your phone",
  description: "The Android app: the same worlds, with songs you can save for when your computer is off.",
};

export default function Phone() {
  return <PhonePage />;
}
