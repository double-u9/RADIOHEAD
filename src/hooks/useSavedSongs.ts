"use client";

import { useEffect } from "react";
import { getTrackUrl } from "@/lib/player-media";
import { refreshPhone, usePhoneStore } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";

/**
 * In the Android app: knows which songs are on the phone, and when the computer goes
 * away in the middle of a queue, carries on with the next song that is saved.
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
      const { isHere, songs } = usePhoneStore.getState();
      const { hasError, queue, queueIndex, playQueueIndex } = usePlayerStore.getState();
      // The person may have picked another song meanwhile
      if (isHere || !hasError || queue[queueIndex] !== failed) return;
      const next = queue.findIndex(
        ({ album, track }, i) => i > queueIndex && songs[decodeURIComponent(getTrackUrl(album, track))]?.state === "saved"
      );
      if (next >= 0) playQueueIndex(next);
    });
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      unsubscribe();
    };
  }, []);
}
