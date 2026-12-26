"use client";

import { useEffect, useState, type RefObject } from "react";

const HOLD_MS = 260;
/** A finger that moves further than this is swiping */
const STILL_PX = 12;

/** True while a finger or the mouse button rests on the element, but not on its buttons. */
export function useHold(ref: RefObject<HTMLElement | null>, isEnabled: boolean) {
  const [isHeld, setIsHeld] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !isEnabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let from = { x: 0, y: 0 };
    let holding = false;

    const release = () => {
      clearTimeout(timer);
      holding = false;
      setIsHeld(false);
    };
    const press = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary || (e.target as HTMLElement).closest("button, a, [role=dialog]")) return;
      from = { x: e.clientX, y: e.clientY };
      clearTimeout(timer);
      timer = setTimeout(() => {
        holding = true;
        setIsHeld(true);
      }, HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      if (!holding && Math.hypot(e.clientX - from.x, e.clientY - from.y) > STILL_PX) clearTimeout(timer);
    };
    // A long press would open the picture's menu
    const refuse = (e: Event) => holding && e.preventDefault();

    element.addEventListener("pointerdown", press);
    element.addEventListener("contextmenu", refuse);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      release();
      element.removeEventListener("pointerdown", press);
      element.removeEventListener("contextmenu", refuse);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
  }, [ref, isEnabled]);

  return isHeld;
}
