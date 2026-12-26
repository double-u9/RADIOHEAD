"use client";

import { useEffect } from "react";
import { FOCUS_RING } from "@/components/player/controls";
import ReportIssue from "@/components/layout/ReportIssue";
import LostSignal from "@/components/world/LostSignal";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <LostSignal
      frequency="0.0"
      title="The signal dropped"
      action={
        <>
          <button
            type="button"
            onClick={() => retry()}
            className={`flex h-12 items-center rounded-full bg-white px-5 text-sm font-semibold text-black transition-colors hover:bg-white/85 ${FOCUS_RING}`}
          >
            Tune in again
          </button>
          <ReportIssue className="px-3" />
        </>
      }
    >
      Something on this page broke. Your music and your queue are safe.
    </LostSignal>
  );
}
