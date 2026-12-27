"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { audioEngine } from "@/lib/audio-engine";
import { getAlbumWorld } from "@/lib/player-media";
import { followTilt } from "@/lib/tilt";
import { moodOf } from "@/lib/world/moods";
import { WorldScene, type SceneId } from "@/lib/world/scene";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const PARTICLES = { small: 18000, large: 42000 };
/** Brightness left behind the text once a page is scrolled */
const FADED = 0.14;

/** A device that was slow is slow the next day too, so it does not have to stutter first again */
const LEVEL_KEY = "radiohead-world-level";
const LEVEL_DAYS = 7;

function loadLevel(): number {
  try {
    const { level, day } = JSON.parse(localStorage.getItem(LEVEL_KEY) ?? "{}");
    return level > 0 && Date.now() / 86_400_000 - day < LEVEL_DAYS ? Math.min(level, 8) : 0;
  } catch {
    return 0;
  }
}

function saveLevel(level: number) {
  try {
    localStorage.setItem(LEVEL_KEY, JSON.stringify({ level, day: Date.now() / 86_400_000 }));
  } catch {
    // Private mode: it finds out again next time
  }
}

/**
 * One cloud of particles behind every page. It lives in the layout, so moving
 * between pages does not cut: the particles fly into the shape of the next one.
 */
export default function World() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const pathname = usePathname();
  /** Goes up each time the browser takes the graphics away and gives them back */
  const [restored, setRestored] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isSmall = window.matchMedia("(pointer: coarse), (max-width: 48rem)").matches;
    let scene: WorldScene;
    try {
      scene = new WorldScene(
        canvas,
        {
          count: isSmall ? PARTICLES.small : PARTICLES.large,
          maxDpr: isSmall ? 1.75 : 1.5,
          saver: isSmall,
          level: loadLevel(),
          onLevel: saveLevel,
        },
        () => audioEngine.analyser
      );
    } catch (error) {
      console.warn("The 3D worlds are not available:", error);
      useWorldStore.setState({ unavailable: true });
      return;
    }

    let running = false;
    let isLost = false;
    let { strikes } = useWorldStore.getState();
    const apply = () => {
      if (isLost) return;
      const world = useWorldStore.getState();
      const player = usePlayerStore.getState();
      const { input } = scene;
      input.scroll = window.scrollY;
      input.signal = world.vanished ? 1 - world.pulled * 0.5 : world.guest ? 1 : world.signal;
      const read = Math.min(1, window.scrollY / (window.innerHeight * 0.75));
      const guest = world.vanished ? null : world.guest;
      input.light = world.vanished ? 1 : guest ? guest.light : world.light * (world.fades ? 1 - read * (1 - FADED) : 1);
      input.roaming = world.vanished;
      input.aside = (world.aside || !!guest) && !world.vanished;

      if (world.strikes !== strikes) scene.strike();
      strikes = world.strikes;

      const id = world.vanished && player.currentAlbum ? getAlbumWorld(player.currentAlbum) : (guest?.id ?? world.id);
      const shown = scene.show(id);

      if (reducedMotion) {
        void shown.then(() => scene.drawStill());
        return;
      }
      // The full-screen player covers the world and has a scene of its own
      const shouldRun = !player.isExpanded;
      if (shouldRun !== running) {
        running = shouldRun;
        if (running) scene.start();
        else scene.stop();
      }
    };
    apply();

    const unsubscribe = [
      useWorldStore.subscribe(apply),
      usePlayerStore.subscribe((state, previous) => {
        if (state.isExpanded !== previous.isExpanded || state.currentAlbum !== previous.currentAlbum) apply();
      }),
    ];
    const track = (e: PointerEvent) => {
      scene.input.pointer = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: 1 - (e.clientY / window.innerHeight) * 2,
      };
    };
    const release = (e: PointerEvent) => {
      // A finger that lifts is gone; a mouse only leaves with the window
      if (e.type === "pointerleave" || e.pointerType !== "mouse") scene.input.pointer = null;
    };
    const lost = (e: Event) => {
      e.preventDefault(); // asks the browser to give the graphics back
      isLost = true;
      scene.stop();
      useWorldStore.setState({ unavailable: true });
    };
    const restore = () => {
      useWorldStore.setState({ unavailable: false });
      setRestored((times) => times + 1);
    };
    const releases = ["pointerup", "pointercancel", "pointerleave"] as const;
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("resize", apply);
    if (!reducedMotion) {
      window.addEventListener("pointermove", track, { passive: true });
      window.addEventListener("pointerdown", track, { passive: true });
      releases.forEach((name) => document.documentElement.addEventListener(name, release));
    }
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restore);
    return () => {
      unsubscribe.forEach((stop) => stop());
      window.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerdown", track);
      releases.forEach((name) => document.documentElement.removeEventListener(name, release));
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restore);
      scene.dispose();
    };
  }, [reducedMotion, restored]);

  // The whole interface takes the colour of the world
  useEffect(() => {
    const paint = ({ id, guest }: { id: SceneId; guest: { id: SceneId } | null }) =>
      document.documentElement.style.setProperty("--mood", moodOf(guest?.id ?? id).accent);
    paint(useWorldStore.getState());
    return useWorldStore.subscribe((state, previous) => {
      if (state.id !== previous.id || state.guest !== previous.guest) paint(state);
    });
  }, []);

  useEffect(followTilt, []);

  // A page change always brings the page back
  useEffect(() => useWorldStore.getState().setVanished(false), [pathname]);

  return <canvas ref={canvasRef} data-world aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh w-full" />;
}
