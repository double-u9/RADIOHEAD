"use client";

import { Bug } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";

const NEW_ISSUE = "https://github.com/double-u9/radiohead/issues/new";

/** The page and the browser, ready in the text. The visitor sees it before sending anything. */
function filledIn() {
  const where = window.RadioheadApp ? `Android app ${window.RadioheadApp.version}` : "Website";
  const body = [
    "**What went wrong?**\n\n",
    "**What did you expect?**\n\n",
    "---",
    `Page: \`${window.location.pathname}\``,
    `Opened in: ${where}, ${window.innerWidth}x${window.innerHeight}`,
    `Browser: ${navigator.userAgent}`,
  ].join("\n");
  return `${NEW_ISSUE}?${new URLSearchParams({ body })}`;
}

/** Opens a new issue in the repository. `isIcon` leaves only the picture. */
export default function ReportIssue({ isIcon = false, className = "" }: { isIcon?: boolean; className?: string }) {
  return (
    <a
      href={NEW_ISSUE}
      target="_blank"
      rel="noreferrer"
      aria-label={isIcon ? "Report an issue" : undefined}
      title={isIcon ? "Report an issue on GitHub" : undefined}
      onClick={(e) => {
        e.currentTarget.href = filledIn();
      }}
      className={`flex min-h-11 items-center gap-2 text-sm text-white/75 transition-colors hover:text-white ${
        isIcon ? "min-w-11 justify-center" : "underline decoration-white/30 underline-offset-8 hover:decoration-white"
      } ${FOCUS_RING} ${className}`}
    >
      <Bug aria-hidden size={isIcon ? 18 : 16} className="shrink-0" />
      {!isIcon && "Report an issue"}
    </a>
  );
}
