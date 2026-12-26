"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { FOCUS_RING } from "@/components/player/controls";
import { formatTime } from "@/lib/player-media";
import { SIDE_NAMES, SIDE_SECONDS, type Side } from "@/lib/tape";
import { tick } from "@/lib/tick";

/** One turn of a reel under the finger winds this far */
const TURN_SECONDS = 20;
const TICK_DEGREES = 45;
const PLAY_DEGREES = 80; // a second
const KEY_SECONDS = 10;
const FLIP_PX = 60;

/** Drawn 320 by 204. The hubs stand here. */
const HUBS = [102, 218] as const;
const HUB_Y = 105;
const [THIN, THICK] = [19, 40];

/** The tape on a reel has an area, so its edge moves faster on a thin reel. */
const edge = (share: number) => Math.sqrt(THIN ** 2 + (THICK ** 2 - THIN ** 2) * Math.min(1, Math.max(0, share)));

interface CassetteProps {
  side: Side;
  /** Seconds of this side that have passed the head */
  position: number;
  /** Seconds of music on this side */
  length: number;
  isRunning: boolean;
  /** What is at the head, for a screen reader */
  at: string;
  label: ReactNode;
  onWind: (seconds: number) => void;
  onWindEnd: (seconds: number) => void;
  onTurnOver: () => void;
}

export default function Cassette({ side, position, length, isRunning, at, label, onWind, onWindEnd, onTurnOver }: CassetteProps) {
  const reducedMotion = useReducedMotion();
  const reels = useRef<(SVGGElement | null)[]>([]);
  const angle = useRef(0);
  const grip = useRef<{ x: number; y: number; from: number; at: number; turned: number } | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const share = position / SIDE_SECONDS;

  const spin = (degrees: number) => {
    angle.current += degrees;
    reels.current.forEach((reel) => reel?.setAttribute("transform", `rotate(${angle.current})`));
  };

  useEffect(() => {
    if (!isRunning || reducedMotion) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 30) return;
      if (!grip.current) spin((Math.min(now - last, 100) / 1000) * PLAY_DEGREES);
      last = now;
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [isRunning, reducedMotion]);

  const clamp = (seconds: number) => Math.min(Math.max(0, length - 1), Math.max(0, seconds));
  const angleAt = (e: React.PointerEvent, { x, y }: { x: number; y: number }) =>
    (Math.atan2(e.clientY - y, e.clientX - x) * 180) / Math.PI;

  const letGo = () => {
    if (grip.current) onWindEnd(grip.current.at);
    grip.current = null;
  };

  return (
    <div
      className="tape-shell relative mx-auto aspect-[320/204] w-full max-w-xl touch-pan-y select-none short:max-w-[17rem]"
      style={{ transform: `rotateY(${side * 360}deg)` }}
      onPointerDown={(e) => {
        if (e.isPrimary && !(e.target as Element).closest("[role=slider], input")) swipe.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const from = swipe.current;
        swipe.current = null;
        if (from && Math.abs(e.clientX - from.x) > FLIP_PX && Math.abs(e.clientX - from.x) > Math.abs(e.clientY - from.y)) onTurnOver();
      }}
      onPointerCancel={() => (swipe.current = null)}
    >
      <svg aria-hidden viewBox="0 0 320 204" className="absolute inset-0 h-full w-full">
        <rect x="1" y="1" width="318" height="202" rx="11" fill="#141414" stroke="rgb(255 255 255 / 0.28)" />
        <path d="M58 202 70 164h180l12 38" fill="#1f1f1f" stroke="rgb(255 255 255 / 0.2)" />
        {[92, 228].map((x) => (
          <circle key={x} cx={x} cy="186" r="5" fill="#000" stroke="rgb(255 255 255 / 0.2)" />
        ))}
        {[[11, 11], [309, 11], [11, 193], [309, 193]].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <circle cx={x} cy={y} r="4" fill="#2c2c2c" />
            <path d={`M${x - 2.4} ${y - 2.4}l4.8 4.8`} stroke="#000" />
          </g>
        ))}
        <rect x="20" y="16" width="280" height="140" rx="5" fill="#e9e4d6" />
        <rect x="20" y="124" width="280" height="18" fill="var(--mood)" className="transition-[fill] duration-700" />
        <path d="M66 52h222" stroke="#111" strokeOpacity="0.28" />
        <text x="31" y="49" fill="#111" fontSize="28" fontWeight="900">
          {SIDE_NAMES[side]}
        </text>
        <text x="292" y="137" textAnchor="end" fill="#111" fontSize="10" fontWeight="800">
          60
        </text>
        <clipPath id="tape-window">
          <rect x="54" y="66" width="212" height="78" rx="39" />
        </clipPath>
        <rect x="54" y="66" width="212" height="78" rx="39" fill="#0b0b0b" />
        <g clipPath="url(#tape-window)">
          {HUBS.map((x, i) => (
            <circle key={x} cx={x} cy={HUB_Y} r={edge(i ? share : 1 - share)} fill="#4a3429" stroke="#6d5042" strokeWidth="0.75" />
          ))}
        </g>
        {HUBS.map((x, i) => (
          <g key={x} transform={`translate(${x} ${HUB_Y})`}>
            <g
              ref={(reel) => {
                reels.current[i] = reel;
              }}
            >
              <circle r="15" fill="#f4f1e8" />
              <circle r="9" fill="#0b0b0b" />
              {[0, 60, 120, 180, 240, 300].map((turn) => (
                <rect key={turn} x="-1.6" y="-10" width="3.2" height="5" fill="#f4f1e8" transform={`rotate(${turn})`} />
              ))}
            </g>
          </g>
        ))}
      </svg>

      <div className="absolute top-[8.5%] right-[10%] left-[21%] h-[16%]">{label}</div>

      <div
        role="slider"
        tabIndex={length ? 0 : -1}
        aria-label="Wind the tape"
        aria-disabled={!length}
        aria-valuemin={0}
        aria-valuemax={Math.round(length)}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${formatTime(position)} of ${formatTime(length)}${at && `, ${at}`}`}
        data-cursor-hover
        className={`absolute top-[31%] left-[16%] h-[41%] w-[68%] touch-none rounded-full ${length ? "cursor-grab active:cursor-grabbing" : ""} ${FOCUS_RING}`}
        onPointerDown={(e) => {
          if (!e.isPrimary || !length) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const box = e.currentTarget.getBoundingClientRect();
          // The finger holds the reel that is closer
          const isLeft = e.clientX < box.left + box.width / 2;
          const hub = (HUBS[isLeft ? 0 : 1] - 51.2) / 217.6;
          const center = { x: box.left + box.width * hub, y: box.top + box.height / 2 };
          grip.current = { ...center, from: angleAt(e, center), at: position, turned: 0 };
        }}
        onPointerMove={(e) => {
          const held = grip.current;
          if (!held) return;
          const now = angleAt(e, held);
          // The short way round, also past the half turn where the angle jumps
          const step = ((now - held.from + 540) % 360) - 180;
          const at = clamp(held.at + (step / 360) * TURN_SECONDS);
          held.from = now;
          if (at === held.at) return;
          const before = Math.floor(held.turned / TICK_DEGREES);
          held.turned += step;
          if (Math.floor(held.turned / TICK_DEGREES) !== before) tick();
          held.at = at;
          spin(step);
          onWind(at);
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onKeyDown={(e) => {
          const to = {
            ArrowRight: position + KEY_SECONDS,
            ArrowUp: position + KEY_SECONDS,
            ArrowLeft: position - KEY_SECONDS,
            ArrowDown: position - KEY_SECONDS,
            Home: 0,
            End: length,
          }[e.key];
          if (to === undefined || !length) return;
          e.preventDefault();
          e.stopPropagation(); // the player also listens for arrows
          onWindEnd(clamp(to));
        }}
      />
    </div>
  );
}
