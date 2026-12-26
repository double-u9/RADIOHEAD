"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { usePlayerStore } from "@/store/player-store";

/** A finger has to travel this far, and no further, to move on */
const SWIPE_PX = 26;
const WHEEL_PX = 18;
/** Until the next one has arrived, more swipes do nothing, so nothing is skipped */
const ARRIVAL_MS = 750;
const GLIDE_MS = 520;
/** A wheel or trackpad that keeps rolling on is still the same push */
const WHEEL_REST_MS = 130;

const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/** Arrows turn the volume while a song is loaded, see FloatingPlayer */
const PAGE_KEYS: Record<string, 1 | -1> = { PageDown: 1, PageUp: -1 };
const ARROW_KEYS: Record<string, 1 | -1> = { ArrowDown: 1, ArrowUp: -1 };

/** Sections with stops that follow each other hand the page over, instead of both pulling at it */
interface Section {
  first: () => number;
  last: () => number;
  enter: (direction: 1 | -1) => void;
}
const sections = new Set<Section>();
let glides = 0;

interface Options {
  /** The stops are the section's children, one after the other, instead of one pinned screen */
  flows?: boolean;
}

/**
 * A tall section whose content stays pinned to the screen and only ever rests on one of
 * its stops. One short swipe, wheel push or key goes to the next stop, and past the last
 * one the page scrolls on by itself.
 */
export function useStops(ref: RefObject<HTMLElement | null>, count: number, { flows = false }: Options = {}) {
  const [stop, setStop] = useState({ index: 0, direction: 1 });
  /** The section has the screen */
  const [isHere, setIsHere] = useState(false);
  const jump = useRef<(index: number) => void>(() => {});

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const root = document.documentElement;
    let index = 0;
    let isPinned = false;
    let busyUntil = 0;
    let gliding = 0;
    let settling: ReturnType<typeof setTimeout>;
    let lastY = window.scrollY;

    const screen = () => window.innerHeight;
    const first = () => section.getBoundingClientRect().top + window.scrollY;
    const at = (i: number) =>
      flows
        ? section.children[i].getBoundingClientRect().top + window.scrollY
        : first() + ((section.offsetHeight - screen()) * i) / (count - 1);
    const last = () => at(count - 1);
    const closest = (y: number) => {
      let best = 0;
      for (let i = 1; i < count; i++) if (Math.abs(at(i) - y) < Math.abs(at(best) - y)) best = i;
      return best;
    };
    const scrollTo = (top: number) => {
      window.scrollTo({ top, behavior: "instant" });
      lastY = window.scrollY;
    };

    const stopGlide = () => {
      if (gliding) glides--;
      cancelAnimationFrame(gliding);
      gliding = 0;
    };

    const pin = (value: boolean) => {
      isPinned = value;
      // While it is pinned, a finger moves between the stops and not the page
      section.style.touchAction = value ? "pinch-zoom" : "";
      setIsHere(value);
    };

    const glide = (to: () => number, done?: () => void) => {
      stopGlide();
      glides++;
      const from = window.scrollY;
      const start = performance.now();
      const length = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : GLIDE_MS;
      busyUntil = start + length + 100;
      // The page may still be flying from the last fling. Only this stops it.
      if (isTouch()) root.style.overflow = "hidden";
      const step = (now: number) => {
        const t = length ? Math.min(1, Math.max(0, (now - start) / length)) : 1;
        scrollTo(from + (to() - from) * (1 - (1 - t) ** 3));
        if (t < 1) {
          gliding = requestAnimationFrame(step);
          return;
        }
        stopGlide();
        root.style.overflow = "";
        done?.();
      };
      gliding = requestAnimationFrame(step);
    };

    const arrive = (next: number, direction: number) => {
      index = next;
      setStop({ index, direction });
      setIsHere(true);
      glide(() => at(index), () => pin(true));
    };

    /** Pinned content stays where it is, so then this only moves the scroll bar */
    const move = () => (flows ? glide(() => at(index)) : scrollTo(at(index)));

    const go = (direction: 1 | -1) => {
      const now = performance.now();
      if (now < busyUntil) return;
      const to = index + direction;
      if (to >= 0 && to < count) {
        busyUntil = now + ARRIVAL_MS;
        index = to;
        setStop({ index, direction });
        move();
      } else if (direction < 0 && first() < 2) {
        return; // the top of the page
      } else {
        pin(false);
        const target = () => (direction > 0 ? last() + screen() : first() - screen());
        const next = [...sections].find(
          (other) => Math.abs((direction > 0 ? other.first() : other.last()) - target()) < screen() / 2
        );
        if (next) next.enter(direction);
        else glide(target);
      }
    };
    jump.current = (next) => {
      if (next === index) return;
      busyUntil = performance.now() + ARRIVAL_MS;
      setStop({ index: next, direction: next > index ? 1 : -1 });
      index = next;
      move();
    };

    const self: Section = {
      first,
      last,
      enter: (direction) => arrive(direction > 0 ? 0 : count - 1, direction),
    };
    sections.add(self);

    const onScroll = () => {
      const y = window.scrollY;
      if (glides) {
        lastY = y;
        return;
      }
      const moved = y - lastY;
      const previous = lastY;
      lastY = y;
      clearTimeout(settling);
      if (!moved) return;
      const direction = moved > 0 ? 1 : -1;
      const margin = screen() * 0.8;
      const isInside = y > first() - margin && y < last() + margin;
      if (!isInside) {
        if (isPinned) pin(false);
        return;
      }
      if (isPinned && Math.abs(y - at(index)) < 2) return;
      // A link or the browser's memory landed here: find the nearest stop once it is still
      const isLeap = Math.abs(moved) > screen() * 1.5;
      if (!isLeap && direction > 0 && previous <= first() - margin) arrive(0, 1);
      else if (!isLeap && direction < 0 && previous >= last() + margin) arrive(count - 1, -1);
      else {
        // The scroll bar, or a key that scrolls
        settling = setTimeout(() => {
          // Mostly on what comes before or after: leave it where it was put
          const half = screen() / 2;
          if (window.scrollY < first() - half || window.scrollY > last() + half) return isPinned && pin(false);
          const nearest = closest(window.scrollY + direction * half * 0.6);
          arrive(nearest, nearest < index ? -1 : 1);
        }, 160);
      }
    };

    let touch: { x: number; y: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      touch = isPinned && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touch) return;
      const dx = e.touches[0].clientX - touch.x;
      const dy = e.touches[0].clientY - touch.y;
      if (Math.abs(dy) < SWIPE_PX || Math.abs(dy) < Math.abs(dx)) return;
      touch = null; // one swipe, one step
      go(dy < 0 ? 1 : -1);
    };

    let pushed = 0;
    let lastWheel = 0;
    let isSpent = false;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || (!isPinned && !gliding)) return; // ctrl is zoom
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel > WHEEL_REST_MS) {
        pushed = 0;
        isSpent = false;
      }
      lastWheel = now;
      if (gliding) isSpent = true;
      if (isSpent) return;
      pushed += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
      if (Math.abs(pushed) < WHEEL_PX) return;
      isSpent = true;
      go(pushed > 0 ? 1 : -1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isPinned || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, dialog, [role=dialog], [role=slider]")) return;
      const direction = PAGE_KEYS[e.key] ?? (usePlayerStore.getState().currentTrack ? undefined : ARROW_KEYS[e.key]);
      if (!direction || !section.checkVisibility({ visibilityProperty: true })) return;
      e.preventDefault();
      go(direction);
    };

    const onResize = () => isPinned && !gliding && scrollTo(at(index));

    // A page that starts with its stops
    const opening = requestAnimationFrame(() => {
      if (first() < 2 && window.scrollY < 2) pin(true);
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchmove", onTouchMove, { passive: true });
    section.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(opening);
      stopGlide();
      sections.delete(self);
      clearTimeout(settling);
      root.style.overflow = "";
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchmove", onTouchMove);
      section.removeEventListener("wheel", onWheel);
    };
  }, [ref, count, flows]);

  return { ...stop, isHere, goTo: useCallback((index: number) => jump.current(index), []) };
}
