"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { audioEngine } from "@/lib/audio-engine";
import { CoverScene } from "@/lib/cover-scene/scene";
import { usePlayerStore } from "@/store/player-store";
import { FOCUS_RING } from "./controls";

const HOLD_MS = 320;
const DRAG_START_PX = 8;
/** Part of the cover's width that has to be dragged to change track */
const SKIP_FRACTION = 0.28;
const CLOSE_PX = 110;

function createFallbackArt() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, 64, 64);
  gradient.addColorStop(0, "#3a3a3a");
  gradient.addColorStop(1, "#111");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

interface CoverStageProps {
  coverUrl: string;
  accentRGB: string;
  /** Layout of the cover's place on the page. The cover glides to it when it changes. */
  className: string;
  /** Element whose size the scene fills */
  rootRef: RefObject<HTMLElement | null>;
  /** The player is dimmed, so the first tap only wakes it */
  isIdle: boolean;
}

/**
 * The cover as a sheet of glass. Move over it and shards lift, drag it to change
 * track, tap it to play or pause, and hold it to sink the music under water.
 */
export default function CoverStage({ coverUrl, accentRGB, className, rootRef, isIdle }: CoverStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coverRef = useRef<HTMLButtonElement>(null);
  const sceneRef = useRef<CoverScene | null>(null);
  const [noWebGL, setNoWebGL] = useState(false);
  const reducedMotion = useReducedMotion();
  const useScene = !reducedMotion && !noWebGL;

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const title = usePlayerStore((s) => s.currentTrack?.title);
  const { togglePlay, next, previous, toggleExpanded } = usePlayerStore.getState();

  // ─── Scene ─────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!useScene || !canvas) return;
    let scene: CoverScene;
    try {
      scene = new CoverScene(
        canvas,
        () => coverRef.current?.getBoundingClientRect(),
        () => audioEngine.analyser
      );
    } catch (error) {
      console.warn("The 3D cover is not available:", error);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only known once WebGL is tried
      setNoWebGL(true);
      return;
    }
    sceneRef.current = scene;
    scene.start();
    const onContextLost = () => setNoWebGL(true);
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene.dispose();
      sceneRef.current = null;
    };
  }, [useScene]);

  useEffect(() => {
    if (!sceneRef.current) return;
    const [r, g, b] = accentRGB.split(",").map((v) => Number(v) / 255);
    sceneRef.current.accent = [r, g, b];
  }, [accentRGB, useScene]);

  useEffect(() => {
    if (!useScene) return;
    let stale = false;
    const show = (art: HTMLImageElement | HTMLCanvasElement) => {
      if (!stale) sceneRef.current?.setCover(art, usePlayerStore.getState().direction);
    };
    const image = new window.Image();
    image.onload = () => show(image);
    image.onerror = () => show(createFallbackArt());
    image.src = coverUrl;
    return () => {
      stale = true;
    };
  }, [coverUrl, useScene]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !useScene) return;
    const track = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (sceneRef.current) {
        sceneRef.current.input.pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }
    };
    const leave = (e: PointerEvent) => {
      // A finger that lifts is gone; a mouse only leaves with the window
      if (sceneRef.current && (e.type === "pointerleave" || e.pointerType !== "mouse")) {
        sceneRef.current.input.pointer = null;
      }
    };
    const events = ["pointerup", "pointercancel", "pointerleave"] as const;
    root.addEventListener("pointermove", track);
    root.addEventListener("pointerdown", track);
    events.forEach((name) => root.addEventListener(name, leave));
    return () => {
      root.removeEventListener("pointermove", track);
      root.removeEventListener("pointerdown", track);
      events.forEach((name) => root.removeEventListener(name, leave));
    };
  }, [rootRef, useScene]);

  // ─── Gestures ──────────────────────────────────────────────
  const gesture = useRef<{
    x: number;
    y: number;
    mode: "press" | "skip" | "close" | "dive";
    wasIdle: boolean;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const [offset, setOffset] = useState(0); // only used without the 3D scene

  const setDive = (diving: boolean) => {
    audioEngine.setDive(diving);
    if (sceneRef.current) sceneRef.current.input.diving = diving;
  };
  const setDrag = (fraction: number) => {
    if (sceneRef.current) sceneRef.current.input.drag = fraction;
    else setOffset(fraction);
  };

  const endGesture = () => {
    if (!gesture.current) return;
    clearTimeout(gesture.current.timer);
    gesture.current = null;
    setDive(false);
    setDrag(0);
  };
  // Never leave the music under water when the player closes mid-hold
  useEffect(() => () => audioEngine.setDive(false), []);

  // Hold D to dive from the keyboard
  useEffect(() => {
    const isDiveKey = (e: KeyboardEvent) =>
      e.code === "KeyD" && !e.ctrlKey && !e.metaKey && !e.altKey;
    const down = (e: KeyboardEvent) => isDiveKey(e) && !e.repeat && setDive(true);
    const up = (e: KeyboardEvent) => e.code === "KeyD" && setDive(false);
    const blur = () => setDive(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      x: e.clientX,
      y: e.clientY,
      mode: "press",
      wasIdle: isIdle && e.pointerType !== "mouse",
      timer: setTimeout(() => {
        if (gesture.current?.mode !== "press") return;
        gesture.current.mode = "dive";
        setDive(true);
      }, HOLD_MS),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (g.mode === "press" && Math.hypot(dx, dy) > DRAG_START_PX) {
      clearTimeout(g.timer);
      g.mode = Math.abs(dx) > Math.abs(dy) ? "skip" : "close";
    }
    if (g.mode === "skip") setDrag(dx / e.currentTarget.offsetWidth);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current;
    if (!g) return;
    const moved = (e.clientX - g.x) / e.currentTarget.offsetWidth;
    const { mode, wasIdle } = g;
    endGesture();
    if (mode === "press" && !wasIdle) togglePlay();
    else if (mode === "skip" && moved < -SKIP_FRACTION) next();
    else if (mode === "skip" && moved > SKIP_FRACTION) previous();
    else if (mode === "close" && e.clientY - g.y > CLOSE_PX) toggleExpanded();
  };

  return (
    <>
      {useScene ? (
        <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      ) : (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image src={coverUrl} alt="" fill unoptimized className="scale-150 object-cover opacity-30 blur-[80px]" />
        </div>
      )}
      <button
        ref={coverRef}
        type="button"
        data-cover
        aria-label={`${isPlaying ? "Pause" : "Play"} ${title ?? ""}`}
        // Pointers are handled below, so only a keyboard or screen reader click counts here
        onClick={(e) => e.detail === 0 && togglePlay()}
        // Keeps the focus ring for people who reach the cover with the keyboard
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={endGesture}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative block aspect-square shrink-0 cursor-grab touch-none select-none active:cursor-grabbing ${FOCUS_RING} ${className}`}
        style={{ WebkitTouchCallout: "none" }}
      >
        {!useScene && (
          <Image
            src={coverUrl}
            alt=""
            fill
            unoptimized
            draggable={false}
            className="object-cover"
            style={{ transform: `translateX(${offset * 100}%)` }}
          />
        )}
      </button>
    </>
  );
}
