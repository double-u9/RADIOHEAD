"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { albums } from "@/data/albums";
import { audioEngine } from "@/lib/audio-engine";
import { liveCanvas } from "@/lib/live-canvas";
import { getAlbumWorld } from "@/lib/player-media";
import { middleOf, nearestStar, skyOf } from "@/lib/sky";
import { tick } from "@/lib/tick";
import { moodOf } from "@/lib/world/moods";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const SKY = skyOf(albums);
const COLORS = albums.map((album) => moodOf(getAlbumWorld(album)).accent);
/** The world stays a backdrop for the stars */
const WORLD_LIGHT = 0.28;
/** Stars closer to the finger than this swell, in pixels */
const REACH = 46;
/** Room for the light of the stars at the edge, in pixels. Matches -inset-6. */
const MARGIN = 24;
/** Without a finger or music the stars only twinkle, and that is slow */
const REST_MS = 110;

/** The songs of all albums as one night sky. */
export default function SongSky() {
  const skyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const currentAlbum = usePlayerStore((s) => s.currentAlbum);
  const [pointed, setPointed] = useState<number | null>(null);
  /** The finger or the mouse, while it is on the sky */
  const finger = useRef<{ x: number; y: number } | null>(null);

  const playing = SKY.findIndex(
    ({ album, track }) => album.id === currentAlbum?.id && track.fileName === currentTrack?.fileName
  );
  const shown = pointed ?? (playing < 0 ? null : playing);
  const star = shown === null ? null : SKY[shown];
  const world = star ? getAlbumWorld(star.album) : "static";
  useEffect(() => useWorldStore.getState().show(world, { light: WORLD_LIGHT, aside: true }), [world]);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const wakeRef = useRef<(() => void) | null>(null);
  const marks = useRef({ shown, playing });
  useEffect(() => {
    marks.current = { shown, playing };
    wakeRef.current?.();
  }, [shown, playing, isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    /** How much each star has swollen, and how lit each constellation is */
    const swollen = new Float32Array(SKY.length);
    const lit = new Float32Array(albums.length);
    let beat = 0;
    let isSettled = false;
    const live = liveCanvas(canvas, (ctx, pen) => {
      const [width, height] = [pen.width - MARGIN * 2, pen.height - MARGIN * 2];
      ctx.translate(MARGIN, MARGIN);
      const { shown, playing } = marks.current;
      const time = reducedMotion ? 0 : performance.now() / 1000;
      const at = finger.current;
      const spectrum = playing >= 0 && !reducedMotion ? audioEngine.readSpectrum() : null;
      const bass = spectrum ? (spectrum[2] + spectrum[3] + spectrum[4] + spectrum[5]) / 1020 : 0;
      isSettled = true;
      beat += (bass - beat) * (bass > beat ? 0.6 : 0.15);

      lit.forEach((light, row) => {
        const change = (shown !== null && SKY[shown].row === row ? 1 : 0) - light;
        if (Math.abs(change) > 0.02) isSettled = false;
        lit[row] += change * 0.2;
        ctx.beginPath();
        for (const { row: own, x, y } of SKY) if (own === row) ctx.lineTo(x * width, y * height);
        ctx.strokeStyle = COLORS[row];
        ctx.globalAlpha = 0.22 + lit[row] * 0.6;
        ctx.lineWidth = 1 + lit[row] * 0.5;
        ctx.stroke();
      });
      SKY.forEach(({ row, x, y, length }, i) => {
        const [left, top] = [x * width, y * height];
        const near = at ? Math.exp(-((left - at.x) ** 2 + (top - at.y) ** 2) / REACH ** 2) : 0;
        const change = Math.max(near * 0.6, i === shown ? 1 : 0) - swollen[i];
        if (Math.abs(change) > 0.02) isSettled = false;
        swollen[i] += change * 0.3;
        const twinkle = 0.75 + 0.25 * Math.sin(time * (0.7 + (i % 7) * 0.23) + i * 1.7);
        // The songs of the album that is on stand for its sound, from the bass on the left to the treble
        const loud = spectrum && row === SKY[playing].row ? spectrum[Math.round(3 * 70 ** x)] / 255 : 0;
        const radius = (1 + length * 2.2) * (1 + swollen[i] * 1.4 + loud * 0.9);
        ctx.fillStyle = i === shown || lit[row] > 0.5 ? "#fff" : COLORS[row];
        ctx.globalAlpha = Math.min(1, (0.6 + length * 0.3 + lit[row] * 0.4) * twinkle + swollen[i] * 0.5);
        ctx.beginPath();
        ctx.arc(left, top, radius, 0, Math.PI * 2);
        ctx.fill();
        // Light around it
        ctx.fillStyle = COLORS[row];
        ctx.globalAlpha *= 0.16;
        ctx.beginPath();
        ctx.arc(left, top, radius * 3, 0, Math.PI * 2);
        ctx.fill();
        if (i !== shown && i !== playing) return;
        // The one that is on breathes with the music
        ctx.strokeStyle = COLORS[row];
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(left, top, radius + 5 + (i === playing ? beat * 12 : 0), 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      if (at || !isSettled || usePlayerStore.getState().isPlaying) return true;
      return reducedMotion ? false : REST_MS;
    });
    wakeRef.current = live.wake;
    return live.stop;
  }, [reducedMotion]);

  const point = (next: number) => {
    if (next === pointed) return;
    setPointed(next);
    tick();
  };
  const starAt = (e: React.PointerEvent) => {
    const sky = skyRef.current!.getBoundingClientRect();
    const [x, y] = [e.clientX - sky.left, e.clientY - sky.top];
    const isInside = x > -40 && x < sky.width + 40 && y > -10 && y < sky.height + 10;
    finger.current = isInside ? { x, y } : null;
    return isInside ? nearestStar(SKY, x, y, sky.width, sky.height) : null;
  };
  const leave = () => {
    finger.current = null;
    setPointed(null);
  };
  const play = (index: number) => {
    const { playTrack, togglePlay } = usePlayerStore.getState();
    if (index === playing) togglePlay();
    else playTrack(SKY[index].album, SKY[index].track);
  };
  const isDown = useRef(false);

  return (
    <div className="flex h-[calc(100svh-10.5rem)] min-h-96 flex-col gap-4 pb-28 short:h-[calc(100svh-6.5rem)] short:min-h-0 short:gap-1 short:pb-24">
      <div
        className="relative min-h-0 flex-1 cursor-pointer touch-none pr-5 pl-16 select-none md:pr-12 md:pl-28 short:pr-24"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          isDown.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const next = starAt(e);
          if (next !== null) point(next);
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && !isDown.current) return;
          const next = starAt(e);
          if (next === null) setPointed(null);
          else point(next);
        }}
        onPointerUp={(e) => {
          if (!isDown.current) return;
          isDown.current = false;
          // Letting go outside the sky is a way to change your mind
          const next = starAt(e);
          if (next !== null) play(next);
          if (e.pointerType !== "mouse") leave();
        }}
        onPointerCancel={() => {
          isDown.current = false;
          leave();
        }}
        onPointerLeave={() => !isDown.current && leave()}
      >
        {albums.map(({ id, year }, row) => (
          <span
            key={id}
            aria-hidden
            className={`absolute left-6 -translate-y-1/2 text-xs tabular-nums transition-colors md:left-12 md:text-sm ${
              star?.row === row ? "font-bold text-white" : "text-white/60"
            }`}
            style={{ top: `${middleOf(row, albums.length) * 100}%` }}
          >
            {year}
          </span>
        ))}
        <div ref={skyRef} className="relative h-full w-full">
          <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)]" />
          <ul aria-label="Every song">
            {SKY.map(({ album, track, x, y }, i) => (
              <li key={`${album.id}/${track.fileName}`}>
                {/* For the keyboard and screen readers. Fingers and mice use the sky itself. */}
                <button
                  type="button"
                  aria-label={`Play ${track.title}, ${album.title}`}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPointed(i)}
                  onBlur={() => setPointed(null)}
                  onClick={() => play(i)}
                  className={`pointer-events-none absolute h-6 w-6 -translate-1/2 rounded-full ${FOCUS_RING}`}
                  style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex h-24 shrink-0 flex-col justify-end gap-1 px-6 md:h-32 md:px-12 short:h-10 short:flex-row short:items-end short:justify-start short:gap-4">
        {star ? (
          <>
            <p className="text-base text-white/85 tabular-nums short:order-2 short:text-sm">
              {star.album.title}, {star.track.duration}
            </p>
            <p
              className="line-clamp-2 pb-[0.12em] leading-[0.95] font-black tracking-[-0.045em] text-balance text-white short:text-2xl!"
              style={{ fontSize: `clamp(1.6rem, ${star.track.title.length > 16 ? 7.5 : 11}vw, 5rem)` }}
            >
              <TunedText key={shown} text={star.track.title} isOn duration={260} world={world} />
            </p>
          </>
        ) : (
          <p className="max-w-[34ch] text-base text-white/80 short:max-w-none short:text-sm">
            Every song is a star, and the long ones stand higher. Slide to read them, let go to play.
          </p>
        )}
      </div>
    </div>
  );
}
