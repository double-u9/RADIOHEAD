"use client";

import { useEffect, useRef, useState } from "react";
import { audioEngine } from "@/lib/audio-engine";
import { usePlayerStore } from "@/store/player-store";
import { FOCUS_RING } from "./controls";

const FREQUENCIES = ["32", "64", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"];
const MAX_GAIN = 12;
const SPECTRUM_BARS = 60;

const PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "Bass Boost": [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  Electronic: [5, 4, 1, -1, -2, 0, 2, 3, 4, 5],
  Acoustic: [2, 2, 1, 0, -1, -1, 1, 2, 2, 1],
  "Vocal Boost": [-1, -2, -1, 1, 3, 4, 3, 1, 0, -1],
  Rock: [4, 3, 2, -1, -2, -1, 1, 2, 3, 4],
};

const formatGain = (gain: number) => `${gain > 0 ? "+" : ""}${gain.toFixed(1)}`;
const gainToPercent = (gain: number) => 50 - (gain / MAX_GAIN) * 50;

/** A smooth line through all the bands, in a 100 x 100 box. */
function curveThrough(gains: number[]) {
  const points = gains.map((gain, i) => ({ x: (i + 0.5) * 10, y: gainToPercent(gain) }));
  let path = `M 0 ${points[0].y} L ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [before, from, to, after] = [
      points[Math.max(i - 1, 0)],
      points[i],
      points[i + 1],
      points[Math.min(i + 2, points.length - 1)],
    ];
    path += ` C ${from.x + (to.x - before.x) * 0.2} ${from.y + (to.y - before.y) * 0.2},`;
    path += ` ${to.x - (after.x - from.x) * 0.2} ${to.y - (after.y - from.y) * 0.2}, ${to.x} ${to.y}`;
  }
  return `${path} L 100 ${points[points.length - 1].y}`;
}

function Spectrum({ accentRGB }: { accentRGB: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { analyser } = audioEngine;
      if (!analyser) return;

      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      // One octave per band, so the bars line up with the sliders above them
      const barWidth = width / SPECTRUM_BARS;
      const hzPerBin = analyser.context.sampleRate / analyser.fftSize;
      for (let i = 0; i < SPECTRUM_BARS; i++) {
        const hz = 32 * Math.pow(2, ((i + 0.5) / SPECTRUM_BARS) * 10 - 0.5);
        const value = data[Math.min(data.length - 1, Math.round(hz / hzPerBin))] / 255;
        ctx.fillStyle = `rgba(${accentRGB}, ${0.15 + value * 0.45})`;
        ctx.fillRect(i * barWidth, height * (1 - value), barWidth - 2, height * value);
      }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [accentRGB]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      width={600}
      height={240}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

function BandSlider({ index, gain }: { index: number; gain: number }) {
  const setEqBand = usePlayerStore((s) => s.setEqBand);
  const [isDragging, setIsDragging] = useState(false);

  const update = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const next = MAX_GAIN - fraction * MAX_GAIN * 2;
    // Snap to zero when close
    setEqBand(index, Math.abs(next) < 0.4 ? 0 : Math.round(next * 10) / 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };
    if (e.key === "Home") setEqBand(index, 0);
    else if (steps[e.key]) {
      setEqBand(index, Math.max(-MAX_GAIN, Math.min(MAX_GAIN, gain + steps[e.key])));
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={`${FREQUENCIES[index]} hertz`}
      aria-valuemin={0 - MAX_GAIN}
      aria-valuemax={MAX_GAIN}
      aria-valuenow={gain}
      aria-valuetext={`${formatGain(gain)} decibels`}
      data-cursor-hover
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDragging(true);
        update(e);
      }}
      onPointerMove={(e) => isDragging && update(e)}
      onPointerUp={() => setIsDragging(false)}
      onPointerCancel={() => setIsDragging(false)}
      onDoubleClick={() => setEqBand(index, 0)}
      onKeyDown={handleKeyDown}
      className={`group relative flex-1 cursor-pointer touch-none ${FOCUS_RING}`}
    >
      <span className="absolute inset-y-0 left-1/2 w-px bg-white/15 group-hover:bg-white/35" />
      <span
        className="absolute left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white transition-[scale] duration-200 group-hover:scale-125"
        style={{ top: `${gainToPercent(gain)}%` }}
      />
    </div>
  );
}

export default function EqualizerPanel() {
  const eqBands = usePlayerStore((s) => s.eqBands);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const accentRGB = usePlayerStore((s) => s.currentAlbum?.accentColorRGB ?? "255, 255, 255");

  const activePreset = Object.entries(PRESETS).find(([, bands]) =>
    bands.every((band, i) => Math.abs(band - eqBands[i]) < 0.2)
  )?.[0];
  const curve = curveThrough(eqBands);

  return (
    <div className="flex h-full flex-col gap-3 text-white">
      <div role="group" aria-label="Equalizer presets" className="flex flex-wrap gap-x-4">
        {Object.entries(PRESETS).map(([name, bands]) => (
          <button
            key={name}
            type="button"
            aria-pressed={activePreset === name}
            onClick={() => setEqPreset(bands)}
            className={`h-11 text-sm underline-offset-8 transition-colors ${FOCUS_RING} ${
              activePreset === name ? "text-(--mood) underline" : "text-white/55 hover:text-white"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="relative min-h-0 flex-1">
        <Spectrum accentRGB={accentRGB} />
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/25" />
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path d={`${curve} L 100 50 L 0 50 Z`} fill={`rgba(${accentRGB}, 0.28)`} />
          <path d={curve} fill="none" stroke="#fff" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="absolute inset-0 flex">
          {eqBands.map((gain, i) => (
            <BandSlider key={i} index={i} gain={gain} />
          ))}
        </div>
      </div>

      <div aria-hidden className="flex text-center text-[11px] text-white/60 tabular-nums">
        {eqBands.map((gain, i) => (
          <span key={i} className="flex flex-1 flex-col">
            <span>{FREQUENCIES[i]}</span>
            <span className={gain ? "text-white" : "text-white/45"}>{formatGain(gain)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
