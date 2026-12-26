"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { getAlbumWorld } from "@/lib/player-media";
import { frequencyOf } from "@/lib/radio";
import { tick } from "@/lib/tick";
import { useMiddle, useWorldStore } from "@/store/world-store";
import type { Album } from "@/types";

/** The section is a whole screen, and its world is clear once its top is this close to the top of the screen */
const CLEAR_AT = 0.12;
/** The last lines of the album are still on the screen when the static begins */
const STATIC_LIGHT = 0.3;

/**
 * The end of an album is already the next one: its world comes out of the static as the page
 * scrolls on, so opening it only takes the words away.
 */
export default function NextStation({ album, next }: { album: Album; next: Album }) {
  const ref = useRef<HTMLElement>(null);
  const isHere = useRef(false);
  const [isClear, setIsClear] = useState(false);

  const receive = useCallback(() => {
    if (!isHere.current || !ref.current) return;
    const top = ref.current.getBoundingClientRect().top / window.innerHeight;
    const signal = Math.min(1, Math.max(0, (0.5 - top) / (0.5 - CLEAR_AT)));
    useWorldStore.setState({ signal, light: STATIC_LIGHT + (1 - STATIC_LIGHT) * signal });
    setIsClear(signal > 0.5);
  }, []);

  useMiddle(
    ref,
    useCallback(
      (inside) => {
        const { show } = useWorldStore.getState();
        if (inside) {
          isHere.current = true;
          show(getAlbumWorld(next), { signal: 0, light: STATIC_LIGHT, aside: true });
          receive();
        } else if (isHere.current) {
          isHere.current = false;
          setIsClear(false);
          show(getAlbumWorld(album), { fades: true, aside: true });
        }
      },
      [album, next, receive]
    )
  );

  useEffect(() => {
    window.addEventListener("scroll", receive, { passive: true });
    return () => window.removeEventListener("scroll", receive);
  }, [receive]);
  useEffect(() => {
    if (isClear) tick();
  }, [isClear]);

  return (
    <section ref={ref} aria-label="Next station" className="min-h-svh">
      <Link
        href={`/albums/${next.id}`}
        className={`group flex min-h-svh flex-col justify-end px-6 pb-16 md:px-12 short:pb-6 ${FOCUS_RING}`}
      >
        <span className="text-sm text-white/80">Next station</span>
        <span className="mt-3 text-[clamp(5rem,27vw,13rem)] leading-[0.8] font-black tracking-[-0.06em] text-white tabular-nums short:text-6xl">
          {frequencyOf(next)}.0
        </span>
        <span className="mt-5 flex items-end justify-between gap-4">
          <span className="text-3xl leading-none font-black tracking-[-0.04em] text-balance text-white md:text-6xl">
            <TunedText text={next.title} isOn={isClear} world={getAlbumWorld(next)} />
          </span>
          <ArrowRight
            aria-hidden
            size={34}
            className="shrink-0 text-(--mood) transition-transform duration-500 ease-out group-hover:translate-x-2"
          />
        </span>
      </Link>
    </section>
  );
}
