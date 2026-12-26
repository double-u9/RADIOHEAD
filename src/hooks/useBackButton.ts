"use client";

import { useEffect, useRef } from "react";

interface Watcher {
  onclose: (() => void) | null;
  destroy(): void;
}

/**
 * On a phone, the back button closes what is open instead of leaving the page.
 * Uses the browser's CloseWatcher, so browsers without it keep their usual back button.
 * Escape has its own handlers, and a phone has no Escape, so this is for touch screens only.
 */
export function useBackButton(isOpen: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });

  useEffect(() => {
    const { CloseWatcher } = window as { CloseWatcher?: new () => Watcher };
    if (!isOpen || !CloseWatcher || !window.matchMedia("(pointer: coarse)").matches) return;
    const watcher = new CloseWatcher();
    watcher.onclose = () => latest.current();
    return () => {
      watcher.onclose = null;
      watcher.destroy();
    };
  }, [isOpen]);
}
