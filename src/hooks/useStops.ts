"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** A finger has to travel this far, and no further, to move on */
const SWIPE_PX = 26;
const WHEEL_PX = 18;
/** Until the next one has arrived, more swipes do nothing, so nothing is skipped */
const ARRIVAL_MS = 750;
const GLIDE_MS = 520;
/** A wheel or trackpad that keeps rolling on is still the same push */
const WHEEL_REST_MS = 130;

const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * A tall section whose content stays pinned to the screen and only ever rests on one of
 * its stops. One short swipe, wheel push or key goes to the next stop, and past the last
 * one the page scrolls on by itself.
 *
 * `before` is how far above the section to land when leaving upwards, in screens.
 */
export function useStops(ref: RefObject<HTMLElement | null>, count: number, before = 1) {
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
    const last = () => first() + section.offsetHeight - screen();
    const at = (i: number) => first() + ((last() - first()) * i) / (count - 1);
    const scrollTo = (top: number) => {
      window.scrollTo({ top, behavior: "instant" });
      lastY = window.scrollY;
    };

    const pin = (value: boolean) => {
      isPinned = value;
      // While it is pinned, a finger moves between the stops and not the page
      section.style.touchAction = value ? "pinch-zoom" : "";
      setIsHere(value);
    };

    const glide = (to: () => number, done?: () => void) => {
      cancelAnimationFrame(gliding);
      const from = window.scrollY;
      const start = performance.now();
      busyUntil = start + GLIDE_MS + 100;
      // The page may still be flying from the last fling. Only this stops it.
      if (isTouch()) root.style.overflow = "hidden";
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / GLIDE_MS));
        scrollTo(from + (to() - from) * (1 - (1 - t) ** 3));
        if (t < 1) {
          gliding = requestAnimationFrame(step);
          return;
        }
        gliding = 0;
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

    const go = (direction: 1 | -1) => {
      const now = performance.now();
      if (now < busyUntil) return;
      const next = index + direction;
      if (next >= 0 && next < count) {
        busyUntil = now + ARRIVAL_MS;
        index = next;
        setStop({ index, direction });
        // The content is pinned, so this only moves the scroll bar
        scrollTo(at(index));
      } else {
        pin(false);
        glide(() => (direction > 0 ? last() + screen() : first() - screen() * before));
      }
    };
    jump.current = (next) => {
      if (next === index) return;
      busyUntil = performance.now() + ARRIVAL_MS;
      setStop({ index: next, direction: next > index ? 1 : -1 });
      index = next;
      scrollTo(at(index));
    };

    const onScroll = () => {
      if (gliding) return;
      const y = window.scrollY;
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
          const share = ((window.scrollY - first()) / (last() - first())) * (count - 1);
          const nearest = Math.min(count - 1, Math.max(0, Math.round(share + direction * 0.3)));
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
      const direction = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (!direction) return;
      e.preventDefault();
      go(direction as 1 | -1);
    };

    const onResize = () => isPinned && !gliding && scrollTo(at(index));

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchmove", onTouchMove, { passive: true });
    section.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(gliding);
      clearTimeout(settling);
      root.style.overflow = "";
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchmove", onTouchMove);
      section.removeEventListener("wheel", onWheel);
    };
  }, [ref, count, before]);

  return { ...stop, isHere, goTo: useCallback((index: number) => jump.current(index), []) };
}
