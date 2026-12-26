"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { Ear, Power, Radar } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { audioEngine } from "@/lib/audio-engine";
import { FM_END_MHZ, MAX_MHZ, MIN_MHZ, receive, STATIONS } from "@/lib/radio";
import { getAlbumWorld } from "@/lib/player-media";
import { tick } from "@/lib/tick";
import { canPlay, playable } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";
import { useMiddle, useWorldStore } from "@/store/world-store";

const SPAN = MAX_MHZ - MIN_MHZ;
/** Wait this long on a station before asking for its music, so a fast turn loads nothing */
const TUNE_MS = 140;
/** Keys pressed closer together than this count on from the station they were heading for */
const STEP_MS = 700;
/** How long the radio stays on a station when it drifts, and how long it takes to the next one */
const STAY_MS = 45_000;
const SWEEP_MS = 3200;
const LOOK_MS = 800;
const START_STATION = STATIONS.findIndex(({ album }) => album.id === "ok-computer");

const toPercent = (mhz: number) => `${((mhz - MIN_MHZ) / SPAN) * 100}%`;

/**
 * The albums as a radio. Turning the dial loses one world in static before the
 * next one comes in, and with the radio on, the music does the same.
 */
export default function RadioDial() {
  const sectionRef = useRef<HTMLElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const mhz = useRef(STATIONS[START_STATION].mhz);
  const inView = useRef(false);
  const lastStation = useRef(START_STATION);
  const tuneTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const heading = useRef({ index: 0, at: -Infinity });
  const drag = useRef<{ x: number; left: number } | null>(null);

  const [station, setStation] = useState(START_STATION);
  const [isOn, setIsOn] = useState(false);
  const isOnRef = useRef(false);
  const [isDrifting, setIsDrifting] = useState(false);
  /** Stations it has not been to yet */
  const ahead = useRef<number[]>([]);
  const reducedMotion = useReducedMotion();
  const { album } = STATIONS[station];

  /** Join a station half way through a song, like a real broadcast. */
  const tuneTo = useCallback((index: number) => {
    const next = STATIONS[index].album;
    const { currentAlbum, isPlaying, playTrack, seek, resume, pause } = usePlayerStore.getState();
    if (currentAlbum?.id === next.id) {
      if (!isPlaying) resume();
      return;
    }
    const songs = playable(next);
    const track = songs[Math.floor(Math.random() * songs.length)];
    playTrack(next, track);
    // Nothing of this station is on the phone, so the last one stops
    if (usePlayerStore.getState().currentTrack !== track) return pause();
    seek(track.durationSeconds * (0.1 + Math.random() * 0.4));
  }, []);

  /** Bring the number, the world and the sound in line with the needle. */
  const update = useCallback(() => {
    const { index, signal } = receive(mhz.current);
    if (numberRef.current) numberRef.current.textContent = mhz.current.toFixed(1);
    if (nameRef.current) nameRef.current.style.opacity = String(signal);
    if (index !== lastStation.current && inView.current) tick();
    lastStation.current = index;
    setStation(index);
    if (!inView.current) return;

    const target = STATIONS[index].album;
    const world = useWorldStore.getState();
    const id = getAlbumWorld(target);
    if (world.id !== id) world.show(id, { signal, aside: true });
    else world.setSignal(signal);

    if (!isOnRef.current) return;
    // Until the new station's own music is loaded there is only static to hear
    const isLoaded = usePlayerStore.getState().currentAlbum?.id === target.id;
    audioEngine.setReception(isLoaded ? signal : 0);
    clearTimeout(tuneTimer.current);
    if (!isLoaded && signal > 0.3) {
      tuneTimer.current = setTimeout(() => {
        tuneTo(index);
        audioEngine.setReception(receive(mhz.current).signal);
      }, TUNE_MS);
    }
  }, [tuneTo]);

  const scrollToStation = useCallback(
    (index: number, smooth: boolean) => {
      const dial = dialRef.current;
      if (!dial) return;
      const share = (STATIONS[index].mhz - MIN_MHZ) / SPAN;
      dial.scrollTo({
        left: share * (dial.scrollWidth - dial.clientWidth),
        behavior: smooth && !reducedMotion ? "smooth" : "instant",
      });
    },
    [reducedMotion]
  );

  // Start on what is playing
  useEffect(() => {
    const playing = STATIONS.findIndex(
      (s) => s.album.id === usePlayerStore.getState().currentAlbum?.id
    );
    scrollToStation(playing < 0 ? START_STATION : playing, false);
  }, [scrollToStation]);

  useMiddle(
    sectionRef,
    useCallback(
      (inside) => {
        inView.current = inside;
        if (inside) useWorldStore.getState().show(getAlbumWorld(STATIONS[receive(mhz.current).index].album), {
          signal: receive(mhz.current).signal,
          aside: true,
        });
        update();
        // Never leave the music buried in static when the dial is out of sight
        if (!inside) audioEngine.setReception(1);
      },
      [update]
    )
  );
  useEffect(
    () => () => {
      clearTimeout(tuneTimer.current);
      audioEngine.setReception(1);
    },
    []
  );

  const setPower = (on: boolean) => {
    setIsOn(on);
    isOnRef.current = on;
    if (on) return;
    setIsDrifting(false);
    clearTimeout(tuneTimer.current);
    audioEngine.setReception(1);
  };

  const turnOn = () => {
    setPower(true);
    tuneTo(station);
    update();
  };
  const togglePower = () => {
    if (!isOn) return turnOn();
    setPower(false);
    usePlayerStore.getState().pause();
  };

  // Left alone, the needle leaves for another station now and then. A hand on the dial makes it wait.
  useEffect(() => {
    const dial = dialRef.current;
    if (!isDrifting || !dial) return;
    let timer: ReturnType<typeof setTimeout>;
    let frame = 0;
    const wait = (ms: number) => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      dial.classList.remove("dragging");
      timer = setTimeout(sweep, ms);
    };
    const sweep = () => {
      // While the page is somewhere else, its music stays. The needle leaves once the dial is back.
      if (!inView.current) return wait(LOOK_MS);
      const here = receive(mhz.current).index;
      // Without a computer, only to stations with a song on the phone
      const isAhead = (i: number) => i !== here && canPlay(STATIONS[i].album);
      ahead.current = ahead.current.filter(isAhead);
      if (!ahead.current.length) ahead.current = STATIONS.map((_, i) => i).filter(isAhead).sort(() => Math.random() - 0.5);
      const next = ahead.current.pop();
      if (next === undefined) return wait(STAY_MS);
      if (reducedMotion) {
        scrollToStation(next, false);
        return wait(STAY_MS);
      }
      const from = dial.scrollLeft;
      const to = ((STATIONS[next].mhz - MIN_MHZ) / SPAN) * (dial.scrollWidth - dial.clientWidth);
      const start = performance.now();
      dial.classList.add("dragging"); // no snapping on the way
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / SWEEP_MS));
        dial.scrollLeft = from + (to - from) * t * t * (3 - 2 * t);
        if (t < 1) frame = requestAnimationFrame(step);
        else wait(STAY_MS);
      };
      frame = requestAnimationFrame(step);
    };
    const hold = () => wait(STAY_MS);
    dial.addEventListener("pointerdown", hold);
    dial.addEventListener("wheel", hold, { passive: true });
    dial.addEventListener("keydown", hold);
    wait(0);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      dial.classList.remove("dragging");
      dial.removeEventListener("pointerdown", hold);
      dial.removeEventListener("wheel", hold);
      dial.removeEventListener("keydown", hold);
    };
  }, [isDrifting, reducedMotion, scrollToStation]);

  // Pausing anywhere else, or the sleep timer, also turns the radio off. Its static would play on.
  useEffect(
    () =>
      usePlayerStore.subscribe((state, previous) => {
        if (isOnRef.current && previous.isPlaying && !state.isPlaying && !state.hasError) setPower(false);
      }),
    []
  );

  const toggleDrift = () => {
    if (!isDrifting && !isOn) turnOn();
    setIsDrifting(!isDrifting);
  };

  const goTo = (index: number) => {
    const to = Math.min(STATIONS.length - 1, Math.max(0, index));
    heading.current = { index: to, at: performance.now() };
    scrollToStation(to, true);
  };

  return (
    <section
      ref={sectionRef}
      id="dial"
      aria-labelledby="dial-title"
      className="relative isolate flex min-h-svh flex-col justify-between gap-6 pt-24 pb-28 short:gap-2 short:pt-15 short:pb-22"
    >
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.85),rgb(0_0_0/0.7)_26%,transparent_40%,transparent_50%,rgb(0_0_0/0.7))]" />
      <div className="px-6 md:px-12">
        <h2 id="dial-title" className="text-2xl font-black tracking-[-0.03em] text-white md:text-4xl short:text-xl!">
          Turn the dial
        </h2>
        <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-white/85 md:text-base short:hidden small:hidden">
          <TunedText text="Every album broadcasts on its year. FM ends at 108, so the last two are past the end of the band." />
        </p>
        <div className="mt-3 -ml-2 flex flex-wrap gap-x-3 short:mt-0 small:mt-1">
          <button
            type="button"
            aria-pressed={isDrifting}
            onClick={toggleDrift}
            className={`flex h-11 items-center gap-2.5 rounded-full px-2 text-sm font-semibold transition-colors ${FOCUS_RING} ${
              isDrifting ? "text-(--mood)" : "text-white hover:text-white/75"
            }`}
          >
            <Radar aria-hidden size={18} className={isDrifting ? "motion-safe:animate-[spin_4s_linear_infinite]" : ""} />
            {isDrifting ? "Drifting from station to station" : "Let it drift"}
          </button>
          <Link
            href="/signal"
            className={`flex h-11 items-center gap-2.5 rounded-full px-2 text-sm font-semibold text-white hover:text-white/75 ${FOCUS_RING}`}
          >
            <Ear aria-hidden size={18} />
            Name the song
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-5 short:gap-4">
        <div className="flex flex-col gap-4 px-6 md:flex-row md:items-end md:justify-between md:px-12">
          <div className="min-w-0 short:flex short:items-end short:gap-6">
            <p className="text-[clamp(4.5rem,23vw,12rem)] leading-[0.8] font-black tracking-[-0.06em] text-white tabular-nums short:text-6xl">
              <span ref={numberRef}>{STATIONS[START_STATION].mhz.toFixed(1)}</span>
              <span className="ml-2 text-base font-medium tracking-normal text-white/75">MHz</span>
            </p>
            <div ref={nameRef} className="mt-4 h-9 short:mt-0 short:h-8">
              <p className="truncate text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl">{album.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-pressed={isOn}
              onClick={togglePower}
              className={`flex h-12 items-center gap-2.5 rounded-full px-5 text-sm font-semibold transition-colors ${FOCUS_RING} ${
                isOn ? "bg-red-600 text-white hover:bg-red-500" : "bg-white text-black hover:bg-white/85"
              }`}
            >
              <Power size={17} strokeWidth={2.5} />
              {isOn ? "Radio is on" : "Turn on the radio"}
            </button>
            <Link
              href={`/albums/${album.id}`}
              className={`flex h-12 items-center rounded-full px-4 text-sm font-semibold text-white underline decoration-white/40 underline-offset-8 hover:decoration-white ${FOCUS_RING}`}
            >
              Open album
            </Link>
          </div>
        </div>

        <div className="relative">
          <div
            ref={dialRef}
            role="slider"
            tabIndex={0}
            aria-label="Radio dial"
            aria-valuemin={STATIONS[0].mhz}
            aria-valuemax={STATIONS[STATIONS.length - 1].mhz}
            aria-valuenow={STATIONS[station].mhz}
            aria-valuetext={`${STATIONS[station].mhz}.0, ${album.title}`}
            data-cursor-hover
            onScroll={(e) => {
              const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget;
              mhz.current = MIN_MHZ + (scrollLeft / (scrollWidth - clientWidth)) * SPAN;
              update();
            }}
            onKeyDown={(e) => {
              const { index, at } = heading.current;
              const from = performance.now() - at < STEP_MS ? index : station;
              const to = {
                ArrowRight: from + 1,
                ArrowUp: from + 1,
                ArrowLeft: from - 1,
                ArrowDown: from - 1,
                Home: 0,
                End: STATIONS.length - 1,
              }[e.key];
              if (to === undefined) return;
              e.preventDefault();
              e.stopPropagation(); // the player also listens for arrows
              goTo(to);
            }}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse" || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.classList.add("dragging");
              drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
            }}
            onPointerMove={(e) => {
              if (drag.current) e.currentTarget.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
            }}
            onPointerUp={(e) => {
              if (!drag.current) return;
              const isClick = Math.abs(e.clientX - drag.current.x) < 4;
              drag.current = null;
              e.currentTarget.classList.remove("dragging");
              if (isClick) {
                const rect = e.currentTarget.getBoundingClientRect();
                e.currentTarget.scrollBy({ left: e.clientX - rect.left - rect.width / 2, behavior: "smooth" });
              }
            }}
            onPointerCancel={(e) => {
              drag.current = null;
              e.currentTarget.classList.remove("dragging");
            }}
            className={`dial scrollbar-hide overflow-x-auto select-none ${FOCUS_RING}`}
          >
            <div className="box-content px-[50vw]" style={{ width: `calc(var(--mhz) * ${SPAN})` }}>
              <div className="dial-ticks relative h-20">
                {STATIONS.map(({ album: { id, year }, mhz: at }, i) => (
                  <span
                    key={id}
                    className={`absolute top-9 -translate-x-1/2 snap-center text-sm tabular-nums transition-colors ${
                      i === station ? "font-bold text-white" : "text-white/70"
                    }`}
                    style={{ left: toPercent(at) }}
                  >
                    {year}
                  </span>
                ))}
                <span
                  className="absolute top-0 flex h-full items-end border-l border-dashed border-red-500 pb-1 pl-2 text-xs whitespace-nowrap text-white/75"
                  style={{ left: toPercent(FM_END_MHZ) }}
                >
                  FM ends here
                </span>
              </div>
            </div>
          </div>
          <span aria-hidden className="pointer-events-none absolute -top-3 left-1/2 h-14 w-0.5 -translate-x-1/2 bg-red-600" />
        </div>

        <div className="mx-auto grid w-full max-w-3xl grid-cols-9 gap-1.5 px-6 md:gap-3 short:hidden">
          {STATIONS.map((s, i) => (
            <button
              key={s.album.id}
              type="button"
              aria-label={`Tune to ${s.album.title}`}
              aria-pressed={i === station}
              onClick={() => goTo(i)}
              className={`relative aspect-[4/5] min-h-11 w-full overflow-hidden transition duration-300 md:aspect-square ${FOCUS_RING} ${
                i === station ? "-translate-y-1.5 opacity-100" : "opacity-55 hover:opacity-100"
              }`}
            >
              <Image src={s.album.coverPath} alt="" fill sizes="80px" draggable={false} className="object-cover" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
