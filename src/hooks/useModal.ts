"use client";

import { useEffect, type RefObject } from "react";

/** Keeps Tab inside a layer, stops the page behind it, and gives focus back after. */
export function useModal(ref: RefObject<HTMLElement | null>, firstFocus: RefObject<HTMLElement | null> = ref) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const opener = document.activeElement as HTMLElement | null;
    firstFocus.current?.focus({ preventScroll: true });
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = [...root.querySelectorAll<HTMLElement>("button, a[href], input, [tabindex='0']")].filter(
        (el) => el.offsetParent !== null
      );
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    root.addEventListener("keydown", trap);
    return () => {
      root.removeEventListener("keydown", trap);
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [ref, firstFocus]);
}
