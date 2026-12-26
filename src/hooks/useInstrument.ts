"use client";

import { useEffect, useRef, useState } from "react";
import { audioEngine } from "@/lib/audio-engine";
import { noteAt, returnsOf, type Note } from "@/lib/instrument";
import { tick } from "@/lib/tick";
import type { SceneId } from "@/lib/world/scene";
import { useWorldStore } from "@/store/world-store";

/** A finger that travels less than this, or stays shorter, is a tap */
const SLOP_PX = 10;
const HOLD_MS = 220;

interface Finger {
  from: { x: number; y: number };
  isPlaying: boolean;
  step: number | null;
  /** When it came down */
  since: number;
  phrase: Note[];
  hold: ReturnType<typeof setTimeout>;
}

/**
 * Makes a surface playable: fingers bend the song that is on, or play notes when nothing is.
 * A phrase comes back by itself after the finger has left, so the next one can join it.
 * Taps are left alone. Put the handlers on the surface, and call `wasPlayed` in its onClick.
 */
export function useInstrument(world: SceneId, hasSong: boolean) {
  const fingers = useRef(new Map<number, Finger>());
  const played = useRef(false);
  const [isPlayed, setIsPlayed] = useState(false);
  const returning = useRef(new Set<ReturnType<typeof setTimeout>>());

  const pluck = ({ hz, height }: Note, level = 1) => {
    audioEngine.pluck(hz, height, level);
    useWorldStore.setState(({ strikes }) => ({ strikes: strikes + 1 }));
  };

  const letGo = () => {
    audioEngine.bend(null);
    useWorldStore.setState({ pulled: 0 });
  };
  // A song that ends or stops under a finger, or a page that comes back
  useEffect(() => {
    const timers = returning.current;
    return () => {
      letGo();
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, [hasSong]);

  const play = (id: number, clientX: number, clientY: number) => {
    const finger = fingers.current.get(id);
    if (!finger) return;
    finger.isPlaying = played.current = true;
    setIsPlayed(true);
    const place = { x: clientX / window.innerWidth, y: 1 - clientY / window.innerHeight };
    if (hasSong) {
      audioEngine.bend(place);
      useWorldStore.setState({ pulled: Math.min(1, Math.max(0, place.y)) });
      return;
    }
    const { step, hz } = noteAt(world, place);
    if (step === finger.step) return;
    finger.step = step;
    const note = { at: (performance.now() - finger.since) / 1000, hz, height: Math.min(1, Math.max(0, place.y)) };
    finger.phrase.push(note);
    pluck(note);
    tick();
  };

  const lift = (e: React.PointerEvent) => {
    const finger = fingers.current.get(e.pointerId);
    if (!finger) return;
    clearTimeout(finger.hold);
    fingers.current.delete(e.pointerId);
    const length = (performance.now() - finger.since) / 1000;
    for (const note of returnsOf(finger.phrase, length)) {
      const timer = setTimeout(() => {
        returning.current.delete(timer);
        pluck(note, note.level);
      }, (note.at - length) * 1000);
      returning.current.add(timer);
    }
    if (finger.isPlaying && ![...fingers.current.values()].some((other) => other.isPlaying)) letGo();
  };

  return {
    /** Somebody has found out */
    isPlayed,
    /** The click that follows a slide is not a tap */
    wasPlayed: () => played.current,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0) return;
        if (!fingers.current.size) played.current = false;
        const { pointerId, clientX, clientY } = e;
        e.currentTarget.setPointerCapture(pointerId);
        const hold = setTimeout(() => play(pointerId, clientX, clientY), HOLD_MS);
        const from = { x: clientX, y: clientY };
        fingers.current.set(pointerId, { from, isPlaying: false, step: null, since: performance.now(), phrase: [], hold });
      },
      onPointerMove: (e: React.PointerEvent) => {
        const finger = fingers.current.get(e.pointerId);
        if (!finger) return;
        const { from } = finger;
        if (!finger.isPlaying && Math.hypot(e.clientX - from.x, e.clientY - from.y) < SLOP_PX) return;
        clearTimeout(finger.hold);
        play(e.pointerId, e.clientX, e.clientY);
      },
      onPointerUp: lift,
      onPointerCancel: lift,
    },
  };
}
