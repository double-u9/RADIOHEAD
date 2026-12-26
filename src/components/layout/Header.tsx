"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { DisappearButton } from "@/components/world/Vanish";
import ReportIssue from "@/components/layout/ReportIssue";
import PhoneLink from "@/components/phone/PhoneLink";
import TunedText from "@/components/text/TunedText";
import { useBackButton } from "@/hooks/useBackButton";
import { useGuestWorld } from "@/hooks/useGuestWorld";
import { useSearchStore } from "@/store/search-store";
import { tick } from "@/lib/tick";
import { useWorldStore } from "@/store/world-store";

const NAV_LINKS = [
  { href: "/", label: "Home", world: "signal" },
  { href: "/albums", label: "Albums", world: "in-rainbows" },
  { href: "/b-sides", label: "B-Sides", world: "b-sides" },
  { href: "/minidiscs", label: "Mini Discs", world: "minidiscs" },
  { href: "/towering", label: "Towering Above the Rest", world: "towering" },
  { href: "/tape", label: "Your Tape", world: "moon-shaped-pool" },
];

/** A page this far down is being read, and a move smaller than this is a thumb at rest */
const TUCK_FROM = 140;
const TUCK_STEP = 12;

export default function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // The opening screen of the home page stands alone
  const isOpening = useWorldStore((s) => !s.entered) && pathname === "/";

  // On a phone the page needs the whole screen while it is read. The header is back on the way up.
  const [isTucked, setIsTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const step = window.scrollY - last;
      if (Math.abs(step) < TUCK_STEP && window.scrollY > TUCK_FROM) return;
      last = window.scrollY;
      setIsTucked(step > 0 && last > TUCK_FROM);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const here = Math.max(0, NAV_LINKS.findIndex(({ href }) => isActive(href)));
  /** The place under the finger. Its world is on while it is there. */
  const [pointed, setPointed] = useState<number | null>(null);
  const place = pointed ?? here;
  useGuestWorld(isMenuOpen, NAV_LINKS[place].world, 0.95);

  const closeMenu = () => {
    setIsMenuOpen(false);
    setPointed(null);
  };
  /** Sliding a thumb along the list goes through the worlds, and letting go goes there */
  const slide = (e: React.PointerEvent) => {
    const link = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-place]");
    const place = link ? Number(link.dataset.place) : pointed;
    if (place !== pointed) {
      setPointed(place);
      tick();
    }
    return link;
  };
  const pressed = useRef<number | null>(null);

  useBackButton(isMenuOpen, () => closeMenu());

  // While the mobile menu is open: lock page scroll, close on Escape or when the desktop nav appears
  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeMenu();
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onDesktop = () => closeMenu();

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
    () => useWorldStore.subscribe(({ vanished }) => vanished && closeMenu()),
    []
  );

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={isOpening ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
        className={`fixed inset-x-0 top-0 ${isMenuOpen ? "z-[95]" : `z-50 bg-gradient-to-b from-black via-black/75 to-transparent ${isTucked ? "max-lg:pointer-events-none max-lg:from-black/70 max-lg:via-black/40 max-lg:has-focus-visible:pointer-events-auto" : ""}`}`}
      >
        <div
          className={`flex items-center justify-between px-6 py-6 transition-transform duration-300 ease-out focus-within:translate-y-0! motion-reduce:transition-none md:px-12 ${
            isTucked && !isMenuOpen ? "max-lg:-translate-y-full" : ""
          }`}
        >
          {/* Logo — just text */}
          <Link
            href="/"
            onClick={() => closeMenu()}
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
            <ReportIssue isIcon className="-my-3 -mr-3" />
          </nav>

          <div className="flex items-center lg:hidden">
            <ReportIssue isIcon className="-my-4" />
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
              className="-my-4 -mr-3 min-h-11 px-3 text-sm text-white font-medium"
            >
              {isMenuOpen ? "Close" : "Menu"}
            </button>
          </div>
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
            className="lg:hidden fixed inset-0 z-[90] flex mobile-menu flex-col overflow-y-auto bg-gradient-to-t from-black/70 to-transparent px-6 md:px-12 pt-28 pb-10"
          >
            {/* At the foot of the screen, where the thumb is */}
            <div
              className="mt-auto flex touch-none flex-col"
              onPointerDown={(e) => {
                pressed.current = Number(slide(e)?.dataset.place ?? -1);
              }}
              onPointerMove={slide}
              onPointerUp={(e) => {
                const link = slide(e);
                // A tap is a click already. This is for a thumb that slid here from another place.
                if (link && Number(link.dataset.place) !== pressed.current) link.click();
              }}
            >
              {NAV_LINKS.map(({ href, label }, i) => (
                <Link
                  key={href}
                  href={href}
                  data-place={i}
                  draggable={false}
                  onFocus={() => setPointed(i)}
                  onClick={closeMenu}
                  aria-current={i === here && isActive(href) ? "page" : undefined}
                  className={`origin-left py-3 text-[clamp(2rem,11.5vw,4.5rem)] leading-[0.92] font-black tracking-[-0.05em] transition-[color,transform,opacity] duration-300 outline-none short:py-1 short:text-3xl ${
                    i === place ? "translate-x-2 text-white" : "scale-[0.82] text-white/60"
                  }`}
                >
                  <TunedText text={label} isOn delay={i * 70} />
                </Link>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-x-7">
              <DisappearButton className="w-fit" />
              <PhoneLink onClick={closeMenu} />
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
