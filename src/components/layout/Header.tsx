"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { DisappearButton } from "@/components/world/Vanish";
import { useBackButton } from "@/hooks/useBackButton";
import { useSearchStore } from "@/store/search-store";
import { useWorldStore } from "@/store/world-store";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/albums", label: "Albums" },
  { href: "/b-sides", label: "B-Sides" },
  { href: "/minidiscs", label: "Mini Discs" },
  { href: "/towering", label: "Towering Above the Rest" },
];

export default function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useBackButton(isMenuOpen, () => setIsMenuOpen(false));

  // While the mobile menu is open: lock page scroll, close on Escape or when the desktop nav appears
  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onDesktop = () => setIsMenuOpen(false);

    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [isMenuOpen]);

  // Disappearing takes the menu with it
  useEffect(
    () => useWorldStore.subscribe(({ vanished }) => vanished && setIsMenuOpen(false)),
    []
  );

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
        className={`fixed inset-x-0 top-0 ${isMenuOpen ? "z-[95]" : "z-50 bg-gradient-to-b from-black via-black/75 to-transparent"}`}
      >
        <div className="flex items-center justify-between px-6 md:px-12 py-6">
          {/* Logo — just text */}
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="nav-link text-base font-black tracking-[-0.02em] text-white"
          >
            Radiohead
          </Link>

          {/* Navigation — minimal text links */}
          <nav aria-label="Main" className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`nav-link text-sm font-medium transition-colors duration-300 ${
                  isActive(href) ? "text-white active" : "text-white/75 hover:text-white"
                }`}
              >
                {label}
              </Link>
            ))}
            <button
              type="button"
              title="Search every song (/)"
              onClick={useSearchStore.getState().open}
              className="nav-link text-sm font-medium text-white/75 transition-colors duration-300 hover:text-white"
            >
              Search
            </button>
          </nav>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="lg:hidden -my-4 -mr-3 min-h-11 px-3 text-sm text-white font-medium"
          >
            {isMenuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.nav
            id="mobile-menu"
            aria-label="Main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden fixed inset-0 z-[90] flex mobile-menu flex-col overflow-y-auto bg-black/80 px-6 md:px-12 pt-28 pb-12"
          >
            {/* At the foot of the screen, where the thumb is */}
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setIsMenuOpen(false)}
                aria-current={isActive(href) ? "page" : undefined}
                className={`border-b border-white/20 py-5 first:mt-auto text-4xl leading-none font-black tracking-[-0.03em] transition-colors ${
                  isActive(href) ? "text-white" : "text-white/70 active:text-white"
                }`}
              >
                {label}
              </Link>
            ))}
            <DisappearButton className="mt-8 w-fit" />
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
