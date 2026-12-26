"use client";

import { useEffect } from "react";
import type { SceneId } from "@/lib/world/scene";
import { useWorldStore } from "@/store/world-store";

/**
 * While something stands in front of the page, like the menu, the page leaves and another
 * world takes its place. The page's own world comes back by itself.
 */
export function useGuestWorld(isOpen: boolean, id: SceneId | null, light: number, hidesHeader = false) {
  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add("page-away");
    document.body.classList.toggle("header-away", hidesHeader);
    return () => {
      document.body.classList.remove("page-away", "header-away");
      useWorldStore.setState({ guest: null });
    };
  }, [isOpen, hidesHeader]);

  useEffect(() => {
    if (isOpen) useWorldStore.setState({ guest: { id: id ?? useWorldStore.getState().id, light } });
  }, [isOpen, id, light]);
}
