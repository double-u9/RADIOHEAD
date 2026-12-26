"use client";

import Link from "next/link";
import { FOCUS_RING } from "@/components/player/controls";
import { useInApp } from "@/store/phone-store";

/** To the app, or to what is saved when this is the app. */
export default function PhoneLink({ className = "", onClick }: { className?: string; onClick?: () => void }) {
  const inApp = useInApp();
  return (
    <Link
      href="/phone"
      onClick={onClick}
      className={`flex min-h-11 items-center text-sm text-white/75 underline decoration-white/30 underline-offset-8 transition-colors hover:text-white hover:decoration-white ${FOCUS_RING} ${className}`}
    >
      {inApp ? "Saved on this phone" : "Get the Android app"}
    </Link>
  );
}
