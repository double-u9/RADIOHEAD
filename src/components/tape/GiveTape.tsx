"use client";

import { useEffect, useRef, useState } from "react";
import { Gift } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import { songsOf, writeTape, type Tape } from "@/lib/tape";
import { usePhoneStore } from "@/store/phone-store";

/** Where somebody else can open the site. Inside the app the page has an address only this phone knows. */
function siteAddress() {
  if (!window.RadioheadApp) return window.location.origin;
  const { address } = usePhoneStore.getState();
  return address && (/^https?:/.test(address) ? address : `http://${address}`).replace(/\/$/, "");
}

/** The whole tape fits in its link, so nothing is kept anywhere. */
export default function GiveTape({ tape }: { tape: Tape }) {
  const [link, setLink] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const give = async () => {
    const site = siteAddress();
    const text = site
      ? `${site}/tape#${writeTape(tape)}`
      : `${tape.name || "A tape"}: ${songsOf(tape).map(({ track }) => track.title).join(", ")}`;
    setLink(text);
    setIsCopied(false);
    if (site && navigator.share) {
      // Closing the sheet is not an error
      return navigator.share({ title: tape.name || "A Radiohead tape", url: text }).catch(() => {});
    }
    await navigator.clipboard?.writeText(text).then(() => setIsCopied(true), () => {});
  };

  // Without a secure address the browser copies nothing by itself, so the link stands ready to be copied
  useEffect(() => inputRef.current?.select(), [link]);

  return (
    <>
      <button
        type="button"
        onClick={give}
        className={`flex h-12 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-white transition-colors hover:text-white/75 ${FOCUS_RING}`}
      >
        <Gift aria-hidden size={18} />
        Give it to somebody
      </button>
      {link && (
        <label className="flex w-full flex-col gap-1.5 text-sm text-white/75">
          <span role="status">{isCopied ? "The link is copied. All the songs are in it." : "Copy this. All the songs are in it."}</span>
          <input
            ref={inputRef}
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
            className={`h-12 w-full rounded-xl bg-white/12 px-4 text-base text-white ${FOCUS_RING}`}
          />
        </label>
      )}
    </>
  );
}
