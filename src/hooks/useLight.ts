"use client";

import { useEffect, useState } from "react";
import type { WorldId } from "@/lib/world/formations";
import { useWorldStore } from "@/store/world-store";

/** Someone or something arrives as static, then as a figure of light, then as itself. Milliseconds. */
const ARRIVAL = { tuned: 220, developed: 950 };

interface Light {
  /** The figure, see figure.ts */
  id: string;
  /** What the light turns into once the real thing is there */
  world: WorldId;
  /** Brightness of that world */
  light: number;
  /** How long the light stays with the real thing before it leaves */
  lingers: number;
  isHere: boolean;
  /** There are particles to arrive from */
  isLit: boolean;
  /** Back into light for as long as this is true */
  isHeld: boolean;
  /** It is light and nothing else, and stays that way */
  stays?: boolean;
}

/** Plays the arrival in the world behind the page. Returns true once the real thing should show. */
export function useLight({ id, world, light, lingers, isHere, isLit, isHeld, stays = false }: Light): boolean {
  const [developed, setDeveloped] = useState<string | null>(null);
  const isDeveloped = !isLit || (developed === id && !stays);

  useEffect(() => {
    if (!isHere) return;
    const { show } = useWorldStore.getState();
    const leave = () => show(world, { light });
    if (!isLit) return leave();
    if (isHeld) return show(id);
    if (isDeveloped) {
      const timer = setTimeout(leave, lingers);
      return () => clearTimeout(timer);
    }
    show(id, { signal: 0.2 });
    const timers = [setTimeout(() => show(id), ARRIVAL.tuned), setTimeout(() => setDeveloped(id), ARRIVAL.developed)];
    return () => timers.forEach(clearTimeout);
  }, [id, world, light, lingers, isHere, isLit, isHeld, isDeveloped]);

  return isDeveloped && !isHeld;
}
