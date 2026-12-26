"use client";

import { useEffect } from "react";
import { isOnPhone, offerElsewhere, refreshPhone, usePhoneStore } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";
import type { QueueItem } from "@/types";

/**
 * In the Android app: knows which songs are on the phone, and when the computer goes
 * away in the middle of a queue, or there is none, carries on with the next song that is on the phone.
 */
export function useSavedSongs() {
  useEffect(() => {
    if (!window.RadioheadApp) return;
    void refreshPhone();
    const onVisible = () => document.visibilityState === "visible" && void refreshPhone();
    document.addEventListener("visibilitychange", onVisible);

    const unsubscribe = usePlayerStore.subscribe(async (state, previous) => {
      if (!state.hasError || previous.hasError) return;
      const failed = state.queue[state.queueIndex];
      await refreshPhone();
      const phone = usePhoneStore.getState();
      const { hasError, queue, queueIndex, repeatMode, playQueueIndex } = usePlayerStore.getState();
      // The person may have picked another song meanwhile
      if (phone.isHere || !hasError || queue[queueIndex] !== failed) return;
      const isHereToo = ({ album, track }: QueueItem) => isOnPhone(phone, album, track);
      const next = queue.findIndex((item, i) => i > queueIndex && isHereToo(item));
      const first = queue.findIndex(isHereToo);
      if (next >= 0) playQueueIndex(next);
      else if (first < 0) offerElsewhere(failed.album, failed.track);
      else if (repeatMode === "all" && first !== queueIndex) playQueueIndex(first);
    });
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      unsubscribe();
    };
  }, []);
}
