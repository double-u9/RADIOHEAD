"use client";

import { useEffect, type RefObject } from "react";
import { create } from "zustand";
import { isWorldId } from "@/lib/world/formations";
import type { SceneId } from "@/lib/world/scene";

interface WorldState {
  id: SceneId;
  /** 1 is a clear picture, 0 is static */
  signal: number;
  /** Brightness behind the page, 0..1 */
  light: number;
  /** Fade as the page scrolls, for pages with a lot to read */
  fades: boolean;
  /** Leave the foot of the screen to the text */
  aside: boolean;
  /** The page is hidden and only the world is left */
  vanished: boolean;
  /** How far a finger has pulled the vanished page's world apart, 0..1 */
  pulled: number;
  /** Goes up with every note that is played on the world */
  strikes: number;
  /** The visitor passed the opening screen */
  entered: boolean;
  /** A film is on, and everything else is silent */
  watching: boolean;
  /** A song is being guessed, so nothing may tell its name */
  guessing: boolean;
  /** Shown instead of the page's own world, by the menu and the search. See useGuestWorld. */
  guest: { id: SceneId; light: number } | null;
  /** WebGL is missing, so nothing is drawn behind the page */
  unavailable: boolean;
  show: (id: SceneId, options?: Partial<Pick<WorldState, "light" | "fades" | "signal" | "aside">>) => void;
  setSignal: (signal: number) => void;
  setVanished: (vanished: boolean) => void;
}

export const useWorldStore = create<WorldState>((set) => ({
  id: "static",
  signal: 0,
  light: 1,
  fades: false,
  aside: false,
  vanished: false,
  pulled: 0,
  strikes: 0,
  entered: false,
  watching: false,
  guessing: false,
  guest: null,
  unavailable: false,
  show: (id, { light = 1, fades = false, signal = 1, aside = false } = {}) =>
    set({ id, light, fades, signal, aside }),
  setSignal: (signal) => set({ signal }),
  setVanished: (vanished) => set({ vanished }),
}));

/** The world of a whole page. */
export function usePageWorld(id: string, light = 1) {
  useEffect(() => {
    useWorldStore.getState().show(isWorldId(id) ? id : "static", { light, fades: true, aside: true });
  }, [id, light]);
}

/** Calls back when an element reaches, or leaves, the middle of the screen. */
export function useMiddle(ref: RefObject<HTMLElement | null>, onChange: (inside: boolean) => void) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => onChange(entries[entries.length - 1].isIntersecting), {
      rootMargin: "-50% 0px -50% 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, onChange]);
}
